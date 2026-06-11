import { Alert, Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconBug, IconCircleCheck } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { DemoLayout } from "../components/DemoLayout";
import { useEventLog, useRenderLogger } from "../components/EventLog";
import type { FlowNode } from "../components/FlowDiagram";
import { getStep } from "../content/steps";

export const Route = createFileRoute("/step2-event-handler")({
  component: Step2Page,
});

// --- Bad: submitted state を useEffect で監視して通知を出す ---

function BadForm() {
  useRenderLogger("FormBad");
  const { log } = useEventLog();
  const [name, setName] = useState("");
  // 😈 「送信された」という事実を state にして、effect に通知させる
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!submitted) {
      return; // 初回マウント時に通知が出ないようガードが必要（歪みその1）
    }
    log("effect", "effect 実行: submitted=true を検知して通知を表示");
    notifications.show({
      color: "teal",
      message: `${name} さんの回答を送信しました`,
      title: "送信完了",
    });
    // 😈 submitted を false に戻さないと2回目の送信で通知が出ない（歪みその2）。
    //    かといってここで setSubmitted(false) すると余計なレンダーが増える…
  }, [submitted, name, log]);

  const handleSubmit = () => {
    log("event", "送信ボタンがクリックされた → setSubmitted(true)");
    setSubmitted(true);
  };

  return (
    <FormView name={name} onNameChange={setName} onSubmit={handleSubmit} submitted={submitted} />
  );
}

// --- Good: 送信ハンドラの中で直接通知を出す ---

function GoodForm() {
  useRenderLogger("FormGood");
  const { log } = useEventLog();
  const [name, setName] = useState("");

  const handleSubmit = () => {
    log("event", "送信ボタンがクリックされた → その場で通知を表示");
    // 😇 原因（クリック）の場所に処理を書く。state も effect も不要
    notifications.show({
      color: "teal",
      message: `${name} さんの回答を送信しました`,
      title: "送信完了",
    });
  };

  return <FormView name={name} onNameChange={setName} onSubmit={handleSubmit} />;
}

function FormView(props: {
  name: string;
  onNameChange: (value: string) => void;
  onSubmit: () => void;
  submitted?: boolean;
}) {
  return (
    <Stack gap="sm">
      <Text fw={600} size="sm">
        アンケートフォーム
      </Text>
      <TextInput
        label="お名前"
        onChange={(e) => props.onNameChange(e.currentTarget.value)}
        placeholder="例: 田中"
        value={props.name}
      />
      <Group>
        <Button onClick={props.onSubmit}>送信する</Button>
      </Group>
      {props.submitted === true ? (
        <Alert color="orange" variant="light">
          <Text size="sm">
            submitted は true のまま。
            <Text component="span" fw={600}>
              もう一度「送信する」を押しても通知が出ません
            </Text>
            （state が変化しないので effect が動かない）。これが「イベントを state
            経由にした」ことのツケです。
          </Text>
        </Alert>
      ) : null}
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const badCode = `
function FormBad() {
  const [name, setName] = useState("");
  // 😈 「送信された」という事実を state にして、effect に通知させる
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!submitted) return; // 初回マウントで通知が出ないようガードが必要（歪み）

    notifications.show({ title: "送信完了", message: \`\${name} さんの回答を送信しました\` });
    // 😈 false に戻さないと2回目の送信で通知が出ない（歪み）。
    //    戻すなら余計な setState とレンダーが増える。どちらに転んでもツラい
  }, [submitted, name]);

  return <Form onSubmit={() => setSubmitted(true)} ... />;
}
`;

const goodCode = `
function FormGood() {
  const [name, setName] = useState("");

  const handleSubmit = () => {
    // 😇 原因（クリック）の場所に処理を書く。state も effect もガードも不要
    notifications.show({ title: "送信完了", message: \`\${name} さんの回答を送信しました\` });
  };

  return <Form onSubmit={handleSubmit} ... />;
}
`;

// フロー図: 送信ボタンを押したときの処理の流れ
const badFlow: FlowNode[] = [
  { kind: "event", label: "クリック", note: "送信ボタンがクリックされる" },
  {
    kind: "state",
    label: "setSubmitted(true)",
    note: "「送信された」という事実を state に変換してしまう",
  },
  { kind: "render", label: "レンダー", note: "state が変わったので再レンダー" },
  { kind: "commit", label: "画面反映", note: "画面が更新される（通知はまだ出ない）" },
  {
    kind: "effect",
    label: "effect 実行",
    note: "submitted の変化を監視していた effect がようやく反応",
  },
  {
    kind: "action",
    label: "通知を表示",
    note: "ゴールまで4ステップの遠回り。しかも submitted を戻さないと2回目が動かない",
  },
];

const goodFlow: FlowNode[] = [
  { kind: "event", label: "クリック", note: "送信ボタンがクリックされる" },
  {
    kind: "action",
    label: "通知を表示",
    note: "ハンドラから直接呼ぶだけ。最短経路で、何度でも動く",
  },
];

function Step2Page() {
  return (
    <DemoLayout
      description={
        <Text size="sm">
          送信ボタンを押すと成功通知を出すフォームです。Bad では「送信ボタン → state更新 →
          再レンダー → effect → 通知」と遠回りし、Good では「送信ボタン →
          通知」と直行します。イベントログで経路の長さを比べ、さらに Bad で
          <Text component="span" fw={600}>
            2回連続で送信
          </Text>
          してみてください。
        </Text>
      }
      step={getStep("/step2-event-handler")}
      variants={[
        {
          code: badCode,
          demo: <BadForm />,
          description:
            "submitted state を useEffect で監視して通知を出すパターン。初回マウントのガードが要る・2回目の送信で通知が出ない、と歪みが連鎖します。さらに送信後に名前欄を編集してみてください。effect の依存配列に name も必要なせいで、1文字打つたびに通知が連発します。",
          flow: badFlow,
          icon: IconBug,
          iconColor: "red",
          label: "Bad",
          value: "bad",
        },
        {
          code: goodCode,
          demo: <GoodForm />,
          description:
            "送信ハンドラの中で直接通知を呼ぶパターン。何度送信しても毎回通知が出て、ガードもリセットも不要。イベントログも「event → 通知」だけのシンプルな経路になります。",
          flow: goodFlow,
          icon: IconCircleCheck,
          iconColor: "teal",
          label: "Good",
          value: "good",
        },
      ]}
    />
  );
}
