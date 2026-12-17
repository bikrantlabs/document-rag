import type { Source } from "@/src/shared/types";
import { formatSourcePage, getCitedSources } from "@/frontend/lib/citations";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/frontend/components/ui/popover";

function SourceDetails({ source }: { source: Source }) {
  const page = formatSourcePage(source);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <span className="shrink-0 font-mono text-[11px] font-medium text-[var(--accent-ink)]">
          {source.ref}
        </span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--ink)]">
          {source.documentName}
        </p>
      </div>
      {page && (
        <p className="font-mono text-[11px] text-[var(--ink-3)]">{page}</p>
      )}
      <p className="max-h-56 overflow-y-auto border-t border-[var(--line)] pt-2 text-[12.5px] leading-[1.65] whitespace-pre-wrap text-[var(--ink-2)]">
        {source.content}
      </p>
    </div>
  );
}

/** Inline `S1` tab shown inside an answer. Clicking it opens the source excerpt. */
export function CitationPill({ source }: { source: Source }) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Source ${source.ref}: ${source.documentName}`}
        className="citation-tab cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/35"
      >
        {source.ref}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[0_12px_32px_-16px_oklch(0.25_0.02_80_/_0.35)] ring-0"
      >
        <SourceDetails source={source} />
      </PopoverContent>
    </Popover>
  );
}

function SourceRow({ source }: { source: Source }) {
  const page = formatSourcePage(source);

  return (
    <Popover>
      <PopoverTrigger className="source-row flex w-full items-center gap-3 rounded-[6px] px-2 py-2 text-left outline-none focus-visible:bg-[var(--hover)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30">
        <span className="w-6 shrink-0 font-mono text-[11px] font-medium text-[var(--accent-ink)]">
          {source.ref}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--ink)]">
          {source.documentName}
        </span>
        {page && (
          <span className="shrink-0 font-mono text-[11px] text-[var(--ink-3)] tabular-nums">
            {page}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[0_12px_32px_-16px_oklch(0.25_0.02_80_/_0.35)] ring-0"
      >
        <SourceDetails source={source} />
      </PopoverContent>
    </Popover>
  );
}

/** Compact index of the sources actually cited by an answer. */
export function SourcesList({
  sources,
  content,
}: {
  sources: Source[];
  content: string;
}) {
  const citedSources = getCitedSources(content, sources);
  if (citedSources.length === 0) return null;

  return (
    <div className="mt-1 flex w-full max-w-2xl flex-col gap-1">
      <p className="px-2 text-[11px] font-medium text-[var(--ink-3)]">
        Sources
      </p>
      <ol className="flex flex-col divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {citedSources.map((source) => (
          <li key={source.ref} className="-my-px">
            <SourceRow source={source} />
          </li>
        ))}
      </ol>
    </div>
  );
}
