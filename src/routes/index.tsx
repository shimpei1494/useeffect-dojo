import {
  Alert,
  Badge,
  Card,
  Grid,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { IconArrowDown, IconArrowRight, IconBulb, IconCheck } from "@tabler/icons-react";
import { Link, createFileRoute } from "@tanstack/react-router";

import { steps } from "../content/steps";

export const Route = createFileRoute("/")({
  component: Home,
});

// 「useEffectを書きたくなったら」の判断フローチャート。
// Zenn記事のまとめ章にも同じ図を再掲する想定
const flowchart = [
  {
    answer: "レンダー中にただ計算する（state にしない）",
    question: "その値、いま持っている state / props から計算できる？",
    step: "Step 1",
  },
  {
    answer: "イベントハンドラの中に書く",
    question: "きっかけは「ユーザーの操作」？",
    step: "Step 2",
  },
  {
    answer: "key を変えてコンポーネントごと作り直す",
    question: "props が変わったら state をリセットしたいだけ？",
    step: "Step 3",
  },
  {
    answer: "loader（SSR）か TanStack Query に任せる",
    question: "やりたいのはデータフェッチ？",
    step: "Step 4・6",
  },
  {
    answer: "それは正しい useEffect。クリーンアップを書き、カスタムフックに閉じ込める",
    question: "それでも残った？（= 外部システムとの同期）",
    step: "Step 0・5",
  },
];

function Home() {
  return (
    <Stack gap="lg" maw={1100}>
      <Stack gap="xs">
        <Title order={1}>useEffect道場 🥋</Title>
        <Text c="dimmed">
          React の useEffect
          を「正しく理解し、可能な限り使わない・隠蔽する」ための体験型ショーケース。
          言葉で説明する代わりに、レンダー回数の増加・二重fetch・レースコンディションを
          あなた自身の操作で発生させて、目の前で観察します。
        </Text>
      </Stack>

      <Alert
        color="yellow"
        icon={<IconBulb size={20} />}
        title="このアプリの結論を先に"
        variant="light"
      >
        <Text size="sm">
          useEffect は「外部システムとの同期」のための最後の手段です。Step 0
          から順に進むと、「実は要らなかった」典型パターン（Step
          1〜3）→「最難関のデータフェッチ」（Step 4）→「消せない effect の隠蔽」（Step
          5）→「そもそもクライアントで取らない」（Step 6）という流れで、裸の useEffect
          がコンポーネントから消えていきます。
        </Text>
      </Alert>

      <Grid gap="md">
        {steps.map((step) => (
          <Grid.Col key={step.path} span={{ base: 12, sm: 6, lg: 4 }}>
            <Card
              component={Link}
              h="100%"
              padding="md"
              radius="md"
              style={{ color: "inherit", textDecoration: "none" }}
              to={step.path}
              withBorder
            >
              <Stack gap="xs">
                <Group gap="xs">
                  <ThemeIcon color={step.color} radius="md" size={36} variant="light">
                    <step.icon size={22} />
                  </ThemeIcon>
                  <Badge color={step.color} variant="filled">
                    {step.stepLabel}
                  </Badge>
                </Group>
                <Text fw={700}>{step.title}</Text>
                <Text c={`${step.color}.7`} fw={600} size="xs">
                  「{step.phrase}」
                </Text>
                <Text c="dimmed" size="xs">
                  {step.summary}
                </Text>
              </Stack>
            </Card>
          </Grid.Col>
        ))}
      </Grid>

      <Stack gap="xs">
        <Title order={3}>判断フローチャート: useEffect を書きたくなったら</Title>
        <Text c="dimmed" size="sm">
          上から順に自問してください。YES になった行で止まれば、useEffect を書かずに済みます。
        </Text>
        <Stack gap={4}>
          {flowchart.map((row, index) => (
            <Stack gap={4} key={row.step}>
              <Paper p="sm" radius="md" withBorder>
                <Group justify="space-between" wrap="nowrap">
                  <Stack gap={4}>
                    <Text fw={600} size="sm">
                      {index + 1}. {row.question}
                    </Text>
                    <Group gap={6} wrap="nowrap">
                      <ThemeIcon color="teal" radius="xl" size="sm" variant="light">
                        <IconCheck size={12} />
                      </ThemeIcon>
                      <Text c="teal.7" size="sm">
                        YES <IconArrowRight size={12} style={{ verticalAlign: "middle" }} />{" "}
                        {row.answer}
                      </Text>
                    </Group>
                  </Stack>
                  <Badge color="gray" style={{ flexShrink: 0 }} variant="light">
                    {row.step}
                  </Badge>
                </Group>
              </Paper>
              {index < flowchart.length - 1 ? (
                <Group gap={4} justify="center">
                  <Text c="dimmed" size="xs">
                    NO
                  </Text>
                  <IconArrowDown color="var(--mantine-color-dimmed)" size={14} />
                </Group>
              ) : null}
            </Stack>
          ))}
        </Stack>
      </Stack>
    </Stack>
  );
}
