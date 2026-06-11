import { Badge, Group, Text, Tooltip } from "@mantine/core";
import { IconInfoCircle } from "@tabler/icons-react";
import { useRef } from "react";

// レンダー回数の可視化。
// カウント自体に useEffect を使うと本末転倒なので、ref のインクリメントだけで実装する。

/**
 * 呼び出したコンポーネントのレンダー回数を返すフック。
 *
 * 注意: レンダー中の ref 書き換えは本来 React のルール違反だが、
 * 「レンダー回数そのもの」を計測するための計測器なので例外的に使っている。
 * （このルール違反により React Compiler はこのコンポーネントの最適化をスキップする =
 * 自動メモ化がデモの邪魔をしない、という副次効果もある）
 */
export function useRenderCount(): number {
  const countRef = useRef(0);
  countRef.current += 1;
  return countRef.current;
}

// 開発モードと本番ビルドで StrictMode の挙動が違うため、説明文を切り替える
// （import.meta.env.DEV はビルド時に確定する）
const tooltipText = import.meta.env.DEV
  ? "開発モードでは StrictMode がレンダーを2回ずつ実行するため、実際の操作回数の2倍になります。絶対値ではなく Bad / Good の差（比率）に注目してください。"
  : "1回の操作でレンダーが何回増えるかに注目してください（Bad は1操作で2回、Good は1回）。";

/** レンダー回数をバッジ表示する。count には useRenderCount() の戻り値を渡す */
export function RenderCounter({
  count,
  label = "レンダー回数",
}: {
  count: number;
  label?: string;
}) {
  return (
    <Tooltip label={tooltipText} multiline w={300}>
      <Group gap={6} style={{ cursor: "help" }} wrap="nowrap">
        <Text c="dimmed" size="xs">
          {label}
        </Text>
        <Badge color={count > 0 ? "indigo" : "gray"} size="lg" variant="filled">
          {count}
        </Badge>
        <Text c="dimmed" lh={0}>
          <IconInfoCircle size={14} />
        </Text>
      </Group>
    </Tooltip>
  );
}
