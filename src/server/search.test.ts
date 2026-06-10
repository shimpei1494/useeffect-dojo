import { describe, expect, it, vi } from "vite-plus/test";

import {
  SEARCH_DELAY_MAX_MS,
  SEARCH_DELAY_MIN_MS,
  searchData,
  searchItems,
  searchItemsWithDelay,
} from "./search";

describe("searchItems", () => {
  it("部分一致でフィルターできる", () => {
    const results = searchItems("react");
    expect(results.length).toBeGreaterThan(0);
    for (const item of results) {
      expect(item.name.toLowerCase()).toContain("react");
    }
  });

  it("大文字小文字を区別しない", () => {
    expect(searchItems("REACT")).toEqual(searchItems("react"));
  });

  it("前後の空白を無視する", () => {
    expect(searchItems("  react  ")).toEqual(searchItems("react"));
  });

  it("空文字なら全件返す", () => {
    expect(searchItems("")).toEqual(searchData);
  });

  it("一致しなければ空配列を返す", () => {
    expect(searchItems("存在しない用語xyz")).toEqual([]);
  });

  it('"r" → "re" → "rea" と絞り込むほど件数が減っていく（レースコンディションのデモ用データの前提）', () => {
    const r = searchItems("r").length;
    const re = searchItems("re").length;
    const rea = searchItems("rea").length;
    expect(r).toBeGreaterThan(re);
    expect(re).toBeGreaterThan(rea);
    expect(rea).toBeGreaterThan(0);
  });
});

describe("searchItemsWithDelay", () => {
  it("定義された範囲内のランダム遅延を挟んで結果を返す", async () => {
    vi.useFakeTimers();
    try {
      const promise = searchItemsWithDelay("react");
      // 最大遅延まで時計を進めれば必ず解決する
      await vi.advanceTimersByTimeAsync(SEARCH_DELAY_MAX_MS);
      const result = await promise;
      expect(result.query).toBe("react");
      expect(result.items).toEqual(searchItems("react"));
      expect(result.delayMs).toBeGreaterThanOrEqual(SEARCH_DELAY_MIN_MS);
      expect(result.delayMs).toBeLessThanOrEqual(SEARCH_DELAY_MAX_MS);
    } finally {
      vi.useRealTimers();
    }
  });
});
