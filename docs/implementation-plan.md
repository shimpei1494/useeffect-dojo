# useEffect道場 実装計画書

React の useEffect を「正しく理解し、可能な限り使わない・隠蔽する」ことを初学者に体験的に学ばせるショーケース型アプリの実装指示書。完成後、Zenn記事と1対1対応させて公開する。

> テンプレート（TanStack Start + Mantine + Vite+）のセットアップや `vp` コマンドの使い方は [README.md](../README.md) と [AGENTS.md](../AGENTS.md) を参照。本ドキュメントはアプリ固有の仕様のみを記載する。

---

## 1. プロジェクト概要

### 目的

- useEffect の正しい用途（外部システムとの同期）を最初に提示する
- 「実は useEffect が不要だった」典型パターンを Bad / Good 比較で体験させる
- useEffect を消せない場合の「カスタムフックによる隠蔽」を教える
- 最終的に TanStack Start の loader / server function で「クライアントフェッチ自体をなくす」ところまで導く

### 設計思想（最重要）

- **言葉で説明するのではなく、問題を目の前で再現させる**。レンダー回数の増加、二重fetch、レースコンディションを、ユーザー自身の操作で発生させて可視化する
- 各お題ページは Bad / Good をワンタップで切り替えて比較できる
- 1ステップ = 1ルート = Zenn記事の1章。記事からアプリの該当ページとGitHubの該当ディレクトリにリンクする

### 守るべき規約

- StrictMode は **ON のまま**にする（開発時の effect 二重実行を教材として使うため）
- 追加ライブラリは最小限：`@tanstack/react-query`（Step 4-3 用）、コードハイライト用に `shiki`（または軽量な代替）。それ以外は Mantine と標準APIで賄う
- すべてのデモコードは「初学者が読めること」を最優先。過度な抽象化・型パズルを避け、コメントは日本語で書く

---

## 2. ルート構成

```
src/routes/
  index.tsx                  … トップ。各Stepへのナビゲーション（カード一覧）
  step0-what-is-effect.tsx   … useEffectの正しい用途（タイマー + クリーンアップ）
  step1-derived-state.tsx    … 派生状態にuseEffectは不要
  step2-event-handler.tsx    … イベント起因の処理はハンドラへ
  step3-reset-with-key.tsx   … props変更時のstateリセットはkeyで
  step4-data-fetching.tsx    … データフェッチの闇（レースコンディション）
  step5-custom-hooks.tsx     … カスタムフックによる隠蔽
  step6-ssr-loader.tsx       … loaderでuseEffectをゼロに（SSR編）
  api/search.ts              … ランダム遅延つきモック検索API（APIルート or server function）
```

レイアウト（`__root.tsx` など）に Mantine の `AppShell` を使い、サイドバーに Step 一覧を常時表示してステップ間を行き来しやすくする。

---

## 3. 共通コンポーネント

`src/components/` に以下を作り、全Stepページで使い回す。

### 3.1 `DemoLayout`

各Stepページの骨格。以下を含む：

- ページタイトル・お題の説明文（このStepで学ぶ「判断基準」を一言フレーズで表示）
- Bad / Good 切り替え（Mantine `SegmentedControl`）。切り替え時はデモの状態をリセットする（`key` を切り替えるだけでよい。これ自体が Step 3 の教材の伏線になる）
- デモ表示エリア
- 可視化パネル（下記 3.2〜3.4）
- 該当コードの表示（3.5）

### 3.2 `RenderCounter`

`useRef` でレンダー回数をカウントして表示する小型コンポーネント。「Bad では1操作で2回レンダーされる」等を数値で見せる。effect を使わず ref のインクリメントだけで実装する（カウント自体に effect を使うと本末転倒）。

### 3.3 `EventLog`

effect の実行・クリーンアップ・fetch開始・fetch完了などのイベントをタイムスタンプつきで時系列表示するログパネル。実装方針：

- 軽量な Context + reducer で `log(message: string)` を全デモから呼べるようにする
- ログ行には種別（effect / cleanup / fetch / render）に応じた色付きバッジ（Mantine `Badge`）を付ける
- クリアボタンを付ける

### 3.4 `NetworkLog`

fetch リクエストの「開始 → 完了（所要ms）」を1行ずつ表示。レースコンディションのデモで「先に出したリクエストが後から返ってきた」ことが一目でわかるよう、リクエストごとに連番IDを振る。EventLog と統合してもよいが、Step 4 では並び順の逆転を強調表示すること。

### 3.5 `CodeBlock`

