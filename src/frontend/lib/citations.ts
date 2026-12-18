import type { Source } from "@/src/shared/types";

const CITATION_HREF_PREFIX = "#source-";
// Models occasionally emit full-width brackets (`【S1】`) alongside ASCII
// brackets (`[S1]`). Both should resolve to the same citation pill.
const CITATION_REF_PATTERN =
  /(?:\[(S\d+)\](?!\()|【(S\d+)】|［(S\d+)］)/g;
const CITATION_REF_MATCH_PATTERN =
  /(?:\[(S\d+)\](?!\()|【(S\d+)】|［(S\d+)］)/g;

// Splits fenced code blocks, inline code spans, and everything else so we only
// rewrite citations in prose.
const CODE_SEGMENT_PATTERN = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/g;

/**
 * Turns `[S1]` refs that match a known source into markdown links, e.g.
 * `[S1](#source-S1)`. The Markdown renderer swaps those links for citation
 * pills that open the source excerpt. Refs without a matching source stay as
 * plain text.
 */
export function linkCitationRefs(markdown: string, sources: Source[]): string {
  if (sources.length === 0) return markdown;
  const knownRefs = new Set(sources.map((source) => source.ref));

  return markdown
    .split(CODE_SEGMENT_PATTERN)
    .map((part, index) => {
      // Captured code segments are at odd indices; leave them untouched.
      if (index % 2 === 1) return part;
      return part.replace(
        CITATION_REF_PATTERN,
        (
          match: string,
          asciiRef?: string,
          cjkRef?: string,
          fullwidthRef?: string,
        ) => {
          const ref = asciiRef ?? cjkRef ?? fullwidthRef;
          if (!ref || !knownRefs.has(ref)) return match;
          return `[${ref}](${CITATION_HREF_PREFIX}${ref})`;
        },
      );
    })
    .join("");
}

/**
 * Returns only the sources that the answer actually cites with `[S1]`-style
 * refs (ignoring anything inside code blocks).
 */
export function getCitedSources(content: string, sources: Source[]): Source[] {
  if (sources.length === 0) return [];

  const citedRefs = new Set<string>();
  content.split(CODE_SEGMENT_PATTERN).forEach((part, index) => {
    if (index % 2 === 1) return;
    for (const match of part.matchAll(CITATION_REF_MATCH_PATTERN)) {
      const ref = match[1] ?? match[2] ?? match[3];
      if (ref) citedRefs.add(ref);
    }
  });

  return sources.filter((source) => citedRefs.has(source.ref));
}

export function parseCitationRef(href: string): string | null {
  if (!href.startsWith(CITATION_HREF_PREFIX)) return null;
  return href.slice(CITATION_HREF_PREFIX.length);
}

export function formatSourcePage(source: Source): string | null {
  const { pageStart, pageEnd } = source;
  if (pageStart == null && pageEnd == null) return null;
  if (pageStart == null) return `p. ${pageEnd}`;
  if (pageEnd == null || pageEnd === pageStart) return `p. ${pageStart}`;
  return `pp. ${pageStart}–${pageEnd}`;
}
