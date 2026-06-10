import { Alert, Badge, Group, Text, ThemeIcon, Title } from "@mantine/core";
import { IconBulb } from "@tabler/icons-react";

import type { StepMeta } from "../content/steps";

// 各Stepページの見出し部分（アイコン + Stepバッジ + タイトル + 判断基準フレーズ）。
// DemoLayout と Step 6（独自レイアウト）の両方から使う

export function StepHeader({ step }: { step: StepMeta }) {
  return (
    <>
      <Group gap="sm">
        <ThemeIcon color={step.color} radius="md" size={40} variant="light">
          <step.icon size={24} />
        </ThemeIcon>
        <Badge color={step.color} size="lg" variant="filled">
          {step.stepLabel}
        </Badge>
        <Title order={2}>{step.title}</Title>
      </Group>
      <Alert
        color="yellow"
        icon={<IconBulb size={20} />}
        title="このStepの判断基準"
        variant="light"
      >
        <Text fw={600}>{step.phrase}</Text>
      </Alert>
    </>
  );
}
