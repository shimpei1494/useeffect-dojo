import { Button, Divider, Group, Stack } from "@mantine/core";
import { IconArrowLeft, IconArrowRight, IconHome } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { steps } from "../content/steps";
import type { StepMeta } from "../content/steps";

// 各Stepページ最下部の「前へ / 次へ」ナビゲーション。
// Step 0 → 6 へ順番に読み進める学習フローを支える

export function StepPager({ step }: { step: StepMeta }) {
  const index = steps.findIndex((s) => s.path === step.path);
  const prev = index > 0 ? steps[index - 1] : null;
  const next = index >= 0 && index < steps.length - 1 ? steps[index + 1] : null;

  return (
    <Stack gap="sm">
      <Divider />
      <Group justify="space-between">
        {prev ? (
          <Button
            component={Link}
            leftSection={<IconArrowLeft size={16} />}
            to={prev.path}
            variant="default"
          >
            {prev.stepLabel}: {prev.title}
          </Button>
        ) : (
          <Button component={Link} leftSection={<IconHome size={16} />} to="/" variant="default">
            トップへ
          </Button>
        )}
        {next ? (
          <Button
            color={next.color}
            component={Link}
            rightSection={<IconArrowRight size={16} />}
            to={next.path}
            variant="light"
          >
            {next.stepLabel}: {next.title}
          </Button>
        ) : (
          <Button component={Link} rightSection={<IconHome size={16} />} to="/" variant="light">
            トップに戻ってまとめを見る
          </Button>
        )}
      </Group>
    </Stack>
  );
}
