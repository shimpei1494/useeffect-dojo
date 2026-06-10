import { Alert, Badge, Group, Loader, ScrollArea, Stack, Text, TextInput } from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";

import { DemoLayout } from "../components/DemoLayout";
import { useEventLog } from "../components/EventLog";
import { useNetworkLog } from "../components/NetworkLog";
import { phrases } from "../content/phrases";
import { useFetch } from "../hooks/useFetch";
import { SEARCH_DELAY_MAX_MS, SEARCH_DELAY_MIN_MS, type SearchResponse } from "../server/search";

export const Route = createFileRoute("/step4-data-fetching")({
  component: Step4Page,
});

function searchUrl(query: string): string {
  return `/api/search?q=${encodeURIComponent(query)}`;
}

// /api/search への fetch を横取りしてネットワークログに記録する計測コンポーネント。
// デモ本体のコードを「教材として素直な形」に保つため、計測はこの層に隔離している。
// 子の effect より先にパッチを当てる必要があるので layout effect を使う。
function FetchLogged({ children }: { children: ReactNode }) {
  const { log } = useEventLog();
  const net = useNetworkLog();

  useIsomorphicEffect(() => {
    const originalFetch = window.fetch;
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.includes("/api/search")) {
        return originalFetch(input, init);
      }
      const q = new URL(url, window.location.origin).searchParams.get("q") ?? "";
      const reqId = net.start(`q="${q}"`);
      log("fetch", `リクエスト #${reqId} 送信: q="${q}"`);
      const startedAt = performance.now();
      try {
        const res = await originalFetch(input, init);
        const duration = performance.now() - startedAt;
        net.finish(reqId, res.ok ? "success" : "error", duration);
        log("fetch", `リクエスト #${reqId} 応答: HTTP ${res.status}（${Math.round(duration)}ms）`);
        return res;
      } catch (err) {
        net.finish(reqId, "error", performance.now() - startedAt);
        log("fetch", `リクエスト #${reqId} 失敗`);
        throw err;
      }
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, [log, net]);

  return children;
}

// --- Bad: 素朴な useEffect fetch（レースコンディションあり） ---

function SearchBad() {
  const { log } = useEventLog();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    log("effect", `effect 実行: q="${query}" を fetch（古い応答を捨てる仕組みなし）`);
    setLoading(true);
    fetch(searchUrl(query))
      .then((res) => res.json() as unknown as Promise<SearchResponse>)
      .then((data) => {
        // 😈 「これは最新のリクエストの応答か？」を確認せずに setState している
        setResult(data);
        setLoading(false);
      })
      .catch(() => {
        // 😈 エラー処理もない（ローディングが止まらなくなる）
      });
  }, [query, log]);

  return (
    <SearchView
      error={null}
      loading={loading}
      onQueryChange={setQuery}
      query={query}
      result={result}
    />
  );
}

// --- Fix1: ignore フラグ + クリーンアップで「正しく書く」 ---

function SearchFix1() {
  const { log } = useEventLog();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    log("effect", `effect 実行: q="${query}" を fetch（ignore フラグ付き）`);
    setLoading(true);
    fetch(searchUrl(query))
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as unknown as Promise<SearchResponse>;
      })
      .then((data) => {
        if (ignore) {
          log("info", `q="${data.query}" の応答は古くなっていたので無視`);
          return;
        }
        setResult(data);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!ignore) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
      log("cleanup", `クリーンアップ: q="${query}" の effect を失効させた（ignore = true）`);
    };
  }, [query, log]);

  return (
    <SearchView
      error={error}
      loading={loading}
      onQueryChange={setQuery}
      query={query}
      result={result}
    />
  );
}

// --- Fix2: Fix1 のロジックを useFetch カスタムフックに隠蔽 ---

function SearchFix2() {
  const [query, setQuery] = useState("");
  // 😇 レース対策・ローディング・エラー処理はぜんぶ useFetch の中（src/hooks/useFetch.ts）
  const { data, error, loading } = useFetch<SearchResponse>(searchUrl(query));

  return (
    <SearchView
      error={error}
      loading={loading}
      onQueryChange={setQuery}
      query={query}
      result={data}
    />
  );
}

// --- Fix3: TanStack Query（useQuery）に任せる ---

