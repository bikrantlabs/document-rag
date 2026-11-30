# Episode 3 — Cutting text into chunks

*Commit `d23c498` · 28 Nov 2026 · [Episode 2](./episode-2.md)*

Unit 1 came out of the extractor as about 16,000 characters. One vector for all of that won't tell me which part of the document matched a question. This commit cuts it into 1,500-character pieces.

## The chunk type

```ts
// src/chunking/chunkers/chunking.interface.ts
export type Chunk = {
  index: number;
  text: string;
  charStart: number;
  charEnd: number;
  metadata?: Record<string, unknown>;
};

export interface Chunking {
  chunk(doc: ParsedDocument): Chunk[];
}
```

The offsets point into the cleaned text from the last commit, not into the PDF. `metadata` is left open for whatever a future chunking strategy needs to store.

## Fixed-size chunking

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

A chunk is 1,500 characters. The next one starts 1,300 characters later, so neighbours share 200 characters. That way a sentence landing on a boundary still shows up whole in one of them.

`Math.min` handles the short last chunk. The `break` stops the loop from adding an empty chunk once `start` reaches the end of the text.

## Finding the page again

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

This uses the page spans from Episode 2. Any page whose range overlaps the chunk counts, so the result is a range. For a `.txt` file there are no pages, and it returns `null`.

## Running it

`index.ts` now uploads the PDF, extracts the text, chunks it, and embeds each chunk. It prints the full chunk array and the full embedding array. Below I've pulled out the first two chunks and the length and first five numbers of the first embedding.

```text
chunks.length: 13

chunks[0]: {
  index: 0, charStart: 0, charEnd: 1500,
  text: "Unit 1 – Introduction to Software Engineering\n\n\n\nWhat is Software? Software is: (1) instructions (computer programs) that when executed provide desired features…"
}

chunks[1]: {
  index: 1, charStart: 1300, charEnd: 2800,
  text: "engineering is concerned with costeffective software development.\n\nSoftware products Category by Packaging  Generic products  Stand-alone systems that are mar…"
}

chunkWithEmbeddings[0].embedding.length: 1024
chunkWithEmbeddings[0].embedding.slice(0, 5):
  [-0.03523711, -0.08176377, -0.01214483, -0.02976338, -0.0037418]
```

The `chunkWithEmbeddings` values above are from slicing the real array, not from a separate log line. The page lookups below are from calling `findPageForChunk()` on my own; `index.ts` doesn't print them yet:

```text
findPageForChunk(chunks[0], res.pageSpan): { pageStart: 1, pageEnd: 7 }
findPageForChunk(chunks[1], res.pageSpan): { pageStart: 6, pageEnd: 8 }
```

Sixteen thousand characters became 13 chunks, each with a 1,024-number vector.

## What I noticed

Chunk 0 ends at 1,500 and chunk 1 starts at 1,300, so 200 characters appear twice. That's the overlap doing its job.

A 1,500-character chunk covers seven pages of these slides. Character windows and slide boundaries clearly don't line up well, which is worth remembering once I start looking at retrieval results.

## What's still open

The windows cut through sentences and headings. The overlap means 13 vectors instead of 11. `findPageForChunk()` isn't attached to the chunks yet, nothing is saved between runs, and `index.ts` still has a stray factory call that creates an extractor and throws it away.

There's also no search over these vectors and no answer generation. That's the next part.
