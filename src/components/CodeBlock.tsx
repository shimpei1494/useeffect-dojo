import { CodeHighlight, CodeHighlightTabs } from "@mantine/code-highlight";
import { Paper, Text } from "@mantine/core";

// デモの核心部分のコードを表示するブロック。
// 表示用コードは各Stepページに文字列定数として手書きする方針
// （自動抽出はメンテコストが高いため。ただし実装と乖離させないこと！）。

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

export function CodeBlock({ code, language = "tsx", title }: CodeBlockProps) {
  return (
    <Paper radius="md" style={{ overflow: "hidden" }} withBorder>
      {title ? (
        <Text bg="var(--mantine-color-default-hover)" fw={600} px="md" py={6} size="sm">
          {title}
        </Text>
      ) : null}
      <CodeHighlight code={code.trim()} language={language} radius={0} />
    </Paper>
  );
}

interface CodeTab {
  code: string;
  fileName: string;
  language?: string;
}

/** Bad / Good のコードをタブで並べて比較するためのブロック */
export function CodeTabsBlock({ tabs }: { tabs: CodeTab[] }) {
  return (
    <Paper radius="md" style={{ overflow: "hidden" }} withBorder>
      <CodeHighlightTabs
        code={tabs.map((tab) => ({
          code: tab.code.trim(),
          fileName: tab.fileName,
          language: tab.language ?? "tsx",
        }))}
        radius={0}
      />
    </Paper>
  );
}
