# 開発ガイドライン

## コーディング規約

- ESM（`import`/`export`）を使用する。CommonJS（`require`）は使わない
- 非同期処理は `async`/`await` を使用し、コールバックスタイルは使わない
- 各モジュールの公開APIは named export を基本とする。default export は `bin/devtask.js` のエントリポイントのみに限定する
- 全ての公開関数にJSDocで `@param` / `@returns` の型注釈を付け、`tsconfig.json` の `checkJs: true` によるチェック（`tsc --noEmit`）をCIで必須とする
- エラーは `src/utils/errors.js` で定義するカスタムエラークラス（例: `DevTaskError`）経由で投げる。コマンド層（`src/commands/*.js`）で捕捉し、終了コードとユーザー向けメッセージへ変換する。生の `Error` スタックトレースをそのままユーザーに見せない
- 優先度・ステータス等の許容値はマジックストリングとして各所に書かず、`src/core/task.js` に定数として集約し、他モジュールはそこから参照する
- 未使用の変数・importを残さない（ESLintの `no-unused-vars` を有効化する）
- `src/core/store.js` 以外のモジュールから直接 `fs` を操作しない（`docs/repository-structure.md` のファイル配置ルールに従う）

## 命名規則

| 対象 | 規則 | 例 |
|---|---|---|
| ファイル名 | 小文字、複数語はハイフン区切り | `store.js`, `task-id.js` |
| 変数・関数名 | camelCase | `resolveProjectRoot`, `taskList` |
| クラス名 | PascalCase | `DevTaskError` |
| 定数 | UPPER_SNAKE_CASE | `PRIORITY_VALUES`, `STATUS_VALUES` |
| タスクデータのフィールド名（JSON） | snake_case | `created_at`, `updated_at` |
| CLIオプション（フラグ） | kebab-case、短縮形は`cli/index.js`側にのみ定義 | `--priority`, `--due`, `-p` |

タスクデータのフィールド名（`tasks.json` のキー）はJS変数側でもsnake_caseのまま扱い、camelCaseへの変換を挟まない。データ層とコード層で命名規則を分けないことで、シリアライズ・デシリアライズ時の変換コードを不要にする。

## スタイリング規約（CLI出力表現）

DevTaskはGUIを持たないため、本節は画面のCSS/デザインではなく**ターミナル出力の表現規約**を指す。

- 色付けは `src/utils/color.js` を経由してのみ行い、各コマンドが直接ANSIエスケープシーケンスを埋め込まない
- `NO_COLOR` 環境変数が設定されている場合、または標準出力がTTYでない場合は自動的に色出力を無効化する（`docs/architecture.md` のアクセシビリティ要件に対応）
- エラーメッセージは標準エラー出力（stderr）へ、正常な結果は標準出力（stdout）へ出力する
- 成功メッセージは簡潔な1行で表現する（例: `Added task #1: ログイン画面のバグを修正する`）。過度な装飾（絵文字・枠線等）は用いない
- 表形式出力は列をスペースで揃え、ヘッダーは大文字（`ID` `PRIORITY` `STATUS` `TITLE` `DUE` `TAGS`）で統一する

## テスト規約

- テストランナーは `node --test`（`node:test` + `node:assert/strict`）を使用し、外部テストフレームワークを追加しない
- テストファイルは `docs/repository-structure.md` の配置ルールに従い、`src/` の構造を `test/` にミラーして配置する（例: `src/core/task.js` → `test/core/task.test.js`）
- 各コマンドについて、正常系に加えて異常系（存在しないID指定、不正な優先度値、未初期化プロジェクトでの実行等）を最低1ケースずつカバーする
- ファイルI/Oを伴うテストは `node:fs` の `mkdtemp` 等で一時ディレクトリを作成して実行し、テスト後に必ずクリーンアップする。リポジトリ内の固定パスへ書き込むテストは行わない
- ロック機構のテストは、`node:child_process` を用いた複数プロセスの同時実行、または同一プロセス内の並行呼び出しで競合状態を再現して検証する
- CIでは `node --test` の全テストが成功することをマージの必須条件とする

## Git規約

- コミットメッセージはConventional Commits準拠のプレフィックス（`feat:` `fix:` `docs:` `refactor:` `test:` `chore:`）を先頭に付け、変更内容を簡潔に記述する
- ブランチ名は `feature/<内容>` `fix/<内容>` `docs/<内容>` の形式とする
- 1コミットは1つの論理的な変更単位に留める
- `.steering/[YYYYMMDD]-[開発タイトル]/` の作成・更新は、対応する実装と同じPR内に含める（ドキュメントとコードの乖離を防ぐ、`CLAUDE.md` の図表更新原則と同様の考え方）
- `main` ブランチへの直接pushは行わず、PRレビューを経てマージする
