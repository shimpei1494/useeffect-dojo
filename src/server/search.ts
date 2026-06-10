// モック検索のロジック本体。
// CSR編（Step 4 のAPIルート）とSSR編（Step 6 の server function）で同じ関数を共有し、比較を公平にする。

export interface SearchItem {
  id: number;
  name: string;
  category: "ツール" | "フレームワーク" | "ライブラリ" | "言語" | "概念";
}

// プログラミング用語 50件。
// "r" → "re" → "rea" → "react" と打ち進めると徐々に絞り込まれるよう、R系の用語を多めに入れている
export const searchData: SearchItem[] = [
  { category: "言語", id: 1, name: "JavaScript" },
  { category: "言語", id: 2, name: "TypeScript" },
  { category: "言語", id: 3, name: "Python" },
  { category: "言語", id: 4, name: "Ruby" },
  { category: "言語", id: 5, name: "Rust" },
  { category: "言語", id: 6, name: "Go" },
  { category: "言語", id: 7, name: "Java" },
  { category: "言語", id: 8, name: "Kotlin" },
  { category: "言語", id: 9, name: "Swift" },
  { category: "言語", id: 10, name: "Dart" },
  { category: "ライブラリ", id: 11, name: "React" },
  { category: "ライブラリ", id: 12, name: "React DOM" },
  { category: "ライブラリ", id: 13, name: "React Router" },
  { category: "ライブラリ", id: 14, name: "React Hook Form" },
  { category: "ライブラリ", id: 15, name: "Redux" },
  { category: "ライブラリ", id: 16, name: "Recoil" },
  { category: "ライブラリ", id: 17, name: "Relay" },
  { category: "ライブラリ", id: 18, name: "Zustand" },
  { category: "ライブラリ", id: 19, name: "Jotai" },
  { category: "ライブラリ", id: 20, name: "TanStack Query" },
  { category: "ライブラリ", id: 21, name: "TanStack Router" },
  { category: "ライブラリ", id: 22, name: "TanStack Table" },
  { category: "フレームワーク", id: 23, name: "Remix" },
  { category: "フレームワーク", id: 24, name: "Ruby on Rails" },
  { category: "フレームワーク", id: 25, name: "Next.js" },
  { category: "フレームワーク", id: 26, name: "Nuxt" },
  { category: "フレームワーク", id: 27, name: "Vue.js" },
  { category: "フレームワーク", id: 28, name: "Svelte" },
  { category: "フレームワーク", id: 29, name: "SolidJS" },
  { category: "フレームワーク", id: 30, name: "Angular" },
  { category: "フレームワーク", id: 31, name: "Astro" },
  { category: "フレームワーク", id: 32, name: "TanStack Start" },
  { category: "ツール", id: 33, name: "Vite" },
  { category: "ツール", id: 34, name: "Vitest" },
  { category: "ツール", id: 35, name: "Webpack" },
  { category: "ツール", id: 36, name: "Rollup" },
  { category: "ツール", id: 37, name: "Rspack" },
  { category: "ツール", id: 38, name: "Rolldown" },
  { category: "ツール", id: 39, name: "Biome" },
  { category: "ツール", id: 40, name: "ESLint" },
  { category: "ツール", id: 41, name: "Prettier" },
  { category: "ツール", id: 42, name: "Oxlint" },
  { category: "ツール", id: 43, name: "pnpm" },
  { category: "ツール", id: 44, name: "Node.js" },
  { category: "ツール", id: 45, name: "Deno" },
  { category: "概念", id: 46, name: "REST API" },
  { category: "概念", id: 47, name: "GraphQL" },
  { category: "概念", id: 48, name: "WebSocket" },
  { category: "概念", id: 49, name: "SSR (Server-Side Rendering)" },
  { category: "概念", id: 50, name: "Hydration" },
];

/** 部分一致フィルター（大文字小文字は区別しない）。空文字なら全件返す */
export function searchItems(query: string): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (q === "") {
    return searchData;
  }
  return searchData.filter((item) => item.name.toLowerCase().includes(q));
}

// レースコンディションを高確率で再現するための、わざと入れているランダム遅延。
// デモ画面上にも「このAPIはわざと300〜2000ms遅延します」と明記すること
export const SEARCH_DELAY_MIN_MS = 300;
export const SEARCH_DELAY_MAX_MS = 2000;

export interface SearchResponse {
  /** 実際に待った遅延（ms）。NetworkLog の答え合わせ用 */
  delayMs: number;
  items: SearchItem[];
  query: string;
}

/** ランダム遅延つきで検索する。Step 4 のAPIルートと Step 6 の server function の両方から呼ぶ */
export async function searchItemsWithDelay(query: string): Promise<SearchResponse> {
  const delayMs = Math.round(
    SEARCH_DELAY_MIN_MS + Math.random() * (SEARCH_DELAY_MAX_MS - SEARCH_DELAY_MIN_MS),
  );
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return { delayMs, items: searchItems(query), query };
}
