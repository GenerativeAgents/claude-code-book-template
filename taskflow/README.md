# DevTask

開発者向けのタスク管理CLIツールです。GUIツールへのコンテキストスイッチをなくし、ターミナルの中で「今何をすべきか」を管理できるようにします。タスクはプロジェクト（Gitリポジトリ）ごとにローカルへ保存され、外部サービスへの依存はありません。

設計の背景・詳細は [`docs/`](./docs) 配下の各ドキュメントを参照してください。

## セットアップ

Node.js 20 LTS以上が必要です。

```bash
cd taskflow
npm install
```

CLIを直接試す場合（グローバルインストールなし）:

```bash
node bin/devtask.js <command> [options]
```

`npm link` するとローカル環境で `devtask` コマンドとして使えます。

```bash
npm link
devtask --help
```

## 使い方

```bash
# プロジェクトを初期化（Gitリポジトリのルートに .devtask/tasks.json を作成）
devtask init

# タスクを追加
devtask add "ログイン画面のバグを修正する" --priority high --tag bug --tag auth --due 2026-08-20

# タスク一覧を確認
devtask list

# 優先度・タグ・ステータス・期限切れで絞り込み
devtask list --priority high
devtask list --tag bug
devtask list --status done
devtask list --overdue

# 他ツールと連携するためのJSON出力
devtask list --format json

# タスクを完了にする
devtask done 1

# タスクを削除（デフォルトはアーカイブ。--hard で完全削除）
devtask remove 1
devtask remove 1 --hard
```

各コマンドの詳細は `devtask <command> --help` で確認できます。

## 開発

```bash
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit --checkJs（JSDocによる型チェック）
npm test           # node --test
```

コーディング規約・テスト規約は [`docs/development-guidelines.md`](./docs/development-guidelines.md) を参照してください。

## 現在のスコープ

初回実装（MVP）では `init` / `add` / `list` / `done` / `remove` の5コマンドを提供しています。`show`（詳細表示）・`edit`（編集）・`search`（検索）は次フェーズで実装予定です。詳細は [`.steering/20260816-initial-implementation/`](./.steering/20260816-initial-implementation) を参照してください。
