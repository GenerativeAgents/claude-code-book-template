# 初回実装 設計

## 実装アプローチ

- 依存の少ない層から積み上げるボトムアップ方式で実装する（`utils` → `core` → `formatters` → `commands` → `cli`/`bin`）。上位層から先に着手すると、下位層のインターフェースが固まらないまま実装が進み手戻りが発生しやすいため
- 各サブコマンドは `docs/functional-design.md` の共通処理フロー（プロジェクト解決 → ロック取得 → 読み込み → バリデーション/更新 → 書き込み → ロック解放 → 出力整形）に従う。この定型シーケンスは `core/store.js` に `withStore(projectRoot, updaterFn)` のようなヘルパーとして共通化し、各コマンドは差分処理（バリデーションや更新内容）のみを書く設計とし、コマンド間の重複を避ける
- モジュールの実装とテストは同時に書き進める（実装後にまとめてテストを書く進め方はしない）。`core`層はファイルI/Oを一時ディレクトリで検証できるため、先にテストしやすい層から着手する効果もある

### 実装順序

1. プロジェクト雛形: `package.json` / `tsconfig.json` / ESLint・Prettier設定 / `.gitignore`
2. `src/utils/`: `errors.js` → `date.js` → `color.js`
3. `src/core/project.js`（プロジェクトルート探索）
4. `src/core/id.js` / `src/core/task.js`（採番・バリデーション・状態遷移の定数とロジック）
5. `src/core/store.js`（読み書き・ロック・バックアップ。2〜4に依存）
6. `src/formatters/table.js` / `json.js`
7. `src/commands/`（MVP対象5ファイル）: `init.js` を最優先（他コマンドのテストが `.devtask/` の存在を前提とするため）→ `add.js` → `list.js` → `done.js` → `remove.js`（`show.js` / `edit.js` / `search.js` は次フェーズ）
8. `src/cli/index.js`（引数解析・ディスパッチ）
9. `bin/devtask.js`（エントリポイントの薄いラッパー）
10. `.github/workflows/ci.yml`（lint / typecheck / test）
11. `build/sea-config.json`（雛形のみ。本番ビルドフローの確立は本ステアリングのスコープ外）

## 変更するコンポーネント

初回実装のため、以下はすべて新規作成となる（`docs/repository-structure.md` のディレクトリ構成に準拠）。

| コンポーネント | 内容 |
|---|---|
| `package.json` / `tsconfig.json` / `eslint.config.js` / `.prettierrc` / `.gitignore` | プロジェクト雛形。`dependencies`は空、`devDependencies`にESLint/Prettier/TypeScriptのみ追加 |
| `src/utils/errors.js` | `DevTaskError` クラスと終了コード定義 |
| `src/utils/date.js` | ISO 8601日付のパース・期限切れ判定 |
| `src/utils/color.js` | `NO_COLOR`・非TTY判定に基づく色出力制御 |
| `src/core/project.js` | `.git` 探索によるプロジェクトルート解決、`.devtask/` の有無判定 |
| `src/core/id.js` | `next_id` に基づく採番ロジック |
| `src/core/task.js` | `PRIORITY_VALUES` / `STATUS_VALUES` 定数、バリデーション、状態遷移ルール |
| `src/core/store.js` | `tasks.json` の読み込み・ロック取得/解放・バックアップ・書き込み、`withStore` ヘルパー |
| `src/formatters/table.js` / `json.js` | タスク配列の表形式／JSON文字列への変換 |
| `src/commands/*.js`（MVP対象5ファイル: `init`/`add`/`list`/`done`/`remove`） | 各サブコマンドのユースケース実装。`show`/`edit`/`search`は次フェーズで追加する |
| `src/cli/index.js` | `util.parseArgs` によるサブコマンド解析・ディスパッチ、グローバル`--help` |
| `bin/devtask.js` | npm bin エントリ |
| `test/**/*.test.js` | `src/` をミラーした単体テスト |
| `.github/workflows/ci.yml` | lint / typecheck / test を実行するCI |
| `build/sea-config.json` | SEAビルド設定の雛形 |

## データ構造の変更

初回実装のため既存データは存在せず、`docs/functional-design.md` で定義したスキーマをそのまま新規に実装する。

- `devtask init` 実行時、`.devtask/tasks.json` を以下の初期状態で作成する

```json
{ "version": 1, "next_id": 1, "tasks": [] }
```

- タスクの各フィールド（`id` / `title` / `description` / `priority` / `tags` / `due` / `status` / `archived` / `created_at` / `updated_at`）は `docs/glossary.md` の「コード上の命名規則」表に定義した型・許容値をそのまま実装する
- 本初回実装ではスキーママイグレーション処理（`version`のハンドリング）は「`version`が`1`以外の場合はエラーとする」という最小実装に留め、実際のマイグレーションロジックは将来`version`が2以上になった時点で追加する

## 影響範囲の分析

- **既存コードへの影響**: なし。`taskflow/` は本セッションで新規に着手したプロジェクトであり、`breakout/` `task-app/` を含むリポジトリ内の他サブプロジェクトへの影響もない
- **リポジトリ全体への影響**: `taskflow/` ディレクトリ配下に閉じる。ルートの `CLAUDE.md` の更新は不要（サブプロジェクトごとに独立した開発プロセスを持つ既存方針と整合する）
- **将来の作業への影響**: 本初回実装で確定する `core/store.js` の関数シグネチャ（特に `withStore` ヘルパー）は、以降のすべてのサブコマンド実装が依存する共通基盤となる。将来このインターフェースを変更する場合は、影響範囲が全コマンドに及ぶため、変更時は新しい `.steering/[YYYYMMDD]-[タイトル]/` を切って影響分析を行う
