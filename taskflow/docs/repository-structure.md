# リポジトリ構造定義書

`taskflow/` ディレクトリそのものがDevTaskのnpmパッケージルートを兼ねる。`docs/` `.steering/` は本ディレクトリの `CLAUDE.md` に定義された開発プロセス用ディレクトリであり、アプリケーションのソースコードとは独立して管理する。

## フォルダ・ファイル構成

```
taskflow/
├── CLAUDE.md                      # 本プロジェクトの開発プロセス定義
├── README.md                      # 利用者向けセットアップ・使い方
├── package.json                   # dependencies は空。devDependenciesのみ使用
├── tsconfig.json                  # JSDoc型チェック用（tsc --noEmit --checkJs）
├── eslint.config.js               # ESLint設定
├── .prettierrc                    # Prettier設定
├── .gitignore                     # tasks.json実データ等の除外
│
├── docs/                          # 永続的ドキュメント
│   ├── product-requirements.md
│   ├── functional-design.md
│   ├── architecture.md
│   ├── repository-structure.md    # 本ファイル
│   ├── development-guidelines.md
│   └── glossary.md
│
├── .steering/                     # 作業単位ドキュメント
│   └── [YYYYMMDD]-[開発タイトル]/
│       ├── requirements.md
│       ├── design.md
│       └── tasklist.md
│
├── bin/
│   └── devtask.js                 # npm bin エントリポイント（shebang付き、src/cli/index.jsを呼び出すのみ）
│
├── src/                           # アプリケーション本体
│   ├── cli/
│   │   └── index.js               # 引数パース（util.parseArgs）・サブコマンドディスパッチ
│   ├── commands/                  # 1コマンド1ファイル
│   │   ├── init.js
│   │   ├── add.js
│   │   ├── list.js
│   │   ├── show.js
│   │   ├── done.js
│   │   ├── edit.js
│   │   ├── remove.js
│   │   └── search.js
│   ├── core/
│   │   ├── project.js             # プロジェクトルート探索（.git検索）
│   │   ├── store.js               # tasks.json 読み書き・ロック・バックアップ
│   │   ├── task.js                # バリデーション・状態遷移ルール
│   │   └── id.js                  # ID採番
│   ├── formatters/
│   │   ├── table.js
│   │   └── json.js
│   └── utils/
│       ├── errors.js              # エラー種別・終了コードの統一定義
│       ├── date.js                # ISO 8601日付処理・期限判定
│       └── color.js               # NO_COLOR / 非TTY対応
│
├── test/                          # node:test によるテスト（srcと同じ階層構造をミラー）
│   ├── commands/
│   │   └── *.test.js
│   ├── core/
│   │   └── *.test.js
│   ├── formatters/
│   │   └── *.test.js
│   ├── cli/
│   │   └── *.test.js
│   └── integration/                # 複数レイヤーにまたがる結合テスト（ロック競合の別プロセス検証等）
│       └── *.test.js
│
└── build/
    └── sea-config.json            # Node.js SEA（単一バイナリ）ビルド設定
```

CI定義（`taskflow-ci.yml`）はリポジトリルート直下の `.github/workflows/` に配置する。GitHub Actionsはリポジトリルートの `.github/workflows/` 配下しかワークフローとして認識しないため、`taskflow/` 配下に置いても実行されない。モノレポ構成であることを踏まえ、`paths: ['taskflow/**']` で本ディレクトリの変更時のみトリガーし、各ステップは `working-directory: taskflow` で実行する。

```
<リポジトリルート>/.github/workflows/taskflow-ci.yml   # lint / typecheck / test
```

## ディレクトリの役割

| ディレクトリ | 役割 |
|---|---|
| `docs/` | アプリケーション全体の恒久的な設計・要求ドキュメント。基本設計が変わらない限り更新しない |
| `.steering/` | 個々の開発作業（初回実装、機能追加、バグ修正等）ごとの要求・設計・タスクリスト。作業完了後も履歴として保持する |
| `bin/` | npmの `bin` フィールドから参照される実行エントリ。ロジックを持たず `src/cli/index.js` を呼び出すだけの薄いラッパー |
| `src/cli/` | コマンドライン引数の解析とサブコマンドへのディスパッチのみを担う。ビジネスロジックは持たない |
| `src/commands/` | 各サブコマンドのユースケース実装。`docs/functional-design.md` のコマンド一覧と1対1対応する |
| `src/core/` | プロジェクト解決・データ永続化・ドメインロジック（タスクのバリデーションや状態遷移）。コマンド層から共通で呼ばれる |
| `src/formatters/` | タスクデータの出力表現（表形式・JSON）への変換のみを担う。副作用（ファイルI/O等）を持たない |
| `src/utils/` | 特定のコマンド・ドメインに属さない汎用処理（エラー定義、日付処理、色制御） |
| `test/` | `src/` の構造をミラーしたテストコード。`node --test` で実行する。複数レイヤーにまたがる検証は `test/integration/` に置く |
| `build/` | 単一バイナリ配布（SEA）のためのビルド設定・スクリプト |
| （リポジトリルート）`.github/workflows/` | CI定義（lint/typecheck/test）。GitHub Actionsの制約上、`taskflow/` 配下ではなくリポジトリルートに置く |

## ファイル配置ルール

- **新しいサブコマンドを追加する場合**は、`src/commands/<コマンド名>.js` を1ファイル追加し、対応するテストを `test/commands/<コマンド名>.test.js` に追加する。`docs/functional-design.md` のコマンド一覧表の更新も同時に行う
- **`src/commands/*.js` はプロジェクト解決・ストア操作・フォーマットをすべて `core/` `formatters/` に委譲**し、ファイル自体にはユースケースの手順（オーケストレーション）のみを書く。`fs` への直接アクセスは `core/store.js` に閉じ込め、他のモジュールから直接ファイル操作を行わない
- **`core/` 配下のモジュールはコマンド層に依存しない**（`commands/` → `core/` の一方向依存のみを許可し、逆方向の依存は禁止する）
- **テストファイルは対応するソースファイルと同じ相対パス**に `.test.js` 拡張子で配置する（例: `src/core/task.js` → `test/core/task.test.js`）。1テストファイルにつき1対象モジュールを基本とする
- **`tasks.json` 等の実行時生成データはリポジトリに含めない**。`.gitignore` で `**/.devtask/` を除外する（`test/fixtures/` 配下のサンプルデータは除く）
- **`docs/` 配下のファイルは本ドキュメントで定義した6ファイル構成を維持**し、新しい永続ドキュメントが必要になった場合はこのファイル（`repository-structure.md`）の一覧を更新してから追加する
- **`.steering/` 配下は日付とタイトルでディレクトリを分け、既存の作業ディレクトリの内容を上書きしない**（`CLAUDE.md` のステアリングディレクトリ命名規則に従う）
