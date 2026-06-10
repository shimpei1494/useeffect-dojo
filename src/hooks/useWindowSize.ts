import { useEffect, useState } from "react";

// Step 5: resize イベント購読（消せない useEffect）を閉じ込めたカスタムフック。
// このファイルの内容は Step 5 のコード表示にも掲載しているので、変更時はそちらも更新すること。

interface WindowSize {
  height: number;
  width: number;
}

export function useWindowSize(): WindowSize {
  // SSR では window が無いので 0 で初期化し、マウント後に実寸へ同期する
  const [size, setSize] = useState<WindowSize>({ height: 0, width: 0 });

  useEffect(() => {
    const update = () => {
      setSize({ height: window.innerHeight, width: window.innerWidth });
    };
    update(); // マウント直後に現在のサイズを反映
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return size;
}
