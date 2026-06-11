import { Alert, Badge, Group, Paper, Stack, Text } from "@mantine/core";
import { IconBolt, IconCode, IconFishHook, IconTarget } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { CodeBlock } from "../components/CodeBlock";
import { DemoLayout } from "../components/DemoLayout";
import { useEventLog } from "../components/EventLog";
import { FetchLogged, SearchView, searchUrl } from "../components/SearchDemo";
import { getStep } from "../content/steps";
import { useDebounce } from "../hooks/useDebounce";
import { useFetch } from "../hooks/useFetch";
import { useWindowSize } from "../hooks/useWindowSize";
import type { SearchResponse } from "../server/search";

export const Route = createFileRoute("/step5-custom-hooks")({
  component: Step5Page,
});

// --- Bad: コンポーネント内に resize リスナーの useEffect をベタ書き ---

function WindowSizeBad() {
  const { log } = useEventLog();
  const [size, setSize] = useState({ height: 0, width: 0 });

  // 😐 動きはする。が、この「儀式」がコンポーネントの本題（表示）を覆い隠してしまう。
  //    ウィンドウサイズを使うコンポーネントが増えるたびに、これを毎回書くことになる
  useEffect(() => {
    const update = () => {
      setSize({ height: window.innerHeight, width: window.innerWidth });
    };
    update();
    log("effect", "resize リスナーを登録");
    window.addEventListener("resize", update);
    return () => {
      log("cleanup", "resize リスナーを解除");
      window.removeEventListener("resize", update);
    };
  }, [log]);

  return <SizeView height={size.height} width={size.width} />;
}

// --- Good: useWindowSize() の1行に ---

function WindowSizeGood() {
  // 😇 effect は src/hooks/useWindowSize.ts の中に消えた。コンポーネントは本題だけ
  const size = useWindowSize();

  return <SizeView height={size.height} width={size.width} />;
}

function SizeView({ height, width }: { height: number; width: number }) {
  return (
    <Stack gap="xs">
      <Text size="sm">ブラウザのウィンドウ幅を変えてみてください。</Text>
      <Paper bg="var(--mantine-color-dark-7)" p="md" radius="md">
        <Text c="cyan" ff="monospace" fz={32} ta="center">
          {width} × {height}
        </Text>
        <Text c="gray.5" size="xs" ta="center">
          window.innerWidth × window.innerHeight
        </Text>
      </Paper>
    </Stack>
  );
}

// --- 応用: useDebounce + useFetch で検索のリクエスト数を激減させる ---

