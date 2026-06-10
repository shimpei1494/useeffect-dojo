import { createFileRoute } from "@tanstack/react-router";

import { searchItemsWithDelay } from "../../server/search";

// Step 4（CSR編）用のモック検索API。
// GET /api/search?q=react のように使う。300〜2000msのランダム遅延が入る（レースコンディション再現用）

export const Route = createFileRoute("/api/search")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const q = new URL(request.url).searchParams.get("q") ?? "";
        // 「error」と検索すると必ず500を返す（Step 4 Fix3 の自動リトライ体験用）
        if (q.trim().toLowerCase() === "error") {
          return Response.json({ message: "わざと失敗しました" }, { status: 500 });
        }
        const result = await searchItemsWithDelay(q);
        return Response.json(result);
      },
    },
  },
});
