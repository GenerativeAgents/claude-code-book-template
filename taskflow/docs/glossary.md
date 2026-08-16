# ユビキタス言語定義

本ドキュメントは、`docs/` 配下の各ドキュメントおよびコード上で用いる用語の意味・表記を統一するためのものである。用語の意味が変わる変更を行う場合は、本ドキュメントを合わせて更新する。

## ドメイン用語の定義

| 用語 | 定義 |
|---|---|
| タスク（Task） | ユーザーが管理する作業の最小単位。タイトル・説明・優先度・タグ・期限・ステータス等を持つ |
| プロジェクト（Project） | `devtask init` が実行された単位。Gitリポジトリのルート、またはGitリポジトリでない場合はカレントディレクトリを指す |
| プロジェクトルート（Project root） | プロジェクトの起点となるディレクトリ。`.git` を親方向に探索して決定する（`docs/functional-design.md` 参照） |
| 優先度（Priority） | タスクの重要度。`high` / `medium` / `low` の3値のみを許容する |
| ステータス（Status） | タスクの進行状態。`todo`（未着手）/ `in_progress`（着手中）/ `done`（完了）の3値 |
| タグ（Tag） | タスクを分類するための自由入力の文字列。1タスクに複数付与できる |
| 期限（Due date） | タスクの締切日。ISO 8601形式（`YYYY-MM-DD`）で表す |
| アーカイブ（Archive） / 論理削除 | `remove` コマンドのデフォルト挙動。データ上は残るが一覧には表示されなくなる状態 |
| 完全削除（Hard delete） | `remove --hard` により、タスクデータそのものをファイルから削除する挙動 |
| ロック（Lock） | 複数プロセスによる `tasks.json` への同時書き込みを防ぐための排他制御 |
| バックアップ（Backup） | 書き込み前に保持する直近1世代の `tasks.json` の複製 |

## ビジネス用語の定義

| 用語 | 定義 |
|---|---|
| 個人開発者（Individual developer） | 本プロダクトのプライマリターゲット。チームでのタスク共有を必要とせず、自分ひとりの作業管理を行うエンジニア（`docs/product-requirements.md` 参照） |
| コンテキストスイッチ（Context switch） | ターミナル作業からGUIツールへ意識・操作を切り替えることに伴うコスト。DevTaskが最小化を目指す対象 |
| 定着（Habituation） | ビジョンにおける到達点。DevTaskが開発者の日常的な習慣として使われ続けている状態を指す |
| エンゲージメント代理指標（Engagement proxy metric） | テレメトリを持たない方針のもと、GitHub Star数・Issue/PR件数・配布パッケージのダウンロード数など、外形的に観測可能な指標で利用状況を推し量ること |

## CLI/UX用語の定義

GUIを持たないCLIツールであるため、一般的な「UI/UX用語」はCLIの入出力に関する用語に読み替える。

| 用語 | 定義 |
|---|---|
| サブコマンド（Subcommand） | `devtask <サブコマンド>` の形式で呼び出す個々の操作（`init` `add` `list` 等） |
| フラグ／オプション（Flag / Option） | サブコマンドに付与する `--priority` 等の引数 |
| 表形式出力（Table output） | `list` 等のデフォルト出力形式。人間が読みやすい整列済みテキスト |
| 機械可読出力（Machine-readable output） | `--format json` 指定時のJSON配列出力。他ツールとの連携を想定する |
| 終了コード（Exit code） | プロセス終了時のステータス。正常終了は `0`、異常終了は `0` 以外とする |
| 標準出力／標準エラー出力（stdout / stderr） | 正常な結果はstdoutへ、エラーメッセージはstderrへ出力するという出力先の区別 |

## 英語・日本語対応表

| 日本語 | 英語 |
|---|---|
| タスク | Task |
| プロジェクト | Project |
| プロジェクトルート | Project root |
| 優先度 | Priority |
| ステータス | Status |
| タグ | Tag |
| 期限 | Due date |
| アーカイブ／論理削除 | Archive / Soft delete |
| 完全削除 | Hard delete |
| ロック | Lock |
| バックアップ | Backup |
| サブコマンド | Subcommand |
| フラグ／オプション | Flag / Option |
| 終了コード | Exit code |
| 個人開発者 | Individual developer |
| コンテキストスイッチ | Context switch |
| 定着 | Habituation |

## コード上の命名規則

`docs/development-guidelines.md` の命名規則に基づき、ドメイン用語とコード上の識別子の対応を以下に固定する。`tasks.json` のフィールド名とJS上の識別子は変換せず同一のsnake_caseを用いる。

| ドメイン用語 | `tasks.json` のフィールド名 / コード上の識別子 | 型・許容値 |
|---|---|---|
| タスクID | `id` | 整数（プロジェクト内で一意な連番） |
| タイトル | `title` | 文字列 |
| 説明 | `description` | 文字列 または `null` |
| 優先度 | `priority` | `"high"` \| `"medium"` \| `"low"`（定数 `PRIORITY_VALUES` として `src/core/task.js` に定義） |
| ステータス | `status` | `"todo"` \| `"in_progress"` \| `"done"`（定数 `STATUS_VALUES` として `src/core/task.js` に定義） |
| タグ | `tags` | 文字列配列 |
| 期限 | `due` | ISO 8601形式の日付文字列 または `null` |
| アーカイブ済みフラグ | `archived` | 真偽値 |
| 作成日時 | `created_at` | ISO 8601形式の日時文字列 |
| 更新日時 | `updated_at` | ISO 8601形式の日時文字列 |
| 次のID採番カウンタ | `next_id` | 整数（ユーザーには非公開の内部管理フィールド） |
| プロジェクトルート | （JSONフィールドなし）`projectRoot`（変数名） | 文字列（絶対パス） |
| スキーマバージョン | `version` | 整数 |

上記以外の、データファイルに永続化されない一時変数・関数名は `docs/development-guidelines.md` の命名規則（camelCase）に従う。
