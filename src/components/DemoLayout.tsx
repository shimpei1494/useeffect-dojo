import {
  Alert,
  Badge,
  Grid,
  Group,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { type ReactNode, useState } from "react";

import { CodeBlock } from "./CodeBlock";
import { EventLogPanel, EventLogProvider, useEventLog } from "./EventLog";
import { NetworkLogPanel, NetworkLogProvider } from "./NetworkLog";

// 各Stepページの骨格。Bad / Good の切り替え・デモ表示・可視化パネル・コード表示をまとめる。

export interface DemoVariant {
  /** 切り替えボタンのラベル（例: "Bad 😈"） */
  label: string;
  /** 内部値（例: "bad"） */
  value: string;
  /** このバリアントの説明 */
  description?: ReactNode;
  /** デモ本体 */
  demo: ReactNode;
  /** 表示するコード（手書き定数。実装と乖離させないこと） */
  code?: string;
  /** コードブロックのタイトル */
  codeTitle?: string;
}

interface DemoLayoutProps {
  /** "Step 1" など */
  stepLabel: string;
  title: string;
  /** このStepで学ぶ判断基準フレーズ */
  phrase: string;
  /** お題の説明 */
  description?: ReactNode;
  variants: DemoVariant[];
  defaultVariant?: string;
  /** Step 4 / 6 など fetch を扱うデモで true にする */
  showNetworkLog?: boolean;
  /** 最下部に置く追加コンテンツ（補足説明など） */
  children?: ReactNode;
}

export function DemoLayout(props: DemoLayoutProps) {
  return (
    <Stack gap="md" maw={1100}>
      <Group gap="sm">
        <Badge size="lg" variant="filled">
          {props.stepLabel}
        </Badge>
        <Title order={2}>{props.title}</Title>
      </Group>
      <Alert color="yellow" icon={<span>💡</span>} title="このStepの判断基準" variant="light">
        <Text fw={600}>{props.phrase}</Text>
      </Alert>
      {props.description ? <div>{props.description}</div> : null}
      <EventLogProvider>
        <NetworkLogProvider>
          <DemoBody {...props} />
        </NetworkLogProvider>
      </EventLogProvider>
      {props.children}
    </Stack>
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
          data={variants.map((v) => ({ label: v.label, value: v.value }))}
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
            {showNetworkLog ? <NetworkLogPanel /> : null}
          </Stack>
        </Grid.Col>
      </Grid>
      {variant.code ? (
        <CodeBlock code={variant.code} title={variant.codeTitle ?? `${variant.label} のコード`} />
      ) : null}
    </Stack>
  );
}
