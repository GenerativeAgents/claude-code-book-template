# 初回実装 要求内容

## 変更・追加する機能の説明

本ステアリングは、`docs/` で確定した設計に基づき、DevTask CLIの最小動作バージョン（v0.1.0）を実装する初回実装である。対象範囲は以下の通り。

1. プロジェクトの雛形整備（`package.json` / `tsconfig.json` / ESLint・Prettier設定 / `.gitignore` 等）
2. コア機能の実装
   - プロジェクトルート解決（`.git`探索）
   - データストアの読み書き・ロック・バックアップ（`.devtask/tasks.json`）
   - タスクのバリデーション・ステータス遷移ルール
   - ID採番
3. MVP対象5サブコマンドの実装（`init` / `add` / `list` / `done` / `remove`）
4. 出力フォーマッタ（表形式 / JSON）の実装
5. CLIエントリポイント・引数解析（`util.parseArgs`）
6. 単体テスト（`node:test`）の整備
7. CI（GitHub Actions: lint / typecheck / test）の整備

### 対象外（本初回実装のスコープ外）

- `show` / `edit` / `search` サブコマンドの実装（MVPでは`init`/`add`/`list`/`done`/`remove`の5コマンドに絞り、これらは次フェーズの `.steering/` で扱う）
- npmパッケージとしての公開作業そのもの（公開タイミングは別途判断する）
- SEA（単一バイナリ）ビルドの本番運用（ビルド設定の雛形は用意するが、リリースフローの確立は次フェーズで扱う）
- Windows環境での実機検証（コード上はクロスプラットフォームを意識するが、本フェーズはmacOS/Linuxでの動作確認を優先する）

## ユーザーストーリー

- 開発者として、`devtask init` を実行してプロジェクトを初期化したい
- 開発者として、`devtask add` でタスクを素早く追加したい
- 開発者として、`devtask list` でタスク一覧を確認し、優先度・タグ・期限で絞り込みたい
- 開発者として、`devtask done <id>` でタスクを即座に完了にしたい
- 開発者として、`devtask remove <id>` でタスクを削除（アーカイブ）したい
- 開発者として、`devtask list --format json` で他のスクリプト・ツールと連携したい

（`show` によるタスク詳細確認、`edit` によるタスク編集、`search` によるキーワード検索に関するユーザーストーリーは、`docs/product-requirements.md` に定義済みだが、本初回実装のスコープ外として次フェーズに回す）

## 受け入れ条件

- MVP対象の全5サブコマンド（`init`/`add`/`list`/`done`/`remove`）が `--help` 付きで説明を確認できる
- `.devtask/` が存在しないプロジェクトでコマンドを実行すると、分かりやすいエラーメッセージ（stderr）と非ゼロの終了コードが返る
- 複数プロセスから同時に書き込みを行ってもデータが破損しない（ロック機構のテストで検証する）
- `node --test` による自動テストが全てパスする
- ESLintおよび `tsc --noEmit --checkJs` がエラーなく通る
- GitHub Actions上のCIがPRごとにlint / typecheck / testを自動実行する

## 制約事項

- `dependencies` は追加しない（`devDependencies` のみ許容。`docs/architecture.md` 準拠）
- Node.js 20 LTS以上を前提とする
- ディレクトリ構成・ファイル配置は `docs/repository-structure.md` に従う
- 命名規則・コーディング規約・テスト規約は `docs/development-guidelines.md` に従う
- データ構造（`tasks.json`のスキーマ、フィールド名）は `docs/functional-design.md` に従う
