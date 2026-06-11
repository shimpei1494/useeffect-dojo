import { Group, List, Stack, Text, TextInput } from "@mantine/core";
import { IconBug, IconCircleCheck } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CodeBlock } from "../components/CodeBlock";
import { DemoLayout } from "../components/DemoLayout";
import { useEventLog, useRenderLogger } from "../components/EventLog";
import type { FlowNode } from "../components/FlowDiagram";
import { RenderCounter, useRenderCount } from "../components/RenderCounter";
import { getStep } from "../content/steps";

export const Route = createFileRoute("/step1-derived-state")({
  component: Step1Page,
});

// 商品リスト（ローカル定数）。フィルター対象のデータ
const products = [
  "ワイヤレスキーボード",
  "ワイヤレスマウス",
  "メカニカルキーボード",
  "ゲーミングマウス",
  "USBハブ",
  "USBケーブル",
  "モニターアーム",
  "モニターライト",
  "ウェブカメラ",
  "ヘッドセット",
  "スピーカー",
  "マイクスタンド",
  "ノートPCスタンド",
  "デスクマット",
  "電源タップ",
  "外付けSSD",
  "ドッキングステーション",
  "トラックボール",
  "リストレスト",
  "ケーブルオーガナイザー",
];

function filterProducts(query: string): string[] {
  return products.filter((name) => name.includes(query.trim()));
}

// --- Bad: フィルター結果を state に持ち、useEffect で同期する ---

function BadDemo() {
  const renderCount = useRenderCount();
  useRenderLogger("SearchBad");
  const { log } = useEventLog();

  const [query, setQuery] = useState("");
  // 😈 レンダー結果から計算できる値を state にしてしまっている
  const [filteredItems, setFilteredItems] = useState(products);

  // 😈 query を監視して再計算 → setState → もう1回レンダー
  useEffect(() => {
    log("effect", `effect 実行: query="${query}" で再計算して setFilteredItems`);
    setFilteredItems(filterProducts(query));
  }, [query, log]);

  return (
    <SearchDemoView
      filteredItems={filteredItems}
      onQueryChange={setQuery}
      query={query}
      renderCount={renderCount}
    />
  );
}

// --- Good: レンダー中にただ計算する ---

function GoodDemo() {
  const renderCount = useRenderCount();
  useRenderLogger("SearchGood");

  const [query, setQuery] = useState("");
  // 😇 state も effect も不要。レンダー中に計算するだけ
  const filteredItems = filterProducts(query);

  return (
    <SearchDemoView
      filteredItems={filteredItems}
      onQueryChange={setQuery}
      query={query}
      renderCount={renderCount}
    />
  );
}

