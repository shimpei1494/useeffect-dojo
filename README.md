# useEffect道場 🥋

React の useEffect を「正しく理解し、可能な限り使わない・隠蔽する」ことを体験的に学ぶショーケース型アプリです。

言葉で説明する代わりに、**レンダー回数の増加・StrictMode の二重実行・二重 fetch・レースコンディション**といった問題を、自分の操作で実際に発生させて観察します。各お題は Bad / Good をワンタップで切り替えて比較でき、画面上のイベントログ・ネットワークログ・レンダーカウンターが「何が起きたか」を可視化します。

## 学習の流れ

1 ステップ = 1 ルート = Zenn 記事の 1 章に対応しています。Step 0 から順に進むのがおすすめです。

| Step | ルート                  | 学ぶこと（判断基準フレーズ）                                                |
| ---- | ----------------------- | --------------------------------------------------------------------------- |
| -    | `/`                     | Step 一覧と「useEffect を書きたくなったら」判断フローチャート               |
| 0    | `/step0-what-is-effect` | useEffect は「外部システムとの同期」のためのフック                          |
| 1    | `/step1-derived-state`  | レンダー結果から計算できるものは state にしない                             |
| 2    | `/step2-event-handler`  | 原因がユーザー操作なら、処理は操作の場所（ハンドラ）に書く                  |
| 3    | `/step3-reset-with-key` | props が変わったら全部リセットしたいなら、コンポーネントごと作り直す（key） |
| 4    | `/step4-data-fetching`  | useEffect での fetch は“正しく書く”のが非常に難しい。書かない選択肢を持つ   |
| 5    | `/step5-custom-hooks`   | 消せない useEffect は、名前のついたフックに閉じ込める                       |
| 6    | `/step6-ssr-loader`     | 初期データはサーバーで取れば、useEffect もローディング分岐も消える          |

判断基準フレーズは [`src/content/phrases.ts`](src/content/phrases.ts) に集約しています。実装仕様の詳細は [docs/implementation-plan.md](docs/implementation-plan.md) を参照してください。

## 教材としての意図的な仕掛け

通常のアプリでは避けるべき設定・実装を、学習のためにわざと入れています。

- **StrictMode は常に ON** — 開発時の「effect 実行 → クリーンアップ → 再実行」を教材として観察するため。レンダーカウンターの表示値も開発時は実際の 2 倍になります（比率に注目してください）
- **本番ビルドでは StrictMode の二重実行が行われない**（React の仕様）ため、二重 fetch・2 倍速の時計などは開発モードでのみ再現します。説明文は `import.meta.env.DEV` でビルドごとに自動で切り替わり、StrictMode の動き自体は Step 0 のライフサイクル図（開発モードタブ）でデプロイ版でも学べます
- **モック検索 API（`/api/search?q=`）は 300〜2000ms のランダム遅延つき** — レースコンディションを高確率で再現するため。`error` と検索すると必ず 500 を返します（Step 4 の自動リトライ体験用）
- **Bad なコードをわざと実装** — Step 0 のクリーンアップ忘れ、Step 4 の素朴な useEffect fetch など。これらのファイルに限って react-doctor の該当 lint ルールをオフにしています（`vite.config.ts` 参照）
- **表示用コードは手書きの文字列定数** — 各ページの `badCode` / `goodCode` 等。実装からログ呼び出しを除いたものなので、実装を変えたら定数も更新してください

## セットアップ

[Vite+](https://viteplus.dev/guide/) をインストールして `vp` コマンドを PATH に追加してください。パッケージマネージャーは **`pnpm@10.32.1`** を使用しますが、直接呼ばず `vp install` などの Vite+ コマンドを使います。

```bash
git clone <このリポジトリのURL>
cd useeffect-dojo
vp install
vp config   # コミット前チェック（vp staged）の git hook を設定
vp dev
```

ターミナルに表示された URL（デフォルトは `http://localhost:5173`）をブラウザで開いてください。

## よく使うコマンド

| コマンド     | 内容                                                   |
| ------------ | ------------------------------------------------------ |
| `vp dev`     | HMR付きの開発サーバー起動                              |
| `vp build`   | プロダクションビルド                                   |
| `vp preview` | プロダクションビルドのローカルプレビュー               |
| `vp check`   | フォーマット・リント・型チェック（`--fix` で自動修正） |
| `vp test`    | テスト実行                                             |

任意のメンテナンスツール（`vp check` には含まれない）：

- `vp run knip` — 未使用ファイル・依存関係・エクスポートの検出
- `vp run doctor` — React ヘルスチェック（react-doctor）

エージェント向けのワークフロー・注意点は [AGENTS.md](AGENTS.md) を参照してください。

## 技術スタック

- **TanStack Start / TanStack Router** — ファイルベースルーティング・SSR・loader・server function（Step 6）
- **React 19** + **TypeScript**（React Compiler 有効）
- **Mantine** — UI コンポーネント / **Tabler Icons** — アイコン
- **TanStack Query** — Step 4 Fix3 のデータフェッチ
- **shiki**（@mantine/code-highlight 経由） — コードハイライト
- **Vite+** — 開発・ビルド・lint（Oxlint）・format（Oxfmt）・テストの統一管理

## ディレクトリ構成

```
src/
  routes/             各Stepのページ（1ステップ = 1ルート）
    api/search.ts     ランダム遅延つきモック検索API
  components/         共通部品
    DemoLayout.tsx    Stepページの骨格（Bad/Good切り替え・可視化パネル・コード表示）
    FlowDiagram.tsx   処理の流れをステップ送り/自動再生で追えるフロー図
    EventLog.tsx      effect/cleanup/fetch等のイベントを時系列表示
    NetworkLog.tsx    リクエストの送信順と応答順（逆転の強調表示）
    RenderCounter.tsx レンダー回数の計測・表示（effect不使用）
  hooks/              Step 4・5 で作るカスタムフック（useFetch / useWindowSize / useDebounce）
  server/search.ts    検索ロジック本体（Step 4 と 6 で共有）
  content/            判断基準フレーズとStepメタデータ
```

## ベーステンプレート

[shimpei1494/tanstack-start-start-mantine](https://github.com/shimpei1494/tanstack-start-start-mantine)（[lightsound/tanstack-start-start](https://github.com/lightsound/tanstack-start-start) の Mantine 版）から開始しています。

## ライセンス

[MIT](LICENSE.md)
