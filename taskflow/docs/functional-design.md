# 機能設計書

本ドキュメントは `docs/product-requirements.md` で確定した要求を、実装可能なレベルの機能設計に落とし込む。

## システム構成図

DevTaskは外部サービス・バックエンドを持たないローカル完結型CLIである。プロジェクト（Gitリポジトリ）ごとに独立したデータファイルを持つ。

```mermaid
graph TD
    User[開発者] -->|devtask コマンド実行| CLI[CLIエントリポイント]
    CLI --> Dispatcher[コマンドディスパッチャ]
    Dispatcher --> Commands[コマンドハンドラ群<br/>init/add/list/show/done/edit/remove/search]
    Commands --> ProjectResolver[プロジェクトリゾルバ<br/>.git探索]
    Commands --> Store[タスクストア<br/>読み書き・ロック・バックアップ]
    Commands --> Formatter[出力フォーマッタ<br/>table / json]
    ProjectResolver --> Store
    Store --> DataFile[(.devtask/tasks.json)]
    Store --> LockFile[(.devtask/tasks.json.lock)]
    Store --> BackupFile[(.devtask/tasks.json.bak)]
    Formatter --> Terminal[標準出力]
```

## 機能ごとのアーキテクチャ

### コマンド一覧と責務

| コマンド | 責務 |
|---|---|
| `init` | カレントディレクトリ（またはGitルート）に `.devtask/` を作成し、空の `tasks.json` を初期化する |
| `add` | 新規タスクを作成し保存する |
| `list` | フィルタ・ソート条件に応じてタスク一覧を出力する |
| `show` | 指定IDのタスク詳細を出力する |
| `done` | 指定IDのタスクを `status: done` にする |
| `edit` | 指定IDのタスクのフィールドをフラグ指定で更新する |
| `remove` | 指定IDのタスクを論理削除（アーカイブ）する。`--hard` で物理削除 |
| `search` | タイトル・説明・タグに対する部分一致検索を行う |

### コマンド共通処理フロー

すべてのコマンド（`init`を除く）は以下の共通フローに従う。

```mermaid
sequenceDiagram
    participant CLI as CLIエントリポイント
    participant PR as プロジェクトリゾルバ
    participant Store as タスクストア
    participant Cmd as コマンドハンドラ
    participant Fmt as フォーマッタ

    CLI->>PR: プロジェクトルート解決
    alt .devtask/ が存在しない
        PR-->>CLI: エラー（init未実行）
        CLI-->>CLI: 終了コード1で終了
    else 存在する
        PR-->>CLI: プロジェクトルートパス
        CLI->>Store: ロック取得
        Store-->>CLI: tasks.json 読み込み結果
        CLI->>Cmd: タスクデータ + コマンド引数
        Cmd->>Cmd: バリデーション・状態変更
        Cmd->>Store: 書き込み（バックアップ→保存）
        Store-->>Cmd: 完了
        Cmd->>Store: ロック解放
        Cmd->>Fmt: 出力対象データ
        Fmt-->>CLI: 表形式 or JSON文字列
    end
```

### 同時実行制御（ロック）フロー

`.devtask/tasks.json.lock` の排他的作成（`O_EXCL`相当）によりロックを表現する。

```mermaid
sequenceDiagram
    participant P1 as プロセスA (devtask add)
    participant P2 as プロセスB (devtask done)
    participant L as tasks.json.lock

    P1->>L: ロック取得試行（排他的作成）
    L-->>P1: 取得成功
    P2->>L: ロック取得試行
    L-->>P2: 取得失敗（既に存在）
    P2->>P2: リトライ待機（指数バックオフ、上限あり）
    P1->>P1: バックアップ作成 → tasks.json 書き込み
    P1->>L: ロック解放（ファイル削除）
    P2->>L: ロック取得試行
    L-->>P2: 取得成功
    P2->>P2: バックアップ作成 → tasks.json 書き込み
    P2->>L: ロック解放
```

リトライが上限（例: 10回・合計数百ms程度）に達した場合は、ユーザーに「他のdevtaskプロセスが実行中です」とエラー表示して終了する。

### タスクのステータス遷移

```mermaid
stateDiagram-v2
    [*] --> todo : add
    todo --> in_progress : edit --status in_progress
    in_progress --> done : done / edit --status done
    todo --> done : done
    in_progress --> todo : edit --status todo
    done --> todo : edit --status todo（再オープン）
    done --> in_progress : edit --status in_progress（再オープン）
```

`done` コマンドは `todo`/`in_progress` のいずれからも `done` へ遷移できる。それ以外の任意遷移は `edit --status` で明示的に行う。

## データモデル定義

### ER図

```mermaid
erDiagram
    PROJECT ||--o{ TASK : contains
    TASK ||--o{ TAG : "has (embedded array)"

    PROJECT {
        string root_path "Gitリポジトリのルート、または devtask init 実行時のカレントディレクトリ"
        string devtask_dir ".devtask/"
    }
    TASK {
        int id "プロジェクト内で一意な連番"
        string title
        string description "nullable"
        string priority "high | medium | low"
        string status "todo | in_progress | done"
        string due "ISO 8601 date, nullable"
        boolean archived "論理削除フラグ"
        datetime created_at
        datetime updated_at
    }
    TAG {
        string name
    }
```

`PROJECT` はエンティティとしてデータベース化されず、`.devtask/` ディレクトリの存在そのものがプロジェクトを表す（1プロジェクト = 1ディレクトリ = 1 `tasks.json`）。

### `tasks.json` ファイル構造

