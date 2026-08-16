# 技術仕様書

## テクノロジースタック

| 領域 | 採用技術 | 備考 |
|---|---|---|
| 言語・ランタイム | Node.js 20 LTS以上 / JavaScript (ESM) | 型付けはJSDoc + `tsc --noEmit`によるチェックのみとし、トランスパイル・ビルドステップは持たない |
| CLI引数解析 | `node:util` の `parseArgs` | 外部パッケージを使わず標準機能で完結させる |
| ファイルシステム操作 | `node:fs` / `node:fs/promises` / `node:path` | クロスプラットフォームのパス解決に `node:path` を使用 |
| データ永続化 | ローカルJSONファイル（`.devtask/tasks.json`） | DBエンジンは使用しない（`node:sqlite`は不採用。理由は後述） |
| テスト | `node:test` + `node:assert`（標準組み込みテストランナー） | 外部テストフレームワークを追加しない |
| 配布 | npmパッケージ（`npm publish`）+ Node.js SEA（Single Executable Applications）による単一バイナリ | SEAはNode.js標準機能であり追加ツール（pkg/nexe等）に依存しない |
| Lint / フォーマット | ESLint / Prettier（devDependencyのみ） | 実行時（`dependencies`）には影響しない。エンドユーザーのインストールフットプリントはゼロ依存を維持する |
| CI | GitHub Actions | lint・型チェック・テスト・SEAビルド確認を実行する |

### 技術選定の理由

- **ランタイム依存ゼロ方針**: `breakout/` `task-app/` と同様、本リポジトリは「ビルドステップ・依存パッケージを持たない」思想を踏襲する。CLIツールは配布のために `package.json` を必要とするが（他の2サブプロジェクトとの違い）、`dependencies` は空を維持し、必要な機能はすべてNode.js標準モジュールで実装する
- **`node:sqlite`を採用しない**: `task-app/`ではマルチデバイス共有のためSQLiteを採用しているが、DevTaskはプロジェクトごとのローカル完結型であり、同時アクセス数・データ量ともに小規模（PRD想定: 〜1000件程度）なため、単一JSONファイル＋ファイルロックで要件を満たせると判断した。DBエンジンを持ち込むことによる依存・複雑性の増加を避ける
- **TypeScriptのトランスパイルを行わない**: ビルドステップを持たないというリポジトリ全体の方針に合わせ、型安全性はJSDocコメントと `tsc --noEmit --checkJs` による静的チェックのみで担保し、実行時コードは素のJavaScriptのまま配布する
- **SEAによる単一バイナリ**: `docs/product-requirements.md` のビジネス要件（単一バイナリ配布）を、Node.js 20以降の標準機能であるSEAで満たし、pkg/nexeのような追加ビルドツールへの依存を避ける

## 開発ツールと手法

- **バージョン管理**: Git / GitHub
- **開発プロセス**: 本ディレクトリの `CLAUDE.md` に定義されたsteering駆動開発（`docs/`＝永続ドキュメント、`.steering/[YYYYMMDD]-[タイトル]/`＝作業単位ドキュメント）に従う
- **モジュール形式**: ESM（`import`/`export`）。`package.json` に `"type": "module"` を設定する
- **CI（GitHub Actions）**:
  - `lint`: ESLintによる静的解析
  - `typecheck`: `tsc --noEmit --checkJs` によるJSDoc型チェック
  - `test`: `node --test` による単体テスト実行
  - `build`: SEAによる単一バイナリビルドの疎通確認（成果物のスモークテスト）
- **コミット規約・命名規則等**: `docs/development-guidelines.md` で別途定義する

## 技術的制約と要件

- **対応Node.jsバージョン**: 20 LTS以上を必須とする（`util.parseArgs`の安定版、SEA機能を利用するため）
- **依存パッケージ**: `dependencies` はゼロを原則とする。`devDependencies`（ESLint/Prettier/TypeScript）は開発時のみ使用し、エンドユーザーの実行環境には影響しない
- **クロスプラットフォーム対応**:
  - パス操作は必ず `node:path` を経由し、OS依存のパス区切り文字を直書きしない
  - ファイルロックは排他的ファイル生成（`fs.open` の `wx` フラグ）で実装し、POSIX系（macOS/Linux）・Windows双方での動作を前提とする
  - SEAによる単一バイナリはmacOS/Linuxを優先対応とし、Windows対応はCIでのビルド確認をもって順次拡大する（PRD要件「可能であればWindows」に対応）
- **データ保存場所の固定**: `.devtask/tasks.json` の保存場所はプロジェクトルート直下に固定し、環境変数等によるオーバーライドは本フェーズでは提供しない（`functional-design.md` のプロジェクト判定ロジックに準拠）
- **外部ネットワーク通信を行わない**: `docs/product-requirements.md` のビジネス要件（テレメトリ非依存・ローカル完結）に従い、実行時にネットワークアクセスを行うコードを含めない

## パフォーマンス要件

- 主要コマンド（`add`/`list`/`done`等）の応答時間は、タスク件数100件程度で体感即時（100ms〜数百ms程度）、1000件程度でも1秒以内を目標とする（PRD準拠）
- **実装方針**: 初期実装では `tasks.json` 全体をメモリに読み込み、更新後に全体を書き戻すシンプルな方式を採用する。差分更新・インデックス化は行わない
- 上記方針は数千件規模までの利用を前提としたトレードオフであり、タスク件数が数万件規模に達するような使い方は本フェーズのスコープ外とする。将来その規模が必要になった場合は、ストレージ方式（SQLite等への移行）を別途 `.steering/` で検討する