function SearchFix3() {
  const [query, setQuery] = useState("");
  const { data, error, isFetching } = useQuery({
    queryFn: async (): Promise<SearchResponse> => {
      const res = await fetch(searchUrl(query));
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json() as unknown as Promise<SearchResponse>;
    },
    queryKey: ["search", query],
    retry: 2, // 失敗したら自動で2回までリトライ（「error」で検索して確認）
    staleTime: 60_000, // 60秒間はキャッシュを最新とみなし、同じ検索語なら通信しない
  });

  return (
    <SearchView
      error={error instanceof Error ? error : null}
      loading={isFetching}
      onQueryChange={setQuery}
      query={query}
      result={data ?? null}
    />
  );
}

// 検索ボックス + 結果リストの表示部分（全バリアント共通）
function SearchView(props: {
  error: Error | null;
  loading: boolean;
  onQueryChange: (value: string) => void;
  query: string;
  result: SearchResponse | null;
}) {
  const items = props.result?.items ?? [];
  const resultQuery = props.result?.query;
  // 「入力と表示中の結果がズレている」= レースコンディションの被害が出ている状態
  const mismatch =
    !props.loading && resultQuery !== undefined && resultQuery.trim() !== props.query.trim();

  return (
    <Stack gap="sm">
      <TextInput
        label="用語検索"
        onChange={(e) => props.onQueryChange(e.currentTarget.value)}
        placeholder='素早く "react" と打ってみてください'
        rightSection={props.loading ? <Loader size="xs" /> : null}
        value={props.query}
      />
      {mismatch ? (
        <Alert
          color="red"
          icon={<span>💥</span>}
          title="入力と結果がズレています！"
          variant="filled"
        >
          <Text size="sm">
            入力は「{props.query}」なのに、表示されているのは「{resultQuery}
            」の検索結果です。古いリクエストの応答が後から届いて上書きしました。
          </Text>
        </Alert>
      ) : null}
      {props.error ? (
        <Alert color="red" variant="light">
          検索に失敗しました: {props.error.message}
        </Alert>
      ) : null}
      {props.result ? (
        <>
          <Text c="dimmed" size="xs">
            「{resultQuery}」の検索結果: {items.length}件（API遅延 {props.result.delayMs}ms）
          </Text>
          <ScrollArea.Autosize mah={220}>
            <Stack gap={4}>
              {items.map((item) => (
                <Group gap="xs" key={item.id}>
                  <Badge color="gray" size="xs" variant="light">
                    {item.category}
                  </Badge>
                  <Text size="sm">{item.name}</Text>
                </Group>
              ))}
            </Stack>
          </ScrollArea.Autosize>
        </>
      ) : null}
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const badCode = `
function SearchBad() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(\`/api/search?q=\${encodeURIComponent(query)}\`)
      .then((res) => res.json())
      .then((data) => {
        // 😈 「これは最新のリクエストの応答か？」を確認していない。
        //    応答が前後すると、古い結果が新しい結果を上書きする（レースコンディション）
        setResult(data);
        setLoading(false);
      });
      // 😈 エラー処理もクリーンアップもない
  }, [query]);

  return <SearchView query={query} onQueryChange={setQuery} result={result} loading={loading} />;
}
`;

const fix1Code = `
function SearchFix1() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false; // この effect が「古く」なったら true になるフラグ
    setLoading(true);
    fetch(\`/api/search?q=\${encodeURIComponent(query)}\`)
      .then((res) => {
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        return res.json();
      })
      .then((data) => {
        if (ignore) return; // 😇 古い応答は捨てる。これでレースコンディション解決
        setResult(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!ignore) {
          setError(err);
          setLoading(false);
        }
      });
    return () => {
      ignore = true; // query が変わる（= 次の effect が走る）直前に古い effect を失効させる
    };
  }, [query]);

  // ...表示は同じ
}

// ── 参考: AbortController 版（応答を「無視」ではなく通信ごと「中断」する）──
useEffect(() => {
  const controller = new AbortController();
  fetch(url, { signal: controller.signal })
    .then((res) => res.json())
    .then(setResult)
    .catch((err) => {
      if (err.name !== "AbortError") setError(err);
    });
  return () => controller.abort();
}, [url]);
`;

const fix2Code = `
// ───────── 使う側のコンポーネント。たった3行になった ─────────
function SearchFix2() {
  const [query, setQuery] = useState("");
  const { data, error, loading } = useFetch(\`/api/search?q=\${encodeURIComponent(query)}\`);

  return <SearchView query={query} onQueryChange={setQuery} result={data} loading={loading} error={error} />;
}

// ───────── src/hooks/useFetch.ts（中身は Fix1 のロジックそのまま）─────────
export function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        return res.json() as Promise<T>;
      })
      .then((json) => {
        if (!ignore) {
          setData(json);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [url]);

  return { data, error, loading };
}
`;

const fix3Code = `
function SearchFix3() {
  const [query, setQuery] = useState("");
  const { data, error, isFetching } = useQuery({
    queryKey: ["search", query], // クエリごとにキャッシュされる
    queryFn: async () => {
      const res = await fetch(\`/api/search?q=\${encodeURIComponent(query)}\`);
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
      return res.json();
    },
    retry: 2,           // 失敗したら自動リトライ
    staleTime: 60_000,  // 60秒間は同じ検索語で通信しない（キャッシュ）
  });

  return <SearchView query={query} onQueryChange={setQuery} result={data} loading={isFetching} error={error} />;
}
// レース対策・キャッシュ・重複排除・リトライ・ローディング管理をすべてライブラリが解決。
// 自分で useEffect を書く場所はもう無い
`;

function Step4Page() {
  return (
    <DemoLayout
      description={
        <Stack gap="xs">
          <Text size="sm">
            検索ボックスに入力するたびにモックAPIを叩いて結果を表示します。
            <Text component="span" fw={600}>
              「react」と素早くタイプ
            </Text>
            して、入力し終わったあとの結果がどうなるか観察してください。ネットワークログの「逆転!」
            バッジが、先に出したリクエストが後から返ってきた瞬間です。
          </Text>
          <Alert color="orange" icon={<span>🐢</span>} variant="light">
            この検索APIは、レースコンディションを再現しやすくするため
            <Text component="span" fw={600}>
              わざと {SEARCH_DELAY_MIN_MS}〜{SEARCH_DELAY_MAX_MS}ms のランダム遅延
            </Text>
            を入れています。また「error」と検索すると必ず失敗します（リトライ体験用）。
          </Alert>
        </Stack>
      }
      phrase={phrases.step4}
      showNetworkLog
      stepLabel="Step 4"
      title="データフェッチの闇"
      variants={[
        {
          code: badCode,
          demo: (
            <FetchLogged>
              <SearchBad />
            </FetchLogged>
          ),
          description:
            "素朴な useEffect fetch。「react」と素早く打つと、打ち終わったのに古いクエリの結果が表示されることがあります（赤いアラートが出たら再現成功）。マウント直後に同じリクエストが2連発するのは StrictMode の二重実行です。",
          label: "Bad 😈",
          value: "bad",
        },
        {
          code: fix1Code,
          codeTitle: "Fix1 のコード（+ AbortController 版の併記)",
          demo: (
            <FetchLogged>
              <SearchFix1 />
            </FetchLogged>
          ),
          description:
            "ignore フラグ + クリーンアップで「正しく書いた」版。ネットワーク上の逆転は今も起きています（ログ参照）が、古い応答を捨てるのでUIは壊れません。ただ、この定型文を fetch のたびに書くのは現実的ではありません。",
          label: "Fix1 正しく書く",
          value: "fix1",
        },
        {
          code: fix2Code,
          codeTitle: "Fix2 のコード（使う側 + useFetch の中身）",
          demo: (
            <FetchLogged>
              <SearchFix2 />
            </FetchLogged>
          ),
          description:
            "Fix1 のロジックを useFetch カスタムフックに封じ込めた版。挙動は Fix1 と同じまま、コンポーネント側は実質3行に。「正しさ」をフックの中に閉じ込めて再利用するのがポイントです。",
          label: "Fix2 隠蔽する",
          value: "fix2",
        },
        {
          code: fix3Code,
          demo: (
            <FetchLogged>
              <SearchFix3 />
            </FetchLogged>
          ),
          description:
            "TanStack Query 版。「react」と打ってからバックスペースで「rea」に戻ってみてください。ネットワークログに新しいリクエストが増えません（キャッシュから即表示）。「error」で検索すると自動リトライが走る様子も見えます。",
          label: "Fix3 ライブラリ",
          value: "fix3",
        },
      ]}
    />
  );
}
