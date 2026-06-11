import { Center, Grid, Paper, SegmentedControl, Stack, Text } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";

import type { StepMeta } from "../content/steps";
import { CodeBlock } from "./CodeBlock";
import { EventLogPanel, EventLogProvider, useEventLog } from "./EventLog";
import { FlowDiagram, type FlowNode } from "./FlowDiagram";
import { NetworkLogPanel, NetworkLogProvider } from "./NetworkLog";
import { StepHeader } from "./StepHeader";
import { StepPager } from "./StepPager";

// 各Stepページの骨格。Bad / Good の切り替え・デモ表示・可視化パネル・コード表示をまとめる。

interface DemoVariant {
  /** 切り替えボタンのラベル（例: "Bad"） */
  label: string;
  /** 内部値（例: "bad"） */
  value: string;
  /** 切り替えボタンに添えるアイコン */
  icon?: Icon;
  /** アイコンの色（Mantineのカラー名） */
  iconColor?: string;
  /** このバリアントの説明 */
  description?: ReactNode;
  /** デモ本体 */
  demo: ReactNode;
  /** 表示するコード（手書き定数。実装と乖離させないこと） */
  code?: string;
  /** このバリアントでのネットワークログ表示（ページ設定より優先） */
  showNetworkLog?: boolean;
  /** 処理の流れを可視化するフロー図のノード列 */
  flow?: FlowNode[];
  /** コードブロックのタイトル */
  codeTitle?: string;
}

interface DemoLayoutProps {
  /** このページの Step メタデータ（content/steps.ts の getStep で取得） */
  step: StepMeta;
  /** お題の説明 */
  description?: ReactNode;
  variants: DemoVariant[];
  defaultVariant?: string;
  /** Step 4 / 5 など fetch を扱うデモで true にする */
  showNetworkLog?: boolean;
  /** コード表示の下に置く追加コンテンツ（補足説明など） */
  children?: ReactNode;
}

export function DemoLayout(props: DemoLayoutProps) {
  return (
    <Stack gap="md" maw={1100}>
      <StepHeader step={props.step} />
      {props.description ? <div>{props.description}</div> : null}
      <EventLogProvider>
        <NetworkLogProvider>
          <DemoBody {...props} />
        </NetworkLogProvider>
      </EventLogProvider>
      {props.children}
      <StepPager step={props.step} />
    </Stack>
  );
}

function VariantLabel({ variant }: { variant: DemoVariant }) {
  if (!variant.icon) {
    return variant.label;
  }
  return (
    <Center style={{ gap: 6 }}>
      <variant.icon
        color={variant.iconColor ? `var(--mantine-color-${variant.iconColor}-6)` : undefined}
        size={16}
      />
      <span>{variant.label}</span>
    </Center>
  );
}

function DemoBody({ defaultVariant, showNetworkLog = false, variants }: DemoLayoutProps) {
  const [selected, setSelected] = useState(defaultVariant ?? variants[0]?.value ?? "");
  const { log } = useEventLog();
  const variant = variants.find((v) => v.value === selected) ?? variants[0];

  if (!variant) {
    return null;
  }

  const handleSwitch = (value: string) => {
    setSelected(value);
    const next = variants.find((v) => v.value === value);
    // 切り替え時は key を変えてデモを作り直す（state リセット）。これ自体が Step 3 の教材の伏線。
    log("info", `「${next?.label ?? value}」に切り替え（key を変えてデモをリセット）`);
  };

  return (
    <Stack gap="md">
      {variants.length > 1 ? (
        <SegmentedControl
          data={variants.map((v) => ({ label: <VariantLabel variant={v} />, value: v.value }))}
          onChange={handleSwitch}
          value={selected}
        />
      ) : null}
      {variant.description ? (
        <Text c="dimmed" size="sm">
          {variant.description}
        </Text>
      ) : null}
      <Grid gap="md">
        <Grid.Col span={{ base: 12, md: 7 }}>
          {/* key でバリアントごとにデモを丸ごと作り直す */}
          <Paper h="100%" key={variant.value} p="md" radius="md" withBorder>
            {variant.demo}
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 5 }}>
          <Stack gap="sm">
            <EventLogPanel />
            {(variant.showNetworkLog ?? showNetworkLog) ? <NetworkLogPanel /> : null}
          </Stack>
        </Grid.Col>
      </Grid>
      {variant.flow ? (
        <FlowDiagram
          key={`${variant.value}-flow`}
          nodes={variant.flow}
          title={`${variant.label} の処理の流れ`}
        />
      ) : null}
      {variant.code ? (
        <CodeBlock code={variant.code} title={variant.codeTitle ?? `${variant.label} のコード`} />
      ) : null}
    </Stack>
  );
}