shiki 等でハイライトしたコード片を表示。各デモの Bad / Good それぞれの核心部分（10〜30行程度）を文字列定数として持たせて表示する。実装コードそのものを抽出する仕組みは不要（メンテコストが高いため、表示用コードは手書きの定数でよい。ただし実装と乖離しないよう注意コメントを残す）。

---

## 4. 各Stepの実装仕様

### Step 0: useEffectとは何か（正しい使い方を先に見せる）

- **お題**: 1秒ごとに進む時計（`setInterval`）
- **学ぶこと**: useEffect は「外部システムとの同期」のためのフック。タイマーは React の外の世界なので正当な用途
- **デモ内容**:
  - 時計の表示 / 非表示をトグルできるようにし、アンマウント時にクリーンアップが走ることを EventLog で見せる
  - StrictMode により開発時は「effect → cleanup → effect」と2回実行される様子をログで見せ、「これはバグ検出のための仕様」と説明文に明記
- **Bad/Good比較**: このStepのみ比較なし（正解だけを見せる）。ただし「クリーンアップを書き忘れた場合」をオプションのトグルで体験できるとよい（トグル連打で interval が多重起動し時計が高速化する様子が見える）

### Step 1: 派生状態に useEffect は要らない

- **お題**: 商品リスト（ローカル定数20件程度）のテキスト検索フィルター
- **判断基準フレーズ**: 「レンダー結果から計算できるものは state にしない」
- **Bad**: `items` と `query` を監視する useEffect 内で `setFilteredItems`。RenderCounter で1入力につき2回レンダーされることを見せる
- **Good**: レンダー中に `items.filter(...)` で直接計算。重い計算を想定した発展形として `useMemo` 版も併記
- **可視化**: RenderCounter の差、EventLog で effect 実行が消えること

### Step 2: イベント起因の処理はイベントハンドラへ

- **お題**: フォーム送信後に成功通知（Mantine `notifications`）を出す
- **判断基準フレーズ**: 「原因がユーザー操作なら、処理は操作の場所（ハンドラ）に書く」
- **Bad**: `submitted` state を useEffect で監視して通知を発火。通知が二重に出る・リセット処理が必要になる等の歪みを見せる
- **Good**: `onClick` / 送信ハンドラ内で直接通知を呼ぶ
- **可視化**: EventLog で「state更新 → 再レンダー → effect → 通知」の遠回りと「ハンドラ → 通知」の直行の差を見せる

### Step 3: props 変更時の state リセットは `key` で

- **お題**: ユーザー切り替えタブ + コメント入力欄。ユーザーを切り替えたら入力中テキストをクリアしたい
- **判断基準フレーズ**: 「propsが変わったら全部リセットしたいなら、コンポーネントごと作り直す（key）」
- **Bad**: `userId` を監視する useEffect で `setComment('')`。一瞬前のユーザーのテキストが見えるチラつき（余計な1レンダー）が起きることを RenderCounter とログで示す
- **Good**: `<CommentForm key={userId} />`。effect ゼロ、チラつきなし
- **補足**: DemoLayout の Bad/Good 切り替えで `key` リセットを既に使っていることをここでネタばらしする

### Step 4: データフェッチの闇（クライマックス）

- **お題**: 検索ボックスに入力するたびにモックAPI（§5）を叩いて結果を表示
- **判断基準フレーズ**: 「useEffectでのfetchは"正しく書く"のが非常に難しい。書かない選択肢を持つ」
- **デモは4段階**（SegmentedControl を Bad / Fix1 / Fix2 / Fix3 の4択にする）:
  1. **Bad**: 素朴な useEffect fetch。モックAPIのランダム遅延により「"react" と打ち終わったのに "rea" の結果が表示される」レースコンディションを実際に再現。NetworkLog でリクエスト順と応答順の逆転を強調表示。StrictMode による二重fetchもここで観察させる
  2. **Fix1（正しく書く）**: クリーンアップ + `ignore` フラグ（AbortController 版もコード表示で併記）。「正しく書けるが、毎回これを書くのは現実的でない」と説明
  3. **Fix2（隠蔽する）**: 自作 `useFetch(url)` カスタムフックに Fix1 のロジックを封じ込める。コンポーネント側のコードが激減することを CodeBlock の行数差で見せる
  4. **Fix3（ライブラリに任せる）**: TanStack Query（`useQuery`）。キャッシュ・ローディング・エラー・重複排除まで解決されることを体験させる（同じ検索語を再入力すると即表示＝キャッシュ、を NetworkLog で確認）
- **実装注意**: ローディング表示は Mantine `Loader`/`Skeleton`。エラー時のリトライも Fix3 でのみ動くようにして差を出す

### Step 5: カスタムフックで隠蔽する

