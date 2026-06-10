/// <reference types="vite-plus/client" />
import { CodeHighlightAdapterProvider, createShikiAdapter } from "@mantine/code-highlight";
import {
  AppShell,
  Burger,
  ColorSchemeScript,
  Group,
  MantineProvider,
  NavLink,
  ScrollArea,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { StrictMode, useState } from "react";

import { steps } from "../content/steps";

import appCss from "../styles.css?url";
import codeHighlightCss from "@mantine/code-highlight/styles.css?url";
import mantineCss from "@mantine/core/styles.css?url";
import notificationsCss from "@mantine/notifications/styles.css?url";

// shiki はバンドルが大きいので動的importで遅延ロードする（読み込み完了まではプレーン表示になる）
const shikiAdapter = createShikiAdapter(async () => {
  const { createHighlighter } = await import("shiki");
  return createHighlighter({
    langs: ["tsx", "ts"],
    themes: [],
  });
});

export const Route = createRootRoute({
  component: RootComponent,
  errorComponent: ErrorComponent,
  head: () => ({
    links: [
      { href: mantineCss, rel: "stylesheet" },
      { href: notificationsCss, rel: "stylesheet" },
      { href: codeHighlightCss, rel: "stylesheet" },
      { href: appCss, rel: "stylesheet" },
    ],
    meta: [
      { charSet: "utf8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "useEffect道場" },
    ],
  }),
  notFoundComponent: NotFoundComponent,
  pendingComponent: PendingComponent,
});

function RootComponent() {
  // QueryClient はリクエスト間で共有しないよう、コンポーネント内で1度だけ生成する
  const [queryClient] = useState(() => new QueryClient());

  return (
    <html lang="ja">
      <head>
        <HeadContent />
        <ColorSchemeScript />
      </head>
      <body>
        {/* StrictMode は教材として重要なので必ずONのままにする（開発時の effect 二重実行を観察するため） */}
        <StrictMode>
          <MantineProvider>
            <CodeHighlightAdapterProvider adapter={shikiAdapter}>
              <QueryClientProvider client={queryClient}>
                <Notifications position="top-right" />
                <AppLayout />
              </QueryClientProvider>
            </CodeHighlightAdapterProvider>
          </MantineProvider>
        </StrictMode>
        <TanStackRouterDevtools position="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}

function AppLayout() {
  const [opened, { close, toggle }] = useDisclosure();

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ breakpoint: "sm", collapsed: { mobile: !opened }, width: 280 }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md">
          <Burger hiddenFrom="sm" onClick={toggle} opened={opened} size="sm" />
          <Title order={3}>
            <Link style={{ color: "inherit", textDecoration: "none" }} to="/">
              useEffect道場 🥋
            </Link>
          </Title>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="xs">
        <AppShell.Section component={ScrollArea} grow>
          <NavLink
            component={Link}
            label="トップ（学習の流れ）"
            leftSection={<span>🏠</span>}
            onClick={close}
            to="/"
          />
          {steps.map((step) => (
            <NavLink
              component={Link}
              description={step.title}
              key={step.path}
              label={step.stepLabel}
              leftSection={<span>{step.emoji}</span>}
              onClick={close}
              to={step.path}
            />
          ))}
        </AppShell.Section>
        <AppShell.Section p="xs">
          <Text c="dimmed" size="xs">
            useEffect を「正しく理解し、可能な限り使わない・隠蔽する」ための体験型ショーケース
          </Text>
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}

function NotFoundComponent() {
  return (
    <div style={{ padding: "1rem" }}>
      <h1>404</h1>
      <p>ページが見つかりませんでした。</p>
    </div>
  );
}

function ErrorComponent({ error }: { error: Error }) {
  return (
    <div style={{ padding: "1rem" }}>
      <h1 style={{ color: "red" }}>エラー</h1>
      <p>{error.message}</p>
    </div>
  );
}

function PendingComponent() {
  return (
    <div style={{ padding: "1rem" }}>
      <p>読み込み中...</p>
    </div>
  );
}
