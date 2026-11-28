# Episode 3: Fixed-size chunking

*Commit `d23c498` · 28 Nov 2026* · [Previous: Episode 2](./episode-2.md)

Episode 2 ended with one long string: about 16,000 characters from Unit 1. That's fine for reading, but it's a poor unit of retrieval. One vector for the whole document can't tell me *which part* answered my question, and a future prompt would have to swallow the entire course just to answer one thing. So this commit cuts the text into chunks.

## Step 1: Define what a chunk is

```ts
// src/chunking/chunkers/chunking.interface.ts
export type Chunk = {
  index: number; // 0, 1, 2... in document order
  text: string;
  charStart: number;
  charEnd: number;
  metadata?: Record<string, unknown>;
};

export interface Chunking {
  chunk(doc: ParsedDocument): Chunk[];
}
```

The offsets point into `ParsedDocument.text` — the cleaned string from the last episode, not the original PDF. Keeping them means a chunk can always be traced back to a location. `metadata` is deliberately open-ended; later chunking strategies may want to store a heading, a page number, or a section name there.

## Step 2: The simplest possible chunker

```ts
// src/chunking/chunkers/fixed-size-chunker.ts
constructor(
  private readonly size = 1500,
  private readonly overlap = 200,
) {}

chunk(doc: ParsedDocument): Chunk[] {
  const chunks: Chunk[] = [];
  const step = this.size - this.overlap;

  for (let start = 0; start < doc.text.length; start += step) {
    const end = Math.min(start + this.size, doc.text.length);
    chunks.push({
      index: chunks.length,
      text: doc.text.slice(start, end),
      charStart: start,
      charEnd: end,
    });
    if (end === doc.text.length) break;
  }
  return chunks;
}
```

Each chunk is a 1,500-character window. The next one starts 1,300 characters later (`size - overlap`), so consecutive chunks share 200 characters. That overlap is cheap insurance: if a useful sentence gets cut in half by a boundary, the neighbouring chunk still contains it.

`Math.min` handles the last window, which is usually shorter than 1,500 characters. The `break` matters too — without it the loop would run one extra time and produce an empty chunk starting exactly at the end of the text.

## Step 3: Map a chunk back to pages

```ts
// src/chunking/find-page-for-chunk.ts
const touched = pages.filter(
  (p) => p.charStart < chunk.charEnd && p.charEnd > chunk.charStart,
);

if (!touched.length) return null;

return {
  pageStart: touched[0]!.pageNumber,
  pageEnd: touched[touched.length - 1]!.pageNumber,
};
```

This uses the `pageSpan` array from Episode 2. Any page whose character range overlaps the chunk counts, and the result is a page range rather than a single number. For `.txt` files there are no pages, so it returns `null`.

## Step 4: Wire it into the entry point

`index.ts` now runs the real path: upload the PDF, extract the text, chunk it, then embed every chunk. The old twenty-sentence demo is commented out. Embedding each chunk reuses the same `generateEmbedding()` from Episode 1, so the retrieval machinery from that episode can eventually be pointed at these vectors instead of the toy corpus.

## What it actually prints

Running `bun index.ts` (paths, text and vectors trimmed to keep this readable):

```text
chunks.length: 13

chunk[0]: {
  index: 0, charStart: 0, charEnd: 1500,
  text: "Unit 1 – Introduction to Software Engineering\n\n\n\nWhat is Software? Software is: (1) instructions (computer programs) that when executed provide desired features…"
}

chunk[1]: {
  index: 1, charStart: 1300, charEnd: 2800,
  text: "engineering is concerned with costeffective software development.\n\nSoftware products Category by Packaging  Generic products  Stand-alone systems that are mar…"
}

page for chunk[0]: { pageStart: 1, pageEnd: 7 }
page for chunk[1]: { pageStart: 6, pageEnd: 8 }

embedded chunks: 13
first embedding: {
  dimensions: 1024,
  firstFive: [-0.03523711, -0.08176377, -0.01214483, -0.02976338, -0.0037418],
}
```

You can see the overlap directly: chunk 0 ends at 1,500 and chunk 1 starts at 1,300. Sixteen thousand characters became 13 chunks, and each one came back as a 1,024-dimensional vector.

The page ranges are wider than I expected — a 1,500-character chunk covers seven pages of slide notes. That's a hint that fixed character counts and slide boundaries don't line up particularly well, which is something I'll want to measure when retrieval results come back.

## Where this leaves us

The pipeline now produces embed-ready passages with stable offsets and page provenance. That's the main achievement of this commit: the document can finally flow all the way from a PDF on disk to a list of vectors.

It's still rough. Fixed windows cut sentences and headings in half. The overlap means we store repeated text — 13 vectors instead of 11. `findPageForChunk()` exists but isn't attached to the chunks or the search results yet, so the page numbers above come from calling it separately. Nothing is persisted, so every run re-uploads, re-extracts and re-embeds. There's also a stray call in `index.ts` that creates an extractor and throws it away; harmless, but it should go. Most importantly, there's still no search over these chunk vectors and no answer generation.

Next: put these embeddings somewhere queryable and actually ask a question of my course notes.
