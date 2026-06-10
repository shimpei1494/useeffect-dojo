import { Alert, Avatar, Group, SegmentedControl, Stack, Text, Textarea } from "@mantine/core";
import { IconBug, IconCircleCheck, IconMasksTheater } from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { DemoLayout } from "../components/DemoLayout";
import { useEventLog } from "../components/EventLog";
import { RenderCounter, useRenderCount } from "../components/RenderCounter";
import { getStep } from "../content/steps";

export const Route = createFileRoute("/step3-reset-with-key")({
  component: Step3Page,
});

const users = [
  { color: "blue", id: "tanaka", name: "田中" },
  { color: "grape", id: "suzuki", name: "鈴木" },
  { color: "orange", id: "sato", name: "佐藤" },
];

// --- Bad: userId を useEffect で監視して setComment("") ---

function BadCommentForm({ userId }: { userId: string }) {
  const renderCount = useRenderCount();
  const { log } = useEventLog();
  const [comment, setComment] = useState("");

  // レンダー内容のスナップショットをログに残す（計測用）。
  // Bad では「新しいユーザー + 前のユーザーのコメント」という矛盾した1レンダーが観察できる
  useEffect(() => {
    log("render", `表示中: ${userId} さん宛 / 入力欄="${comment}"`);
  });

  // 😈 props の変化を effect で監視して state をリセット
  //    → 「前のユーザーのコメントが残ったまま」のレンダーが一瞬挟まる
  useEffect(() => {
    log("effect", `effect 実行: userId が "${userId}" に変わったので setComment("")`);
    setComment("");
  }, [userId, log]);

  return (
    <CommentFormView
      comment={comment}
      onCommentChange={setComment}
      renderCount={renderCount}
      userId={userId}
    />
  );
}

// --- Good: key を変えてコンポーネントごと作り直す ---

function GoodCommentForm({ userId }: { userId: string }) {
  const renderCount = useRenderCount();
  const { log } = useEventLog();
  const [comment, setComment] = useState("");

  // レンダー内容のスナップショットをログに残す（計測用）
  useEffect(() => {
    log("render", `表示中: ${userId} さん宛 / 入力欄="${comment}"`);
  });

  // 😇 リセット用の effect はない。key が変わると state ごと作り直されるから

  return (
    <CommentFormView
      comment={comment}
      onCommentChange={setComment}
      renderCount={renderCount}
      userId={userId}
    />
  );
}

function CommentFormView(props: {
  comment: string;
  onCommentChange: (value: string) => void;
  renderCount: number;
  userId: string;
}) {
  const user = users.find((u) => u.id === props.userId) ?? users[0]!;
  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Group gap="xs">
          <Avatar color={user.color} radius="xl" size="sm">
            {user.name[0]}
          </Avatar>
          <Text fw={600} size="sm">
            {user.name} さんへのコメント
          </Text>
        </Group>
        <RenderCounter count={props.renderCount} />
      </Group>
      <Textarea
        minRows={3}
        onChange={(e) => props.onCommentChange(e.currentTarget.value)}
        placeholder={`${user.name} さんへのコメントを入力…`}
        value={props.comment}
      />
    </Stack>
  );
}

// タブでユーザーを切り替える親。Bad / Good の違いは key を付けるかどうかだけ
function UserSwitchDemo({ kind }: { kind: "bad" | "good" }) {
  const { log } = useEventLog();
  const [userId, setUserId] = useState(users[0]!.id);

  return (
    <Stack gap="sm">
      <SegmentedControl
        data={users.map((u) => ({ label: u.name, value: u.id }))}
        onChange={(value) => {
          log("event", `ユーザーを「${value}」に切り替え`);
          setUserId(value);
        }}
        value={userId}
      />
      <Text c="dimmed" size="xs">
        コメントを入力してからユーザーを切り替えて、イベントログの「表示中」の行を観察してください。
      </Text>
      {kind === "bad" ? (
        <BadCommentForm userId={userId} />
      ) : (
        // 😇 key にuserIdを渡す。ユーザーが変わるとフォームごと作り直される
        <GoodCommentForm key={userId} userId={userId} />
      )}
    </Stack>
  );
}

// 表示用コード（実装からログ呼び出しを除いたもの。実装と乖離させないこと）
const badCode = `
function CommentForm({ userId }: { userId: string }) {
  const [comment, setComment] = useState("");

  // 😈 props の変化を effect で監視して state をリセット
  //    → 「鈴木さん宛なのに田中さんへのコメントが入った入力欄」が1レンダー分表示される
  useEffect(() => {
    setComment("");
  }, [userId]);

  return <Textarea value={comment} onChange={...} />;
}

// 親はそのまま渡すだけ
<CommentForm userId={userId} />
`;

const goodCode = `
function CommentForm({ userId }: { userId: string }) {
  const [comment, setComment] = useState("");
  // 😇 リセット処理は一切書かない
  return <Textarea value={comment} onChange={...} />;
}

// 親が key を変えるだけ。userId が変わるとコンポーネントごと作り直され、
// state は最初から空。リセットの「処理」をコンポーネントの「構造」で表現する
<CommentForm key={userId} userId={userId} />
`;

function Step3Page() {
  return (
    <DemoLayout
      description={
        <Text size="sm">
          ユーザーを切り替えたら入力中のコメントをクリアしたい、というよくあるお題です。Bad
          では切り替えた瞬間、
          <Text component="span" fw={600}>
            前のユーザーのテキストが新しいユーザーのフォームに残ったまま
          </Text>
          1回レンダーされてから effect
          で消されます（イベントログの「表示中」の行に矛盾した状態が記録されます）。Good（key
          リセット）ではその矛盾レンダーが存在しません。
        </Text>
      }
      step={getStep("/step3-reset-with-key")}
      variants={[
        {
          code: badCode,
          demo: <UserSwitchDemo kind="bad" />,
          description:
            'userId を useEffect で監視して setComment("") するパターン。切り替えのたびに「矛盾した表示 → effect → 再レンダー」と余計な1往復が発生します。',
          icon: IconBug,
          iconColor: "red",
          label: "Bad",
          value: "bad",
        },
        {
          code: goodCode,
          demo: <UserSwitchDemo kind="good" />,
          description:
            "key={userId} でコンポーネントごと作り直すパターン。リセット用のコードは1行も書いていないのに、切り替えた瞬間から入力欄は空です。レンダー回数が毎回1に戻るのは「別のコンポーネントとして生まれ直した」証拠です。",
          icon: IconCircleCheck,
          iconColor: "teal",
          label: "Good",
          value: "good",
        },
      ]}
    >
      <Alert color="grape" icon={<IconMasksTheater size={20} />} title="ネタばらし" variant="light">
        <Text size="sm">
          実はこのアプリの Bad / Good 切り替え自体が、まさにこの key リセットで実装されています。
          切り替えるたびにデモの state（入力内容やレンダー回数）が初期化されていたのは、 DemoLayout
          がデモ領域に <code>key=&#123;variant&#125;</code> を付けているからです。
        </Text>
      </Alert>
    </DemoLayout>
  );
}
