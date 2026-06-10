import { ActionIcon, Badge, Group, Paper, ScrollArea, Stack, Text, Tooltip } from "@mantine/core";
import {
  type ReactNode,
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
} from "react";

// effect の実行・クリーンアップ・fetch・ユーザー操作などを時系列で見せるログパネル。
// Context + reducer で、どのデモコンポーネントからでも log() を呼べるようにしている。
//
// 注意: 「アクション（log / clear）」と「状態（entries）」で Context を分割している。
// 同じ Context にすると、log() を呼んだデモコンポーネント自身が entries の変化で
// 再レンダーされてしまい、レンダー回数の計測を汚染する（最悪 useRenderLogger が無限ループする）。

export type LogKind = "cleanup" | "effect" | "event" | "fetch" | "info" | "render";

interface LogEntry {
  id: number;
  /** "12:34:56.789" 形式 */
  time: string;
  kind: LogKind;
  message: string;
}

const kindColor: Record<LogKind, string> = {
  cleanup: "orange",
  effect: "violet",
  event: "blue",
  fetch: "cyan",
  info: "gray",
  render: "green",
};

type Action = { kind: LogKind; message: string; time: string; type: "log" } | { type: "clear" };

interface State {
  entries: LogEntry[];
  nextId: number;
}

function reducer(state: State, action: Action): State {
  if (action.type === "clear") {
    return { entries: [], nextId: state.nextId };
  }
  const entry: LogEntry = {
    id: state.nextId,
    kind: action.kind,
    message: action.message,
    time: action.time,
  };
  return { entries: [...state.entries, entry], nextId: state.nextId + 1 };
}

export type LogFn = (kind: LogKind, message: string) => void;

interface EventLogActions {
  clear: () => void;
  log: LogFn;
}

const EventLogActionsContext = createContext<EventLogActions | null>(null);
const EventLogEntriesContext = createContext<LogEntry[] | null>(null);

function formatTime(date: Date): string {
  const hms = date.toLocaleTimeString("ja-JP", { hour12: false });
  const ms = date.getMilliseconds().toString().padStart(3, "0");
  return `${hms}.${ms}`;
}

export function EventLogProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { entries: [], nextId: 1 });

  // dispatch は常に同一なので log / clear も再生成されない（effect の依存配列に安心して入れられる）
  const log = useCallback<LogFn>((kind, message) => {
    dispatch({ kind, message, time: formatTime(new Date()), type: "log" });
  }, []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const actions = useMemo<EventLogActions>(() => ({ clear, log }), [clear, log]);

  return (
    <EventLogActionsContext value={actions}>
      <EventLogEntriesContext value={state.entries}>{children}</EventLogEntriesContext>
    </EventLogActionsContext>
  );
}

/** デモコンポーネントからイベントを記録するためのフック（entries は購読しないので再レンダーされない） */
export function useEventLog(): EventLogActions {
  const ctx = use(EventLogActionsContext);
  if (!ctx) {
    throw new Error("useEventLog は EventLogProvider（DemoLayout）の中で使ってください");
  }
  return ctx;
}

/**
 * コンポーネントがレンダー（コミット）されるたびに render ログを残す補助フック。
 * レンダー中に dispatch すると他コンポーネント更新中の setState になるため、
 * 依存配列なしの useEffect（毎コミット後に実行）で記録している。
 */
export function useRenderLogger(name: string) {
  const { log } = useEventLog();
  useEffect(() => {
    log("render", `${name} がレンダーされた`);
  });
}

/** ログを時系列表示するパネル本体 */
export function EventLogPanel({ maxHeight = 260 }: { maxHeight?: number }) {
  const entries = use(EventLogEntriesContext);
  const actions = use(EventLogActionsContext);
  if (!entries || !actions) {
    throw new Error("EventLogPanel は EventLogProvider（DemoLayout）の中で使ってください");
  }

  return (
    <Paper p="sm" radius="md" withBorder>
      <Group justify="space-between" mb="xs">
        <Text fw={600} size="sm">
          イベントログ
        </Text>
        <Tooltip label="ログをクリア">
          <ActionIcon
            aria-label="ログをクリア"
            color="gray"
            onClick={actions.clear}
            variant="subtle"
          >
            🗑️
          </ActionIcon>
        </Tooltip>
      </Group>
      <ScrollArea.Autosize mah={maxHeight} type="auto">
        {entries.length === 0 ? (
          <Text c="dimmed" size="xs">
            まだイベントがありません。デモを操作してみてください。
          </Text>
        ) : (
          <Stack gap={4}>
            {entries.map((entry) => (
              <Group gap="xs" key={entry.id} wrap="nowrap">
                <Text c="dimmed" ff="monospace" size="xs" style={{ whiteSpace: "nowrap" }}>
                  {entry.time}
                </Text>
                <Badge color={kindColor[entry.kind]} size="xs" variant="light">
                  {entry.kind}
                </Badge>
                <Text size="xs">{entry.message}</Text>
              </Group>
            ))}
          </Stack>
        )}
      </ScrollArea.Autosize>
    </Paper>
  );
}