// 表示部分は Bad / Good で共通
function SearchDemoView(props: {
  filteredItems: string[];
  onQueryChange: (value: string) => void;
  query: string;
  renderCount: number;
}) {
  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Text fw={600} size="sm">
          商品検索（全{products.length}件）
        </Text>
        <RenderCounter count={props.renderCount} />
      </Group>
      <TextInput
        onChange={(e) => props.onQueryChange(e.currentTarget.value)}
        placeholder="例: キーボード"
        value={props.query}
      />
      <Text c="dimmed" size="xs">
        {props.filteredItems.length}件ヒット
      </Text>
      <List size="sm" spacing={2}>
        {props.filteredItems.map((name) => (
          <List.Item key={name}>{name}</List.Item>
        ))}
      </List>
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const badCode = `
function SearchBad() {
  const [query, setQuery] = useState("");
  // 😈 レンダー結果から計算できる値を state にしてしまっている
  const [filteredItems, setFilteredItems] = useState(products);

  // 😈 query が変わるたびに effect で再計算して setState
  //    → 1入力につき「入力反映のレンダー」+「setState によるレンダー」の2回走る
  useEffect(() => {
    setFilteredItems(products.filter((name) => name.includes(query)));
  }, [query]);

  return (
    <>
      <TextInput value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      <ItemList items={filteredItems} />
    </>
  );
}
`;

const goodCode = `
function SearchGood() {
  const [query, setQuery] = useState("");

  // 😇 レンダー中にただ計算する。state も effect も不要
  const filteredItems = products.filter((name) => name.includes(query));

  return (
    <>
      <TextInput value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      <ItemList items={filteredItems} />
    </>
  );
}
`;

const memoCode = `
// 発展: フィルターが重い計算なら useMemo で「query が変わったときだけ」再計算する。
// それでも effect + state より速い（余計なレンダーが発生しない）
const filteredItems = useMemo(
  () => products.filter((name) => name.includes(query)),
  [query],
);
`;

// フロー図: 1文字入力したときの処理の流れ
const badFlow: FlowNode[] = [
  { kind: "event", label: "文字入力", note: "ユーザーが検索ボックスに1文字入力する" },
  { kind: "state", label: "setQuery", note: "query が新しい値に更新される" },
  {
    kind: "render",
    label: "レンダー ①",
    note: "新しい query と「古い filteredItems」で表示を計算",
  },
  { kind: "commit", label: "画面反映 ①", note: "一瞬、古い検索結果が画面に表示されている" },
  { kind: "effect", label: "effect 実行", note: "query の変化を検知して、フィルターを再計算" },
  { kind: "state", label: "setFilteredItems", note: "結果を state に保存。また更新が走る" },
  { kind: "render", label: "レンダー ②", note: "今度は新しい filteredItems で再計算" },
  { kind: "commit", label: "画面反映 ②", note: "ようやく正しい結果に。1入力で2往復している" },
];

const goodFlow: FlowNode[] = [
  { kind: "event", label: "文字入力", note: "ユーザーが検索ボックスに1文字入力する" },
  { kind: "state", label: "setQuery", note: "query が新しい値に更新される" },
  {
    kind: "render",
    label: "レンダー",
    note: "レンダー中にフィルターも一緒に計算する。古い結果が挟まる余地がない",
  },
  { kind: "commit", label: "画面反映", note: "1往復で完了。effect の出番はない" },
];

function Step1Page() {
  return (
    <DemoLayout
      description={
        <Text size="sm">
          商品リストをテキストで絞り込む検索フォームです。検索ボックスに1文字入力するたびに、
          <Text component="span" fw={600}>
            レンダー回数
          </Text>
          がいくつ増えるかを Bad / Good で比べてみてください。イベントログにも注目（Bad
          では入力のたびに effect が走り、そのあとにもう1回レンダーが発生します）。
          {import.meta.env.DEV
            ? " なお開発モードでは StrictMode の影響でレンダー回数の表示が実際の2倍になります（バッジ横のアイコンにカーソルを乗せると説明が出ます）。絶対値ではなく Bad / Good の差に注目してください。"
            : null}
        </Text>
      }
      step={getStep("/step1-derived-state")}
      variants={[
        {
          code: badCode,
          demo: <BadDemo />,
          description:
            "フィルター結果を state に持ち、useEffect で同期するパターン。動きはしますが、1入力ごとに古い結果で1回レンダー → effect → setState でもう1回レンダー、と無駄が発生します。",
          flow: badFlow,
          icon: IconBug,
          iconColor: "red",
          label: "Bad",
          value: "bad",
        },
        {
          code: goodCode,
          demo: <GoodDemo />,
          description:
            "フィルター結果はレンダー中に計算するだけ。state も effect も消え、1入力 = 1レンダーになります。イベントログから effect の行が消えることを確認してください。",
          flow: goodFlow,
          icon: IconCircleCheck,
          iconColor: "teal",
          label: "Good",
          value: "good",
        },
      ]}
    >
      <Stack gap="xs">
        <Text fw={600} size="sm">
          発展: 計算が重い場合は useMemo
        </Text>
        <CodeBlock code={memoCode} title="useMemo 版（Good の発展形）" />
        <Text c="dimmed" size="sm">
          「再計算を減らしたい」が動機なら必要なのはメモ化（useMemo）であって、state + effect
          ではありません。
        </Text>
      </Stack>
    </DemoLayout>
  );
}
