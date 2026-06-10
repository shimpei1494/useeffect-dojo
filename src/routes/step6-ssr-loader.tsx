import {
  Alert,
  Badge,
  Group,
  Loader,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { CodeTabsBlock } from "../components/CodeBlock";
import { phrases } from "../content/phrases";
import { searchItemsWithDelay } from "../server/search";

// Step 4 と同じモック検索ロジックを server function 化したもの。
// この関数の中身はサーバーでだけ実行される（クライアントのバンドルには入らない）
const searchOnServer = createServerFn({ method: "GET" })
  .inputValidator((q: string) => q)
  .handler(({ data }) => searchItemsWithDelay(data));

export const Route = createFileRoute("/step6-ssr-loader")({
  component: Step6Page,
  // 検索語は state ではなく URL（?q=...）で管理する
  validateSearch: (search: Record<string, unknown>): { q: string } => ({
    q: typeof search.q === "string" ? search.q : "",
  }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  // q が変わるたびに loader が走り、サーバーで検索してからページが更新される
  loader: ({ deps }) => searchOnServer({ data: deps.q }),
});

function Step6Page() {
  // useEffect も、結果用の useState も、ローディング分岐も無い。データは最初からある
  const result = Route.useLoaderData();
  const { q } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  // 入力欄だけはローカル state（URL更新はloader完了を待つため、入力の反応を保つ）
  const [input, setInput] = useState(q);
  const isLoading = useRouterState({ select: (s) => s.isLoading });

  return (
    <Stack gap="md" maw={1100}>
      <Group gap="sm">
        <Badge size="lg" variant="filled">
          Step 6
        </Badge>
        <Title order={2}>そもそもクライアントで取らない（SSR / loader 編）</Title>
      </Group>
      <Alert color="yellow" icon={<span>💡</span>} title="このStepの判断基準" variant="light">
        <Text fw={600}>{phrases.step6}</Text>
      </Alert>
      <Text size="sm">
        Step 4 とまったく同じ検索ページ（同じ検索ロジック・同じ300〜2000ms遅延）を、TanStack Start
        の
        <Text component="span" fw={600}>
          loader + server function
        </Text>
        で書き直しました。検索語は URL の <code>?q=</code> で管理され、データ取得はナビゲーションの
        一部としてサーバー側で終わっています。コンポーネントから useEffect・結果用の
        useState・ローディング分岐がすべて消えたことを下のコード比較で確認してください。
      </Text>

      <Stack gap="sm">
        <TextInput
          label="用語検索（loader 版）"
          maw={420}
          onChange={(e) => {
            const value = e.currentTarget.value;
            setInput(value);
            // URL の ?q= を書き換える。あとはルーターが loader を再実行してくれる
            void navigate({ replace: true, search: { q: value } });
          }}
          placeholder='例: "react"'
          rightSection={isLoading ? <Loader size="xs" /> : null}
          value={input}
        />
        <Text c="dimmed" size="xs">
          「{result.query}」の検索結果: {result.items.length}件（API遅延 {result.delayMs}ms）
        </Text>
        <ScrollArea.Autosize mah={220}>
          <Stack gap={4}>
            {result.items.map((item) => (
              <Group gap="xs" key={item.id}>
                <Badge color="gray" size="xs" variant="light">
                  {item.category}
                </Badge>
                <Text size="sm">{item.name}</Text>
              </Group>
            ))}
          </Stack>
        </ScrollArea.Autosize>
      </Stack>

      <Alert
        color="blue"
        icon={<span>🔎</span>}
        title="SSRされていることを確認するには"
        variant="light"
      >
        <Text size="sm">
          アドレスバーに <code>/step6-ssr-loader?q=react</code>{" "}
          を直接入力してページを開き、ブラウザの「ページのソースを表示」を開いてみてください。HTML
          の中にすでに「React Router」などの検索結果が含まれています。つまり初期データの取得は
          サーバーで完了していて、クライアントの useEffect の出番はそもそもありません。
          速くタイプしてもレースコンディションが起きないのは、ナビゲーションの順序管理を
          ルーターが引き受けているからです。
        </Text>
      </Alert>

      <Stack gap="xs">
        <Text fw={600} size="sm">
          Step 4 Bad とのコード全文比較
        </Text>
        <CodeTabsBlock
          tabs={[
            { code: step6Code, fileName: "Step6: loader版 😇" },
            { code: step4BadCode, fileName: "Step4: useEffect版 😈" },
          ]}
        />
        <Text c="dimmed" size="sm">
          useEffect・結果用の useState・ignore フラグ・ローディング分岐が消え、「URL が変わったら
          サーバーで検索してから描画する」という宣言だけが残りました。SSR
          はそれ自体が目的ではなく、useEffect を減らす手段の一つです。
        </Text>
      </Stack>
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出し等を除いたもの。実装と乖離させないこと）
const step6Code = `
// 検索ロジックを server function 化（中身はサーバーでだけ実行される）
const searchOnServer = createServerFn({ method: "GET" })
  .inputValidator((q: string) => q)
  .handler(({ data }) => searchItemsWithDelay(data));

export const Route = createFileRoute("/step6-ssr-loader")({
  // 検索語は state ではなく URL（?q=...）で管理
  validateSearch: (search) => ({ q: typeof search.q === "string" ? search.q : "" }),
  loaderDeps: ({ search }) => ({ q: search.q }),
  // q が変わるたびにサーバーで検索してから描画される
  loader: ({ deps }) => searchOnServer({ data: deps.q }),
  component: SearchPage,
});

function SearchPage() {
  // 😇 useEffect なし・結果用の useState なし・ローディング分岐なし
  const result = Route.useLoaderData();
  const navigate = useNavigate({ from: Route.fullPath });

  return (
    <>
      <TextInput onChange={(e) => navigate({ search: { q: e.currentTarget.value } })} />
      <ItemList items={result.items} />
    </>
  );
}
`;

const step4BadCode = `
function SearchBad() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);   // 😈 結果用の state
  const [loading, setLoading] = useState(true); // 😈 ローディング用の state

  // 😈 描画後にクライアントから fetch。レース対策を自分で書く必要がある
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetch(\`/api/search?q=\${encodeURIComponent(query)}\`)
      .then((res) => res.json())
      .then((data) => {
        if (ignore) return;
        setResult(data);
        setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [query]);

  if (loading) return <Spinner />; // 😈 ローディング分岐

  return (
    <>
      <TextInput value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
      <ItemList items={result.items} />
    </>
  );
}
`;
