import { Badge, Box, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { useInterval } from "@mantine/hooks";
import {
  IconArrowRight,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconRotate,
} from "@tabler/icons-react";
import { Fragment, useState } from "react";

// 処理の流れをステップ送り / 自動再生で追える図。
// ノードの色はイベントログのバッジと同じ色体系（render=緑 / effect=紫 / cleanup=橙 / event=青）に
// 揃えてあり、図とログを対応づけて読めるようにしている。

export interface FlowNode {
  /** ノードに表示する短いラベル（例: "レンダー"） */
  label: string;
  /** 色分けの種別 */
  kind: "action" | "cleanup" | "commit" | "effect" | "event" | "render" | "state";
  /** このノードがアクティブなときに下部へ表示する説明 */
  note: string;
}

const kindColor: Record<FlowNode["kind"], string> = {
  action: "cyan",
  cleanup: "orange",
  commit: "teal",
  effect: "violet",
  event: "blue",
  render: "green",
  state: "indigo",
};

const kindLabel: Record<FlowNode["kind"], string> = {
  action: "処理",
  cleanup: "クリーンアップ",
  commit: "画面反映",
  effect: "effect",
  event: "きっかけ",
  render: "レンダー",
  state: "state更新",
};

interface FlowDiagramProps {
  nodes: FlowNode[];
  title?: string;
  /** 自動再生の間隔（ms） */
  intervalMs?: number;
}

export function FlowDiagram({ intervalMs = 1400, nodes, title }: FlowDiagramProps) {
  // -1 = 開始前。0〜nodes.length-1 がアクティブなノード
  const [position, setPosition] = useState(-1);
  // 終端まで進めたら自動再生を止める（useInterval はコールバックを常に最新に保つので
  // position をそのまま参照できる）
  const interval = useInterval(() => {
    setPosition((p) => Math.min(p + 1, nodes.length - 1));
    if (position + 1 >= nodes.length - 1) {
      interval.stop();
    }
  }, intervalMs);
  const atEnd = position >= nodes.length - 1;

  const active = position >= 0 ? nodes[position] : null;

  return (
    <Paper p="md" radius="md" withBorder>
      <Stack gap="sm">
        {title ? (
          <Text fw={600} size="sm">
            {title}
          </Text>
        ) : null}
        <Group gap={6}>
          {nodes.map((node, index) => {
            const state = index < position ? "done" : index === position ? "active" : "todo";
            return (
              // 同じ種類のノードが流れに複数回現れる + 並び替えの起きない静的な配列なので index キーで問題ない
              // oxlint-disable-next-line react-doctor/no-array-index-as-key
              <Fragment key={`${index}-${node.label}`}>
                {index > 0 ? (
                  <IconArrowRight
                    color={
                      state === "todo"
                        ? "var(--mantine-color-gray-4)"
                        : "var(--mantine-color-gray-6)"
                    }
                    size={14}
                  />
                ) : null}
                <Box
                  style={{
                    transform: state === "active" ? "scale(1.12)" : "scale(1)",
                    transition: "transform 200ms ease",
                  }}
                >
                  <Badge
                    color={state === "todo" ? "gray" : kindColor[node.kind]}
                    size="lg"
                    variant={state === "active" ? "filled" : state === "done" ? "light" : "outline"}
                  >
                    {node.label}
                  </Badge>
                </Box>
              </Fragment>
            );
          })}
        </Group>
        <Paper bg="var(--mantine-color-default-hover)" mih={56} p="xs" radius="sm">
          {active ? (
            <Group align="flex-start" gap="xs" wrap="nowrap">
              <Badge color={kindColor[active.kind]} mt={2} size="xs" variant="filled">
                {kindLabel[active.kind]}
              </Badge>
              <Text size="sm">{active.note}</Text>
            </Group>
          ) : (
            <Text c="dimmed" size="sm">
              「再生」または「1つ進む」で流れを追ってみてください。
            </Text>
          )}
        </Paper>
        <Group gap="xs">
          <Button
            leftSection={
              interval.active ? <IconPlayerPause size={14} /> : <IconPlayerPlay size={14} />
            }
            onClick={() => {
              if (atEnd && !interval.active) {
                setPosition(-1);
              }
              interval.toggle();
            }}
            size="xs"
            variant="light"
          >
            {interval.active ? "一時停止" : "再生"}
          </Button>
          <Button
            disabled={atEnd}
            leftSection={<IconPlayerTrackNext size={14} />}
            onClick={() => {
              interval.stop();
              setPosition((p) => Math.min(p + 1, nodes.length - 1));
            }}
            size="xs"
            variant="default"
          >
            1つ進む
          </Button>
          <Button
            leftSection={<IconRotate size={14} />}
            onClick={() => {
              interval.stop();
              setPosition(-1);
            }}
            size="xs"
            variant="subtle"
          >
            リセット
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
