import { useEffect, useState } from "react";

// Step 5: タイマー（消せない useEffect）を閉じ込めたデバウンス用カスタムフック。
// value の変化が delayMs の間おさまってから、debounced が更新される。
// このファイルの内容は Step 5 のコード表示にも掲載しているので、変更時はそちらも更新すること。

export function useDebounce<T>(value: T, delayMs = 500): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    // value が変わるたびに前のタイマーをキャンセル（クリーンアップの正しい使い方）
    return () => clearTimeout(id);
  }, [value, delayMs]);

  return debounced;
}