function DebouncedSearch() {
  const [query, setQuery] = useState("");
  // 入力が500msおさまるまで待ってから検索する。タイマー管理のeffectはフックの中
  const debouncedQuery = useDebounce(query, 500);
  const { data, error, loading } = useFetch<SearchResponse>(searchUrl(debouncedQuery));

  return (
    <Stack gap="sm">
      <SearchView
        error={error}
        inputLabel={
          <Group gap="xs">
            <span>用語検索（デバウンス付き）</span>
            <Badge size="xs" variant="light">
              確定済み: "{debouncedQuery}"
            </Badge>
          </Group>
        }
        loading={loading}
        onQueryChange={setQuery}
        placeholder='"react" と打って、手を止めてみてください'
        query={query}
        result={data}
      />
      <Text c="dimmed" size="xs">
        Step 4 では1文字ごとにリクエストが飛んでいました。ネットワークログを見ると、
        手を止めたときの1回しか飛んでいないことがわかります。
      </Text>
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const badCode = `
function WindowSizeBad() {
  const [size, setSize] = useState({ height: 0, width: 0 });

  // 😐 バグではない。が、この「儀式」を window サイズが必要なコンポーネントごとに
  //    毎回書くことになり、本題（表示）が埋もれてしまう
  useEffect(() => {
    const update = () => {
      setSize({ height: window.innerHeight, width: window.innerWidth });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return <SizeView width={size.width} height={size.height} />;
}
`;

const goodCode = `
// ───────── 使う側。本題しか残らない ─────────
function WindowSizeGood() {
  const size = useWindowSize();
  return <SizeView width={size.width} height={size.height} />;
}

// ───────── src/hooks/useWindowSize.ts（effect はここに閉じ込めた）─────────
export function useWindowSize() {
  const [size, setSize] = useState({ height: 0, width: 0 });

  useEffect(() => {
    const update = () => {
      setSize({ height: window.innerHeight, width: window.innerWidth });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return size;
}
`;

const debounceCode = `
// ───────── 使う側: Step 4 の検索にデバウンスを足す ─────────
function DebouncedSearch() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query, 500); // 入力が500msおさまるのを待つ
  const { data, error, loading } = useFetch(\`/api/search?q=\${encodeURIComponent(debouncedQuery)}\`);
  // ...表示は同じ
}

// ───────── src/hooks/useDebounce.ts（タイマーのeffectを閉じ込めた）─────────
export function useDebounce<T>(value: T, delayMs = 500): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id); // 値が変わったら前のタイマーをキャンセル
  }, [value, delayMs]);

  return debounced;
}
`;

const syncExternalStoreCode = `
// 発展: 「外部ストアの購読」には専用フック useSyncExternalStore がある。
// effect + state の組み合わせより宣言的で、Concurrent Rendering でも値がブレない
function subscribe(callback: () => void) {
  window.addEventListener("resize", callback);
  return () => window.removeEventListener("resize", callback);
}

export function useWindowWidth() {
  return useSyncExternalStore(
    subscribe,
    () => window.innerWidth, // クライアントでの値の読み方
    () => 0,                 // SSR 時の値
  );
}
`;

const mantineHooksCode = `
// 実務ではまず実績あるライブラリのフックを探す。たとえば Mantine Hooks なら:
import { useDebouncedValue, useViewportSize } from "@mantine/hooks";

const { width, height } = useViewportSize();          // useWindowSize 相当
const [debounced] = useDebouncedValue(query, 500);    // useDebounce 相当
// 自分で effect を書く機会は、さらに減る
`;

function Step5Page() {
  return (
    <DemoLayout
      description={
        <Text size="sm">
          Step 0 で見たとおり、「外部システムとの同期」（イベント購読・タイマーなど）の useEffect
          は消せません。消せないなら、
          <Text component="span" fw={600}>
            名前のついたカスタムフックに閉じ込めて
          </Text>
          、コンポーネントから見えなくします。デモはお馴染みの resize 購読と、Step 4
          の検索へのデバウンス適用です。
        </Text>
      }
      step={getStep("/step5-custom-hooks")}
      variants={[
        {
          code: badCode,
          demo: <WindowSizeBad />,
          description:
            "コンポーネント内に resize リスナーの useEffect をベタ書きした版。バグではありませんが、ウィンドウサイズを使うコンポーネント全部にこの定型文が増殖していきます。",
          icon: IconCode,
          iconColor: "orange",
          label: "Bad: ベタ書き",
          value: "bad",
        },
        {
          code: goodCode,
          demo: <WindowSizeGood />,
          description:
            "useWindowSize() の呼び出し1行に隠蔽した版。挙動は同じまま、コンポーネントには「何を表示するか」だけが残ります。「何と同期しているか」がフック名で読めるのもポイント。",
          icon: IconFishHook,
          iconColor: "teal",
          label: "Good: フック化",
          value: "good",
        },
        {
          code: debounceCode,
          demo: (
            <FetchLogged>
              <DebouncedSearch />
            </FetchLogged>
          ),
          description:
            "Step 4 の検索ボックスに自作 useDebounce を組み合わせた版。「react」と打って手を止めると、リクエストは最後の1回だけ。ネットワークログを Step 4 と見比べてください。",
          icon: IconBolt,
          iconColor: "yellow",
          label: "応用: デバウンス検索",
          showNetworkLog: true,
          value: "debounce",
        },
      ]}
    >
      <Stack gap="md">
        <Stack gap="xs">
          <Text fw={600} size="sm">
            発展: 外部ストア購読の「本来の解」useSyncExternalStore
          </Text>
          <CodeBlock code={syncExternalStoreCode} title="useSyncExternalStore 版 useWindowWidth" />
        </Stack>
        <Stack gap="xs">
          <Text fw={600} size="sm">
            実務では: まずライブラリのフックを探す
          </Text>
          <CodeBlock code={mantineHooksCode} title="Mantine Hooks の例" />
          <Alert color="teal" icon={<IconTarget size={20} />} variant="light">
            <Text size="sm">
              ここまでの戦略まとめ: ①そもそも useEffect が不要なら書かない（Step 1〜3）
              ②消せないなら自作フックに閉じ込める（このStep）
              ③実績あるライブラリのフックがあるならそれを使う。コンポーネント本体に裸の useEffect
              が残ることは、ほとんど無くなります。
            </Text>
          </Alert>
        </Stack>
      </Stack>
    </DemoLayout>
  );
}