```json
{
  "version": 1,
  "next_id": 4,
  "tasks": [
    {
      "id": 1,
      "title": "ログイン画面のバグを修正する",
      "description": null,
      "priority": "high",
      "tags": ["bug", "auth"],
      "due": "2026-08-20",
      "status": "in_progress",
      "archived": false,
      "created_at": "2026-08-16T09:00:00.000Z",
      "updated_at": "2026-08-16T10:30:00.000Z"
    }
  ]
}
```

- `version`: データフォーマットのスキーマバージョン。将来の破壊的変更時に、起動時のマイグレーション処理で参照する
- `next_id`: 次に採番するIDのカウンタ。IDは連番（整数）とし、削除されても再利用しない（人間が短く打ちやすいことを優先し、プロジェクト内一意性のみを保証すればよいためUUIDは採用しない）
- `tasks`: タスクの配列。`remove`（デフォルト）は `archived: true` を立てるのみで配列からは削除しない。`remove --hard` は配列から要素を削除する

### `list --format json` の出力スキーマ

`tasks.json` の `tasks` 配列と同一のフィールド構成のオブジェクト配列を標準出力にそのまま出力する（`next_id` 等の内部管理用フィールドは含めない）。

```json
[
  { "id": 1, "title": "...", "priority": "high", "status": "in_progress", "tags": ["bug"], "due": "2026-08-20", "created_at": "...", "updated_at": "..." }
]
```

## コンポーネント設計

```mermaid
graph LR
    subgraph CLI層
        A[cli/index.js<br/>エントリポイント・引数パース]
    end
    subgraph コマンド層
        B[commands/init.js]
        C[commands/add.js]
        D[commands/list.js]
        E[commands/show.js]
        F[commands/done.js]
        G[commands/edit.js]
        H[commands/remove.js]
        I[commands/search.js]
    end
    subgraph コア層
        J[core/project.js<br/>プロジェクトルート探索]
        K[core/store.js<br/>読み書き・ロック・バックアップ]
        L[core/task.js<br/>バリデーション・状態遷移]
        M[core/id.js<br/>ID採番]
    end
    subgraph 出力層
        N[formatters/table.js]
        O[formatters/json.js]
    end
    subgraph 共通
        P[utils/errors.js]
        Q[utils/date.js]
        R[utils/color.js<br/>NO_COLOR対応]
    end

    A --> B & C & D & E & F & G & H & I
    B & C & D & E & F & G & H & I --> J
    B & C & D & E & F & G & H & I --> K
    C & F & G --> L
    C --> M
    D & E & I --> N
    D & E & I --> O
    B & C & D & E & F & G & H & I --> P
    C & G --> Q
    N --> R
```

| モジュール | 責務 |
|---|---|
| `cli/index.js` | サブコマンドの解析・ディスパッチ、`--help`のグローバル処理 |
| `commands/*.js` | 各サブコマンドのユースケース実装（1コマンド1ファイル） |
| `core/project.js` | カレントディレクトリから `.git` を親方向に探索し、プロジェクトルートと `.devtask/` の有無を解決する |
| `core/store.js` | `tasks.json` の読み込み・ロック取得/解放・バックアップ作成・書き込みをトランザクション的に行う |
| `core/task.js` | タスクのバリデーション（優先度・日付形式等）とステータス遷移ルールの適用 |
| `core/id.js` | `next_id` に基づく採番 |
| `formatters/table.js` / `json.js` | タスク配列を表形式／JSON文字列に変換する |
| `utils/errors.js` | ユーザー向けエラーメッセージと終了コードの統一 |
| `utils/date.js` | ISO 8601日付のパース・期限切れ判定 |
| `utils/color.js` | `NO_COLOR` 環境変数・非TTY判定に基づく色出力の制御 |

## ユースケース図

```mermaid
graph TD
    Dev((開発者))
    Dev --> UC1[プロジェクトを初期化する]
    Dev --> UC2[タスクを追加する]
    Dev --> UC3[タスク一覧を確認する]
    Dev --> UC4[タスクを絞り込む<br/>優先度・タグ・期限]
    Dev --> UC5[タスクを完了にする]
    Dev --> UC6[タスクを編集する]
    Dev --> UC7[タスクを削除する]
    Dev --> UC8[タスクを検索する]
    Dev --> UC9[他ツール連携用にJSON出力する]

    UC3 -.include.-> UC4
    UC3 -.extend.-> UC9
    UC8 -.extend.-> UC9
```

## コマンド実行フロー（画面遷移図に相当）

GUIを持たないCLIのため、画面遷移の代わりに代表的なコマンドの入出力例を示す。

**初期化〜追加〜一覧**

```
$ devtask init
Initialized devtask project at /path/to/repo/.devtask

$ devtask add "ログイン画面のバグを修正する" --priority high --tag bug --tag auth --due 2026-08-20
Added task #1: ログイン画面のバグを修正する

$ devtask list
ID  PRIORITY  STATUS        TITLE                              DUE         TAGS
1   high      in_progress   ログイン画面のバグを修正する        2026-08-20  bug,auth
```

**JSON出力（他ツール連携）**

```
$ devtask list --priority high --format json
[{"id":1,"title":"ログイン画面のバグを修正する","priority":"high","status":"in_progress", ...}]
```

**異常系（未初期化のプロジェクトで実行）**

```
$ devtask list
Error: devtask is not initialized in this project. Run `devtask init` first.
$ echo $?
1
```

## API設計

DevTaskは本フェーズではバックエンド・外部APIとの連携を持たない（`docs/product-requirements.md` のビジネス要件を参照）。そのため本項は該当なし。

将来チーム同期機能等で外部APIとの連携が必要になった場合に備え、`core/store.js` を「ローカルファイルを読み書きするストレージ実装」として差し替え可能なインターフェースに保つ方針とするが、現時点でインターフェースの抽象化を先行実装することはしない（過剰設計を避ける）。
