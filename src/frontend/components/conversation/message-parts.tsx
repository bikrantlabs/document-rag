import type { ReactNode } from "react";

const BRAND_MARK_SIZES = {
  sm: {
    box: "size-5 rounded-[5px]",
    letter: "text-[12px]",
    tab: "size-1.5",
  },
  md: {
    box: "size-8 rounded-[8px]",
    letter: "text-[19px]",
    tab: "size-2",
  },
  lg: {
    box: "size-10 rounded-[10px]",
    letter: "text-[24px]",
    tab: "size-2.5",
  },
} as const;

/**
 * Recto's colophon: a letterpress "R" set in an ink block, with a small
 * accent tab at the corner — the index tab of a cited page.
 */
export function BrandMark({
  size = "md",
  className = "",
}: {
  size?: keyof typeof BRAND_MARK_SIZES;
  className?: string;
}) {
  const preset = BRAND_MARK_SIZES[size];

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[var(--ink)] text-[var(--page)] ${preset.box} ${className}`}
    >
      <span
        className={`-translate-y-[1px] font-display leading-none font-semibold ${preset.letter}`}
      >
        R
      </span>
      <span
        className={`absolute right-0 bottom-0 rounded-tl-[3px] bg-[var(--accent)] ${preset.tab}`}
      />
    </span>
  );
}

/** Brand lockup for headers and editorial moments. */
export function BrandLockup({
  size = "md",
  showTagline = false,
}: {
  size?: keyof typeof BRAND_MARK_SIZES;
  showTagline?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark size={size} />
      <div className="min-w-0">
        <p
          className={`truncate font-display leading-none font-semibold tracking-[-0.02em] text-[var(--ink)] ${
            size === "lg" ? "text-[28px]" : "text-[22px]"
          }`}
        >
          Recto
        </p>
        {showTagline && (
          <p className="mt-1 truncate text-[11px] leading-none text-[var(--ink-3)]">
            Page-cited answers
          </p>
        )}
      </div>
    </div>
  );
}

/** Quiet identity mark shown beside each answer. */
export function AssistantMark() {
  return (
    <div aria-hidden="true" className="mt-1 flex size-5 shrink-0 items-center">
      <BrandMark size="sm" />
    </div>
  );
}

/** Placeholder shown while the first tokens are still on their way. */
export function ThinkingLine() {
  return (
    <div className="flex items-center gap-2.5 py-1 text-[13px] text-[var(--ink-3)]">
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className="think-dot size-1.5 rounded-full bg-[var(--accent)]"
            style={{ animationDelay: `${index * 140}ms` }}
          />
        ))}
      </span>
      <span>Searching your library…</span>
    </div>
  );
}

/** The reader's own message: a sheet of paper on the desk, right-aligned. */
export function UserBubble({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-[85%] rounded-[14px] rounded-br-[5px] border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-[15px] leading-6 text-[var(--ink)] shadow-[0_1px_2px_oklch(0.25_0.02_80_/_0.04)]">
      {children}
    </div>
  );
}

export const STARTER_PROMPTS = [
  "Summarize the key ideas across my documents",
  "Compare the main concepts in my library",
  "What policies or rules do my documents define?",
  "Explain a difficult concept in simple terms",
];

/**
 * Numbered index rows for empty states. Hairlines and mono figures instead of
 * boxed cards.
 */
export function StarterList({
  onPick,
}: {
  onPick: (prompt: string) => void;
}) {
  return (
    <ol className="w-full divide-y divide-[var(--line)] border-y border-[var(--line)]">
      {STARTER_PROMPTS.map((prompt, index) => (
        <li key={prompt}>
          <button
            type="button"
            onClick={() => onPick(prompt)}
            className="group flex w-full items-center gap-4 px-1 py-3 text-left transition-colors duration-150 hover:bg-[var(--hover)]"
          >
            <span className="w-5 shrink-0 font-mono text-[11px] text-[var(--ink-3)] tabular-nums transition-colors group-hover:text-[var(--accent-ink)]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 flex-1 text-[13.5px] leading-5 text-[var(--ink-2)] transition-colors group-hover:text-[var(--ink)]">
              {prompt}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
