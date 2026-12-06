import { Streamdown } from "streamdown";
import { code } from "@streamdown/code";
import { mermaid } from "@streamdown/mermaid";
import { math } from "@streamdown/math";
import { cjk } from "@streamdown/cjk";
// import "katex/dist/katex.min.css";

export function Markdown(props: { children: string }) {
  return (
    <Streamdown
      plugins={{
        code: code,
        mermaid: mermaid,
        math: math,
        cjk: cjk,
      }}
      components={{
        table: ({ children, className }) => (
          <table className={className}>{children}</table>
        ),
      }}
    >
      {props.children}
    </Streamdown>
  );
}
