import {
  IconBellRinging,
  IconClock,
  IconCloudDownload,
  IconFishHook,
  IconKey,
  IconListSearch,
  IconRocket,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";

import { phrases } from "./phrases";

// サイドバーとトップページのカード一覧で使う Step メタデータ。
// 1ステップ = 1ルート = Zenn記事の1章 に対応する。

export interface StepMeta {
  /** ルートのパス */
  path: string;
  /** "Step 0" のようなラベル */
  stepLabel: string;
  /** ページタイトル */
  title: string;
  /** このStepで学ぶ判断基準フレーズ */
  phrase: string;
  /** トップページのカードに表示する短い説明 */
  summary: string;
  /** Stepを象徴するアイコン（Tabler Icons） */
  icon: Icon;
  /** Stepのテーマカラー（Mantineのカラー名） */
  color: string;
}

export const steps: StepMeta[] = [
  {
    color: "blue",
    icon: IconClock,
    path: "/step0-what-is-effect",
    phrase: phrases.step0,
    stepLabel: "Step 0",
    summary:
      "まずは正しい使い方から。タイマーを例に「外部システムとの同期」とクリーンアップを体験する。",
    title: "useEffectとは何か",
  },
  {
    color: "teal",
    icon: IconListSearch,
    path: "/step1-derived-state",
    phrase: phrases.step1,
    stepLabel: "Step 1",
    summary:
      "検索フィルターを例に、state + useEffect で持っていた値がただの計算で済むことを確認する。",
    title: "派生状態に useEffect は要らない",
  },
  {
    color: "orange",
    icon: IconBellRinging,
    path: "/step2-event-handler",
    phrase: phrases.step2,
    stepLabel: "Step 2",
    summary: "フォーム送信後の通知を例に、state 監視の遠回りとハンドラ直行の差を見る。",
    title: "イベント起因の処理はハンドラへ",
  },
  {
    color: "grape",
    icon: IconKey,
    path: "/step3-reset-with-key",
    phrase: phrases.step3,
    stepLabel: "Step 3",
    summary:
      "ユーザー切り替え時の入力欄リセットを例に、effect リセットのチラつきと key リセットを比較する。",
    title: "state リセットは key で",
  },
  {
    color: "red",
    icon: IconCloudDownload,
    path: "/step4-data-fetching",
    phrase: phrases.step4,
    stepLabel: "Step 4",
    summary:
      "検索APIを例に、レースコンディションを実際に起こす。Bad → 正しく書く → 隠蔽 → ライブラリの4段階。",
    title: "データフェッチの闇",
  },
  {
    color: "cyan",
    icon: IconFishHook,
    path: "/step5-custom-hooks",
    phrase: phrases.step5,
    stepLabel: "Step 5",
    summary:
      "useWindowSize と useDebounce を自作し、消せない effect をフックに閉じ込める戦略を学ぶ。",
    title: "カスタムフックで隠蔽する",
  },
  {
    color: "indigo",
    icon: IconRocket,
    path: "/step6-ssr-loader",
    phrase: phrases.step6,
    stepLabel: "Step 6",
    summary:
      "Step 4 と同じ検索ページを loader + server function で書き直し、useEffect をゼロにする。",
    title: "そもそもクライアントで取らない（SSR / loader 編）",
  },
];

/** パスから Step メタデータを引く（各Stepページとページャーで使用） */
export function getStep(path: string): StepMeta {
  const step = steps.find((s) => s.path === path);
  if (!step) {
    throw new Error(`未定義のStepパスです: ${path}`);
  }
  return step;
}
