import { Streamdown, defaultComponents } from "streamdown";
import { code } from "@streamdown/code";
import { mermaid } from "@streamdown/mermaid";
import { math } from "@streamdown/math";
import { cjk } from "@streamdown/cjk";
// import "katex/dist/katex.min.css";
const DefaultTable = defaultComponents.table;

export function Markdown(props: { children: string }) {
  return (
    <Streamdown
      plugins={{
        code: code,
        mermaid: mermaid,
        math: math,
        cjk: cjk,
      }}
      tableMaxHeight={0}
    >
      {props.children}
    </Streamdown>
  );
}
