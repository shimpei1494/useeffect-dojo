import { useEffect, useState } from "react";

// Step 4 Fix2: 「正しく書いた useEffect fetch」をカスタムフックに閉じ込めたもの。
// レースコンディション対策（ignore フラグ）・ローディング・エラー処理をすべてこの中に隠蔽する。
// このファイルの内容は Step 4 のコード表示にも掲載しているので、変更時はそちらも更新すること。

interface UseFetchResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
}

export function useFetch<T>(url: string): UseFetchResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ignore フラグ: この effect が「古く」なったら応答を捨てる（Fix1 と同じロジック）
    let ignore = false;
    setLoading(true);

    fetch(url)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return res.json() as Promise<T>;
      })
      .then((json) => {
        if (!ignore) {
          setData(json);
          setError(null);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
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
