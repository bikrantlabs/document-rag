import { useMemo } from "react";
import { Streamdown, defaultComponents, type Components } from "streamdown";
import { code } from "@streamdown/code";
import { mermaid } from "@streamdown/mermaid";
import { math } from "@streamdown/math";
import { cjk } from "@streamdown/cjk";
import "katex/dist/katex.min.css";
import type { Source } from "@/src/shared/types";
import { linkCitationRefs, parseCitationRef } from "@/frontend/lib/citations";
import { CitationPill } from "@/frontend/components/conversation/source-citation";

const DefaultAnchor = defaultComponents.a;
const NO_SOURCES: Source[] = [];

function normalizeLatexDelimiters(markdown: string) {
  const lines = markdown.split("\n");
  let fence: { marker: string; length: number } | null = null;

  return lines
    .map((line) => {
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
      if (fenceMatch) {
        const fenceRun = fenceMatch[1];
        if (!fenceRun) return line;
        const marker = fenceRun[0]!;
        if (!fence) {
          fence = { marker, length: fenceRun.length };
          return line;
        }
        if (fence.marker === marker && fenceRun.length >= fence.length) {
          fence = null;
          return line;
        }
      }

      if (fence) return line;
      return line
        .replace(/\\\[/g, () => "$$")
        .replace(/\\\]/g, () => "$$")
        .replace(/\\\(/g, () => "$$")
        .replace(/\\\)/g, () => "$$");
    })
    .join("\n");
}

export function Markdown(props: { children: string; sources?: Source[] }) {
  const sources = props.sources ?? NO_SOURCES;

  // Turn `[S1]` into a markdown link so the parser gives us a component to
  // render. Refs without a matching source are left as plain text.
  const content = useMemo(
    () =>
      linkCitationRefs(normalizeLatexDelimiters(props.children), sources),
    [props.children, sources],
  );

  const sourceByRef = useMemo(
    () => new Map(sources.map((source) => [source.ref, source])),
    [sources],
  );

  const components = useMemo<Components>(
    () => ({
      a: ({ href, children, node: _node, ...rest }) => {
        const ref = href ? parseCitationRef(href) : null;
        const source = ref ? sourceByRef.get(ref) : undefined;
        if (source) return <CitationPill source={source} />;
        return (
          <DefaultAnchor href={href} {...rest}>
            {children}
          </DefaultAnchor>
        );
      },
    }),
    [sourceByRef],
  );

  return (
    <Streamdown
      plugins={{
        code: code,
        mermaid: mermaid,
        math: math,
        cjk: cjk,
      }}
      components={components}
      tableMaxHeight={0}
    >
      {content}
    </Streamdown>
  );
}
