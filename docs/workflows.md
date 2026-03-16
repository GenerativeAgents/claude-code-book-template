# GitHub Actions ワークフロー設定ガイド

このドキュメントでは、`.github/workflows` ディレクトリに含まれる GitHub Actions ワークフローの設定について説明します。

## ワークフロー一覧

| ファイル名 | ワークフロー名 | 概要 |
|---|---|---|
| `claude.yml` | Claude Code | `@claude` メンションによる Claude の呼び出し |
| `claude-code-review.yml` | Claude Code Review | プルリクエスト時の自動コードレビュー |

---

## claude.yml — Claude Code

### 概要

Issue やプルリクエストのコメントで `@claude` とメンションすることで、Claude が自動的に応答・実装支援を行うワークフローです。

### トリガー条件

以下のイベントが発生したときに起動します。

| イベント | 条件 |
|---|---|
| `issue_comment` (created) | コメント本文に `@claude` を含む |
| `pull_request_review_comment` (created) | コメント本文に `@claude` を含む |
| `pull_request_review` (submitted) | レビュー本文に `@claude` を含む |
| `issues` (opened / assigned) | Issue 本文またはタイトルに `@claude` を含む |

### 必要な権限（permissions）

| 権限 | レベル |
|---|---|
| `contents` | read |
| `pull-requests` | read |
| `issues` | read |
| `id-token` | write |
| `actions` | read（CI 結果の読み取りに使用） |

### ジョブの流れ

1. `actions/checkout@v4` でリポジトリをチェックアウト（`fetch-depth: 1`）
2. `anthropics/claude-code-action@v1` を使って Claude を実行

### 必要なシークレット

| シークレット名 | 説明 |
|---|---|
| `CLAUDE_CODE_OAUTH_TOKEN` | Claude Code の OAuth トークン |

### カスタマイズ

```yaml
# カスタムプロンプトを指定する場合（コメント内容の代わりに実行される）
prompt: 'Update the pull request description to include a summary of changes.'

# Claude の動作・設定を追加でカスタマイズする場合
claude_args: '--allowed-tools Bash(gh pr:*)'
```

---

## claude-code-review.yml — Claude Code Review

### 概要

プルリクエストが作成・更新されたときに、Claude が自動的にコードレビューを実行するワークフローです。

### トリガー条件

以下のプルリクエストイベントで起動します。

| イベントタイプ | 説明 |
|---|---|
| `opened` | PR が新規作成されたとき |
| `synchronize` | PR にコミットが追加されたとき |
| `ready_for_review` | ドラフト PR がレビュー可能になったとき |
| `reopened` | クローズされた PR が再オープンされたとき |

### 必要な権限（permissions）

| 権限 | レベル |
|---|---|
| `contents` | read |
| `pull-requests` | read |
| `issues` | read |
| `id-token` | write |

### ジョブの流れ

1. `actions/checkout@v4` でリポジトリをチェックアウト（`fetch-depth: 1`）
2. `anthropics/claude-code-action@v1` を使ってコードレビュープラグインを実行

### 使用プラグイン

| プラグイン | 説明 |
|---|---|
| `code-review@claude-code-plugins` | Claude Code の公式コードレビュープラグイン |

### 必要なシークレット

| シークレット名 | 説明 |
|---|---|
| `CLAUDE_CODE_OAUTH_TOKEN` | Claude Code の OAuth トークン |

### カスタマイズ

```yaml
# 特定のファイルが変更された PR のみを対象にする場合
on:
  pull_request:
    paths:
      - "src/**/*.ts"
      - "src/**/*.tsx"

# 特定のユーザーによる PR のみを対象にする場合
jobs:
  claude-review:
    if: |
      github.event.pull_request.user.login == 'external-contributor' ||
      github.event.pull_request.author_association == 'FIRST_TIME_CONTRIBUTOR'
```

---

## セットアップ手順

1. **シークレットの登録**

   リポジトリの **Settings → Secrets and variables → Actions** から、以下のシークレットを登録してください。

   - `CLAUDE_CODE_OAUTH_TOKEN`: [Claude Code](https://claude.ai/code) の OAuth トークン

2. **ワークフローの有効化**

   `.github/workflows/` ディレクトリにワークフローファイルが存在していれば、GitHub Actions は自動的に有効になります。

3. **動作確認**

   - Issue またはプルリクエストのコメントに `@claude` を含めて投稿し、Claude が応答することを確認してください。
   - プルリクエストを作成し、自動コードレビューが実行されることを確認してください。

---

## 参考リンク

- [claude-code-action リポジトリ](https://github.com/anthropics/claude-code-action)
- [利用方法ドキュメント（usage.md）](https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md)
- [Claude Code CLI リファレンス](https://code.claude.com/docs/en/cli-reference)
