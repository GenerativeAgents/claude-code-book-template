# 初回実装 タスクリスト

## 進捗状況

**全体ステータス: ほぼ完了（36 / 37 タスク。残り1件はGitHubへのpush・PR作成が前提のため未実施）**

`design.md` の実装順序（1〜11）に対応するフェーズ単位でタスクを管理する。各タスクの完了時に本ファイルのチェックボックスを更新する。

## タスク一覧

### フェーズ1: プロジェクト雛形

- [x] `package.json` 作成（`"type": "module"`、`bin`フィールド、`dependencies`は空、`devDependencies`にESLint/Prettier/TypeScript。型チェック用に`@types/node`も追加）
- [x] `tsconfig.json` 作成（`checkJs: true`、`noEmit: true`）
- [x] `eslint.config.js` 作成（`no-unused-vars`等を有効化）
- [x] `.prettierrc` 作成
- [x] `.gitignore` 作成（`**/.devtask/`、`node_modules/`等を除外）

### フェーズ2: utils層

- [x] `src/utils/errors.js`（`DevTaskError`クラス、終了コード定義）+ テスト
- [x] `src/utils/date.js`（ISO 8601パース、期限切れ判定）+ テスト
- [x] `src/utils/color.js`（`NO_COLOR`・非TTY対応）+ テスト

### フェーズ3: core層（project / id / task）

- [x] `src/core/project.js`（`.git`探索、プロジェクトルート解決）+ テスト
- [x] `src/core/id.js`（`next_id`採番）+ テスト
- [x] `src/core/task.js`（`PRIORITY_VALUES`/`STATUS_VALUES`定数、バリデーション、状態遷移ルール）+ テスト

### フェーズ4: core層（store）

- [x] `src/core/store.js`: `tasks.json`読み込み実装 + テスト
- [x] `src/core/store.js`: ロック取得/解放（`wx`フラグによる排他制御、リトライ・バックオフ）+ 競合テスト
- [x] `src/core/store.js`: バックアップ（直近1世代）+ テスト
- [x] `src/core/store.js`: 書き込み実装 + テスト
- [x] `src/core/store.js`: `withStore`共通ヘルパー実装 + テスト

### フェーズ5: formatters層

- [x] `src/formatters/table.js`（列揃え、ヘッダー大文字）+ テスト
- [x] `src/formatters/json.js`（`tasks.json`のフィールド構成に準拠した配列出力）+ テスト

### フェーズ6: commands層（MVP対象5コマンド）

- [x] `src/commands/init.js`（`.devtask/tasks.json`初期化、二重初期化時のエラー）+ テスト
- [x] `src/commands/add.js`（タイトル必須、優先度/タグ/期限のオプション、バリデーションエラー）+ テスト
- [x] `src/commands/list.js`（優先度/タグ/期限/ステータスでの絞り込み、`--overdue`、`--format`）+ テスト
- [x] `src/commands/done.js`（`todo`/`in_progress`から`done`への遷移）+ テスト
- [x] `src/commands/remove.js`（デフォルトはアーカイブ、`--hard`で物理削除）+ テスト

（`show.js` / `edit.js` / `search.js` は次フェーズの `.steering/` で実装する）

### フェーズ7: cli / bin

- [x] `src/cli/index.js`（`util.parseArgs`によるサブコマンド解析・ディスパッチ）+ テスト
- [x] `src/cli/index.js`: グローバル`--help`の実装（全サブコマンド一覧表示）
- [x] 各サブコマンドの`--help`（サブコマンド個別のヘルプ文言）
- [x] `bin/devtask.js`（shebang付きエントリ、`src/cli/index.js`呼び出し）

### フェーズ8: 統合テスト・異常系

- [x] 未初期化プロジェクトで各コマンドを実行した際のエラーメッセージ・終了コードのテスト
- [x] 存在しないタスクID指定時のエラーテスト（`done`/`remove`）
- [x] 複数プロセスによる同時書き込み時のロック競合の統合テスト
- [x] `--format json`出力のスキーマ検証テスト
- [x] `NO_COLOR`環境変数・非TTY時の出力検証テスト（`src/formatters/table.js`は現状色を使わないため、色制御そのものは`utils/color.js`の単体テストで担保）

### フェーズ9: CI

- [x] CIワークフロー作成（lint / typecheck / test）。当初`taskflow/.github/workflows/ci.yml`を予定していたが、GitHub Actionsはリポジトリルートの`.github/workflows/`しか認識しないため、`<リポジトリルート>/.github/workflows/taskflow-ci.yml`に配置するよう設計変更した（`docs/repository-structure.md`を合わせて修正済み）
- [ ] CIがPR上で正常に実行されることを確認（GitHubへのpush・PR作成が前提のため本セッションでは未実施。ローカルでは`npm ci && npm run lint && npm run typecheck && npm test`が全て成功することを確認済み）

### フェーズ10: ビルド雛形

- [x] `build/sea-config.json` の雛形作成（本番ビルドフロー確立は対象外。現状のESM複数ファイル構成のままではNode SEAの単一ファイル制約を満たさないため、実際のバンドル手順は次フェーズで検討する）

### フェーズ11: ドキュメント整合性確認

- [x] 実装内容と `docs/functional-design.md` のコマンド一覧・スキーマとの整合性を確認
- [x] `README.md` に基本的なセットアップ・使い方を記載

## 完了条件

以下をすべて満たした時点で、本ステアリング（初回実装）を完了とする。

- 上記タスク一覧のチェック項目がすべて完了している
- `.steering/20260816-initial-implementation/requirements.md` の受け入れ条件（MVP対象5サブコマンドの`--help`、未初期化時のエラー、ロック競合耐性、テスト全パス、lint/typecheckエラーなし、CI自動実行）をすべて満たす
- `node --test` によるテストスイートが全てパスする
- ESLintおよび `tsc --noEmit --checkJs` がエラーなく完了する
- GitHub Actions上のCIがグリーンである（本セッションではリポジトリへのpushを行っていないため未検証。pushとPR作成後にユーザー側で確認が必要）