- **お題**: `useWindowSize`（resizeイベント購読）と `useDebounce`（タイマー）を自作
- **判断基準フレーズ**: 「消せないuseEffectは、名前のついたフックに閉じ込める」
- **デモ内容**:
  - Bad: コンポーネント内に resize リスナーの useEffect をベタ書き
  - Good: `useWindowSize()` 呼び出し1行に
  - 発展: `useSyncExternalStore` 版の `useWindowSize` をコード表示のみで紹介（外部ストア購読の本来の解であることを一言添える）
  - 最後に Mantine Hooks（`useViewportSize`, `useDebouncedValue`）を紹介し「実務では実績あるライブラリのフックを使えば自分で effect を書く機会はさらに減る」と着地
- **Step 4 との接続**: 検索ボックスに `useDebouncedValue` を組み合わせ、NetworkLog でリクエスト数が激減する様子を見せる

### Step 6: そもそもクライアントで取らない（SSR / loader 編）

- **お題**: Step 4 と同一の検索ページを TanStack Start の `loader` + server function で書き直す
- **判断基準フレーズ**: 「初期データはサーバーで取れば、useEffectもローディング分岐も消える」
- **デモ内容**:
  - 検索語を URL の search params（`validateSearch`）で管理し、`loader` で同じモック検索ロジック（server function 化したもの）を呼ぶ
  - Step 4 Bad 版とのコード全文比較を CodeBlock で並べる（useEffect・useState・ローディング分岐が消えていることを強調）
  - ブラウザの「ソースを表示」でHTMLに結果が含まれている（=SSRされている）ことを確認する手順を説明文に入れる
- **注意**: SSRの概念説明は最小限に留める。「useEffectを減らす手段の一つ」というフレーミングを崩さない

---

## 5. モックAPI仕様

CSR編（Step 4）とSSR編（Step 6）で**同じ検索ロジック**を使い、比較を公平にする。

- `src/server/search.ts` に検索ロジック本体を置く：
  - データ: プログラミング用語 or 商品データ 50件程度のローカル配列
  - `searchItems(query: string): Item[]` … 部分一致フィルター
- Step 4 用: APIルート（`src/routes/api/search.ts`）として公開。**300ms〜2000msのランダム遅延**を `setTimeout` で入れる（レースコンディション再現の要）。クエリパラメータ `?q=` を受ける
- Step 6 用: server function として `searchItems` を呼ぶ。遅延は同じ関数を共有
- 遅延幅は定数化し、デモ画面上にも「このAPIはわざと300〜2000ms遅延します」と明記する

---

## 6. 実装順序

1. テンプレートのセットアップ確認（`vp install` → `vp dev` が動くこと）
2. 共通コンポーネント（DemoLayout / RenderCounter / EventLog / NetworkLog / CodeBlock）と AppShell レイアウト
3. **Step 1**（最小構成で Bad/Good 構造の雛形を確立する。ここで DemoLayout の使い勝手を固める）
4. Step 0 / Step 2 / Step 3（雛形の横展開）
5. モックAPI（§5）
6. **Step 4**（最も工数がかかる。遅延幅の調整でレースコンディションが高確率で再現するようチューニングする）
7. Step 5（Step 4 の Fix2 を流用）
8. Step 6（loader 版）
9. トップページ（Step一覧カード + 学習フローチャート図）
10. 仕上げ: `vp check --fix` / `vp test` を通す。可能なら RenderCounter・モック検索ロジックに最低限のユニットテストを書く

---

## 7. Zenn記事との対応（参考）

| 記事の章                                 | アプリのルート              |
| ---------------------------------------- | --------------------------- |
| 導入: 「useEffectを避けろ」の本当の意味  | `/`（トップ）               |
| useEffectの正しい用途                    | `/step0-what-is-effect`     |
| 派生状態 / イベント / keyリセット        | `/step1`〜`/step3`          |
| データフェッチの闇                       | `/step4-data-fetching`      |
| カスタムフックという戦略                 | `/step5-custom-hooks`       |
| loaderでゼロにする                       | `/step6-ssr-loader`         |
| まとめ: 判断フローチャート               | `/`（トップに図を再掲）     |

各Stepページの説明文に書く「判断基準フレーズ」は、記事の各章見出し直下にも同じ文言で再掲する想定。実装時はフレーズを定数ファイル（`src/content/phrases.ts` など）に集約しておくと記事執筆時にコピペしやすい。

---

## 8. やらないこと（スコープ外）

- 認証・DB・本物の外部API連携
- Next.js / React Server Components の解説
- useEffect の依存配列 lint ルールの網羅的解説（必要箇所で一言触れる程度）
- 表示用コードの自動抽出機構（手書き定数で十分）
