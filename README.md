# useEffect道場 🥋

React の useEffect を「正しく理解し、可能な限り使わない・隠蔽する」ことを体験的に学ぶショーケース型アプリ。レンダー回数の増加・StrictMode の二重実行・レースコンディションなどの問題を、自分の操作で発生させて目の前で観察できます。

- 各 Step は 1 ルート = Zenn 記事の 1 章に対応（Step 0〜6）
- 各お題は Bad / Good をワンタップで切り替えて比較
- 仕様の詳細は [docs/implementation-plan.md](docs/implementation-plan.md) を参照

| ルート                  | 内容                                                |
| ----------------------- | --------------------------------------------------- |
| `/`                     | Step 一覧と判断フローチャート                       |
| `/step0-what-is-effect` | useEffect の正しい用途（タイマー + クリーンアップ） |
| `/step1-derived-state`  | 派生状態に useEffect は要らない                     |
| `/step2-event-handler`  | イベント起因の処理はハンドラへ                      |
| `/step3-reset-with-key` | props 変更時の state リセットは key で              |
| `/step4-data-fetching`  | データフェッチの闇（レースコンディション）          |
| `/step5-custom-hooks`   | カスタムフックによる隠蔽                            |
| `/step6-ssr-loader`     | loader + server function で useEffect ゼロ          |

> ⚠️ 教材の都合で StrictMode は常に ON、`/api/search` にはわざと 300〜2000ms のランダム遅延が入っています。

---

## ベーステンプレート

> [lightsound/tanstack-start-start](https://github.com/lightsound/tanstack-start-start) をベースに、Tailwind CSS を [Mantine](https://mantine.dev/) に置き換えた [テンプレート](https://github.com/shimpei1494/tanstack-start-start-mantine) から開始。

[TanStack Start](https://tanstack.com/start) と [TanStack Router](https://tanstack.com/router) を使ったアプリケーション。開発・ビルド・フォーマット・リント・テストは [Vite+](https://viteplus.dev/) で統一管理。

## 含まれるもの

- **TanStack Start** — `src/routes/` 配下のファイルベースルーティング
- **React 19** + **TypeScript**
- **Mantine** — UIコンポーネントライブラリ
- **Vite+** 管理ツール：Oxlint、Oxfmt、`vite-plus/test` によるテスト（ワークフローや注意点は [AGENTS.md](AGENTS.md) を参照）

## 必要な環境

[Vite+](https://viteplus.dev/guide/) をインストールして `vp` コマンドを PATH に追加してください。

パッケージマネージャーは **`pnpm@10.32.1`** を使用。依存関係の管理は `vp install` などの Vite+ コマンドで行い、`pnpm` / `npm` / `yarn` を直接呼ぶのは避けてください。

## セットアップ

\`\`\`bash
git clone <このリポジトリのURL>
cd tanstack-start-start-mantine
vp install
vp config
vp dev
\`\`\`

`vp config` を実行すると git の `core.hookspath` が `.vite-hooks/_` に設定され、コミット前に `vp staged`（ステージ済みファイルのチェック）が自動実行されるようになります。

ターミナルに表示された URL（デフォルトは `http://localhost:5173`）をブラウザで開く。

## よく使うコマンド

| コマンド     | 内容                                                   |
| ------------ | ------------------------------------------------------ |
| `vp dev`     | HMR付きの開発サーバー起動                              |
| `vp build`   | プロダクションビルド                                   |
| `vp preview` | プロダクションビルドのローカルプレビュー               |
| `vp check`   | フォーマット・リント・型チェック（`--fix` で自動修正） |
| `vp test`    | テスト実行                                             |
| `vp help`    | コマンド一覧の表示                                     |

`package.json` のスクリプト（`dev`、`build`、`check`、`test` など）は同じ `vp` コマンドに委譲しています。

任意のメンテナンスツール（`vp check` には含まれない）：

- `vp run knip` — 未使用ファイル・依存関係・エクスポートの検出（`knip.config.ts`）
- `vp run doctor` — React ヘルスチェック（`react-doctor`、`--no-lint` 付き）

## ライセンス

[MIT](LICENSE.md)
