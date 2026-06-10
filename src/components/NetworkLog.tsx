import {
  ActionIcon,
  Badge,
  Group,
  HoverCard,
  Loader,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import { IconHelp, IconTrash } from "@tabler/icons-react";
import {
  type ReactNode,
  createContext,
  use,
  useCallback,
  useMemo,
  useReducer,
  useRef,
} from "react";

// fetch リクエストの「開始 → 完了（所要ms）」を1行ずつ表示するパネル。
// リクエストごとに連番IDを振り、「先に出したリクエストが後から返ってきた」
// （= レースコンディションの素）が一目でわかるようにする。

type RequestStatus = "aborted" | "error" | "pending" | "success";

interface NetworkRequest {
  /** 連番ID（小さいほど先に開始） */
  id: number;
  /** 例: q="rea" */
  label: string;
  status: RequestStatus;
  durationMs?: number;
  /** 自分より後に開始したリクエストが先に完了していた = 応答順の逆転 */
  outOfOrder: boolean;
}

interface State {
  requests: NetworkRequest[];
}

type Action =
  | { id: number; label: string; type: "start" }
  | { id: number; status: Exclude<RequestStatus, "pending">; durationMs: number; type: "finish" }
  | { type: "clear" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "clear":
      return { requests: [] };
    case "start":
      // 同じIDがすでにある場合は無視する（StrictMode の二重 dispatch 対策）
      if (state.requests.some((r) => r.id === action.id)) {
        return state;
      }
      return {
        requests: [
          ...state.requests,
          { id: action.id, label: action.label, outOfOrder: false, status: "pending" },
        ],
      };
    case "finish": {
      // 自分より後に開始したリクエストがすでに完了していたら「逆転」とマークする
      const overtaken = state.requests.some(
        (r) => r.id > action.id && r.status !== "pending" && r.status !== "aborted",
      );
      return {
        requests: state.requests.map((r) =>
          r.id === action.id
            ? {
                ...r,
                durationMs: action.durationMs,
                outOfOrder: overtaken && action.status === "success",
                status: action.status,
              }
            : r,
        ),
      };
    }
  }
}

// 「アクション（start / finish / clear）」と「状態（requests）」で Context を分割している。
// 同じ Context にすると、記録した側のデモコンポーネントが requests の変化で再レンダーされ、
// レンダー回数の計測を汚染するため（EventLog と同じ理由）。
interface NetworkLogActions {
  clear: () => void;
  /** リクエスト完了を記録する */
  finish: (id: number, status: Exclude<RequestStatus, "pending">, durationMs: number) => void;
  /** リクエスト開始を記録して連番IDを返す */
  start: (label: string) => number;
}

const NetworkLogActionsContext = createContext<NetworkLogActions | null>(null);
const NetworkLogRequestsContext = createContext<NetworkRequest[] | null>(null);

export function NetworkLogProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { requests: [] });

  // 採番は ref で行う。state（再レンダー後にしか更新されない）で採番すると、
  // 連続して start() を呼んだときにIDが重複してしまうため。
  const nextIdRef = useRef(1);
  const start = useCallback<NetworkLogActions["start"]>((label) => {
    const id = nextIdRef.current;
    nextIdRef.current += 1;
    dispatch({ id, label, type: "start" });
    return id;
  }, []);
  const finish = useCallback<NetworkLogActions["finish"]>((id, status, durationMs) => {
    dispatch({ durationMs, id, status, type: "finish" });
  }, []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const actions = useMemo<NetworkLogActions>(
    () => ({ clear, finish, start }),
    [clear, finish, start],
  );

  return (
    <NetworkLogActionsContext value={actions}>
      <NetworkLogRequestsContext value={state.requests}>{children}</NetworkLogRequestsContext>
    </NetworkLogActionsContext>
  );
}

/** デモコンポーネントから記録するためのフック（requests は購読しないので再レンダーされない） */
export function useNetworkLog(): NetworkLogActions {
  const ctx = use(NetworkLogActionsContext);
  if (!ctx) {
    throw new Error("useNetworkLog は NetworkLogProvider（DemoLayout）の中で使ってください");
  }
  return ctx;
}

const statusBadge: Record<RequestStatus, { color: string; label: string }> = {
  aborted: { color: "gray", label: "中断" },
  error: { color: "red", label: "エラー" },
  pending: { color: "yellow", label: "通信中" },
  success: { color: "teal", label: "完了" },
};

export function NetworkLogPanel({ maxHeight = 260 }: { maxHeight?: number }) {
  const requests = use(NetworkLogRequestsContext);
  const actions = use(NetworkLogActionsContext);
  if (!requests || !actions) {
    throw new Error("NetworkLogPanel は NetworkLogProvider（DemoLayout）の中で使ってください");
  }

  return (
    <Paper p="sm" radius="md" withBorder>
      <Group justify="space-between" mb="xs">
        <Group gap={6}>
          <Text fw={600} size="sm">
            ネットワークログ
          </Text>
          <HoverCard shadow="md" width={300}>
            <HoverCard.Target>
              <ActionIcon aria-label="見方の説明" color="gray" size="sm" variant="subtle">
                <IconHelp size={16} />
              </ActionIcon>
            </HoverCard.Target>
            <HoverCard.Dropdown>
              <Stack gap={6}>
                <Text size="xs">
                  丸数字はリクエストの送信順です。行の並びも送信順なので、所要msがバラバラだと
                  完了の順番が前後します。
                </Text>
                <Group gap="xs" wrap="nowrap">
                  <Badge color="red" size="xs" variant="filled">
                    逆転!
                  </Badge>
                  <Text size="xs">
                    自分より後に送ったリクエストが先に完了したあとで届いた応答。Bad
                    実装ではこれが画面を古い結果で上書きします。
                  </Text>
                </Group>
              </Stack>
            </HoverCard.Dropdown>
          </HoverCard>
        </Group>
        <Tooltip label="ログをクリア">
          <ActionIcon
            aria-label="ログをクリア"
            color="gray"
            onClick={actions.clear}
            variant="subtle"
          >
            <IconTrash size={16} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <ScrollArea.Autosize mah={maxHeight} type="auto">
        {requests.length === 0 ? (
          <Text c="dimmed" size="xs">
            まだリクエストがありません。
          </Text>
        ) : (
          <Stack gap={4}>
            {requests.map((req) => (
              <Group
                gap="xs"
                key={req.id}
                px={4}
                style={
                  req.outOfOrder
                    ? { background: "var(--mantine-color-red-light)", borderRadius: 4 }
                    : undefined
                }
                wrap="nowrap"
              >
                <Badge circle size="sm" variant="outline">
                  {req.id}
                </Badge>
                <Text ff="monospace" size="xs" style={{ flex: 1 }}>
                  {req.label}
                </Text>
                {req.status === "pending" ? (
                  <Loader size={12} />
                ) : (
                  <Text c="dimmed" ff="monospace" size="xs">
                    {Math.round(req.durationMs ?? 0)}ms
                  </Text>
                )}
                <Badge color={statusBadge[req.status].color} size="xs" variant="light">
                  {statusBadge[req.status].label}
                </Badge>
                {req.outOfOrder ? (
                  <Badge color="red" size="xs" variant="filled">
                    逆転!
                  </Badge>
                ) : null}
              </Group>
            ))}
          </Stack>
        )}
      </ScrollArea.Autosize>
    </Paper>
  );
}
