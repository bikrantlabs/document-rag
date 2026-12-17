import { useMemo } from "react";
import { Streamdown, defaultComponents, type Components } from "streamdown";
import { code } from "@streamdown/code";
import { mermaid } from "@streamdown/mermaid";
import { math } from "@streamdown/math";
import { cjk } from "@streamdown/cjk";
import type { Source } from "@/src/shared/types";
import { linkCitationRefs, parseCitationRef } from "@/frontend/lib/citations";
import { CitationPill } from "@/frontend/components/conversation/source-citation";
// import "katex/dist/katex.min.css";

const DefaultAnchor = defaultComponents.a;
const NO_SOURCES: Source[] = [];

export function Markdown(props: { children: string; sources?: Source[] }) {
  const sources = props.sources ?? NO_SOURCES;

  // Turn `[S1]` into a markdown link so the parser gives us a component to
  // render. Refs without a matching source are left as plain text.
  const content = useMemo(
    () => linkCitationRefs(props.children, sources),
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
