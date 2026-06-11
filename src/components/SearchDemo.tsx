import { Alert, Badge, Group, Loader, ScrollArea, Stack, Text, TextInput } from "@mantine/core";
import { useIsomorphicEffect } from "@mantine/hooks";
import { IconAlertTriangle } from "@tabler/icons-react";
import { type ReactNode } from "react";

import type { SearchResponse } from "../server/search";
import { useEventLog } from "./EventLog";
import { useNetworkLog } from "./NetworkLog";

// Step 4 / Step 5 の検索デモで共有する部品。

export function searchUrl(query: string): string {
  return `/api/search?q=${encodeURIComponent(query)}`;
}

// /api/search への fetch を横取りしてネットワークログに記録する計測コンポーネント。
// デモ本体のコードを「教材として素直な形」に保つため、計測はこの層に隔離している。
// 子の effect より先にパッチを当てる必要があるので layout effect を使う。
export function FetchLogged({ children }: { children: ReactNode }) {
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

// 検索ボックス + 結果リストの表示部分（Step 4 の全バリアント共通）
export function SearchView(props: {
  error: Error | null;
  inputLabel?: ReactNode;
  loading: boolean;
  onQueryChange: (value: string) => void;
  placeholder?: string;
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
        label={props.inputLabel ?? "用語検索"}
        onChange={(e) => props.onQueryChange(e.currentTarget.value)}
        placeholder={props.placeholder ?? '素早く "react" と打ってみてください'}
        rightSection={props.loading ? <Loader size="xs" /> : null}
        value={props.query}
      />
      {mismatch ? (
        <Alert
          color="red"
          icon={<IconAlertTriangle size={20} />}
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
