import { Alert, Button, Paper, Stack, Switch, Text } from "@mantine/core";
import { IconBug, IconCircleCheck, IconFlask, IconRefresh } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { DemoLayout } from "../components/DemoLayout";
import { type LogFn, useEventLog } from "../components/EventLog";
import { getStep } from "../content/steps";

export const Route = createFileRoute("/step0-what-is-effect")({
  component: Step0Page,
});

// interval をログ上で識別するためのモジュールレベル連番
let intervalSeq = 0;

// --- Good: クリーンアップを正しく書いた時計 ---

function GoodClock({ log }: { log: LogFn }) {
  const [seconds, setSeconds] = useState(0);

  // タイマー（React の外の世界）との同期 = useEffect の正しい用途
  useEffect(() => {
    intervalSeq += 1;
    const seq = intervalSeq;
    log("effect", `effect 実行: interval #${seq} を開始`);
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      log("cleanup", `クリーンアップ: interval #${seq} を停止`);
      clearInterval(id);
    };
  }, [log]);

  return <ClockFace seconds={seconds} />;
}

// --- Bad: クリーンアップを書き忘れた時計 ---

function BadClock({ log }: { log: LogFn }) {
  const [seconds, setSeconds] = useState(0);

  // oxlint-disable-next-line react-doctor/effect-needs-cleanup -- 「クリーンアップ忘れ」を体験させるための意図的なバグ
  useEffect(() => {
    intervalSeq += 1;
    const seq = intervalSeq;
    log("effect", `effect 実行: interval #${seq} を開始（クリーンアップなし！）`);
    // 😈 clearInterval を返していないので、この interval は誰にも止められない
    setInterval(() => {
      setSeconds((s) => s + 1);
      log("info", `interval #${seq} が tick（止める手段がない）`);
    }, 1000);
  }, [log]);

  return <ClockFace seconds={seconds} />;
}

function ClockFace({ seconds }: { seconds: number }) {
  return (
    <Paper bg="var(--mantine-color-dark-7)" p="md" radius="md">
      <Text c="lime" ff="monospace" fz={42} ta="center">
        {seconds} 秒
      </Text>
      <Text c="gray.5" size="xs" ta="center">
        マウントしてからの経過秒数（1秒ごとに +1 されるはず…）
      </Text>
    </Paper>
  );
}

// 表示/非表示トグル（マウント/アンマウントの操作部）。Bad / Good で共通
function ClockDemo({ kind }: { kind: "bad" | "good" }) {
  const { log } = useEventLog();
  const [visible, setVisible] = useState(true);

  return (
    <Stack gap="sm">
      <Switch
        checked={visible}
        label="時計を表示する（OFFでアンマウント）"
        onChange={(e) => {
          const next = e.currentTarget.checked;
          setVisible(next);
          log("event", next ? "時計をマウント" : "時計をアンマウント");
        }}
      />
      {visible ? (
        kind === "good" ? (
          <GoodClock log={log} />
        ) : (
          <BadClock log={log} />
        )
      ) : (
        <Text c="dimmed" py="lg" ta="center">
          時計はアンマウントされています
        </Text>
      )}
      {kind === "bad" ? (
        <Alert color="red" variant="light">
          <Stack gap="xs">
            <Text size="sm">
              時計が
              <Text component="span" fw={700}>
                2倍速
              </Text>
              で進んでいませんか？ StrictMode が effect を2回実行したのに、クリーンアップがないので
              interval が2本とも生き残っています。表示OFF→ONを繰り返すとさらに増えます。 リークした
              interval はリロードするまで止まりません。
            </Text>
            <Button
              color="red"
              leftSection={<IconRefresh size={14} />}
              onClick={() => window.location.reload()}
              size="xs"
              variant="light"
              w="fit-content"
            >
              ページをリロードして全部止める
            </Button>
          </Stack>
        </Alert>
      ) : null}
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const goodCode = `
function Clock() {
  const [seconds, setSeconds] = useState(0);

  // タイマーは「React の外の世界」。外部システムとの同期なので useEffect の正しい用途
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    // クリーンアップ: アンマウント時（と effect 再実行の前）に interval を止める
    return () => clearInterval(id);
  }, []); // 依存配列が空 = マウント時に開始、アンマウント時に停止

  return <p>{seconds} 秒</p>;
}
`;

const badCode = `
function Clock() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    // 😈 クリーンアップを書き忘れた。この interval は誰にも止められない
    setInterval(() => setSeconds((s) => s + 1), 1000);
  }, []);

  return <p>{seconds} 秒</p>;
}

// 開発時は StrictMode が effect を「実行→クリーンアップ→実行」と2回走らせる。
// クリーンアップがあれば interval は常に1本だが、忘れると2本残って時計が2倍速になる。
// = StrictMode の二重実行は、このバグを「目に見える形」にしてくれる仕様
`;

function Step0Page() {
  return (
    <DemoLayout
      description={
        <Stack gap="xs">
          <Text size="sm">
            useEffect は本来、タイマー・イベント購読・WebSocket など「React
            の外の世界」とコンポーネントを
            <Text component="span" fw={600}>
              同期
            </Text>
            させるためのフックです。1秒ごとに進む時計はその正当な用途。まず正しい姿を見てから、
            クリーンアップを忘れるとどうなるかも体験してみてください。
          </Text>
          <Alert
            color="blue"
            icon={<IconFlask size={20} />}
            title="ログに effect が2回出るのはなぜ？"
            variant="light"
          >
            <Text size="sm">
              開発時は StrictMode が「effect 実行 → クリーンアップ →
              もう一度実行」をわざと行います。
              これはバグ（クリーンアップ忘れなど）を検出するための仕様で、本番ビルドでは1回だけ実行されます。
              イベントログで「#1 開始 → #1 停止 → #2 開始」という並びを確認してみてください。
            </Text>
          </Alert>
        </Stack>
      }
      step={getStep("/step0-what-is-effect")}
      variants={[
        {
          code: goodCode,
          codeTitle: "正しい実装のコード",
          demo: <ClockDemo kind="good" />,
          description:
            "クリーンアップを正しく書いた時計。表示OFF（アンマウント）でcleanupログが出て interval が止まること、StrictMode でも時計は正しく1秒に1進むことを確認してください。",
          icon: IconCircleCheck,
          iconColor: "teal",
          label: "正しい実装",
          value: "good",
        },
        {
          code: badCode,
          codeTitle: "クリーンアップを書き忘れたコード",
          demo: <ClockDemo kind="bad" />,
          description:
            "クリーンアップを書き忘れた時計。StrictMode の二重実行により interval が2本残り、時計が2倍速になります。表示OFF→ONを繰り返すと、リークした interval のログがどんどん増えていきます。",
          icon: IconBug,
          iconColor: "red",
          label: "クリーンアップ忘れ",
          value: "bad",
        },
      ]}
    />
  );
}
