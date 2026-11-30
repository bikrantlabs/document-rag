import type { ParsedDocument } from "../../ingestion/extractors/text-extractor.interface";
import { findPageForChunk } from "../find-page-for-chunk";
import type { Chunk, Chunking } from "./chunking.interface";

export class FixedSizeChunker implements Chunking {
  readonly name = "fixed-size";

  constructor(
    private readonly size = 1500,
    private readonly overlap = 200,
  ) {}

  chunk(doc: ParsedDocument): Chunk[] {
    const chunks: Chunk[] = [];
    const step = this.size - this.overlap;

    for (let start = 0; start < doc.text.length; start += step) {
      const end = Math.min(start + this.size, doc.text.length);
      const chunk: Chunk = {
        index: chunks.length,
        text: doc.text.slice(start, end),
        charStart: start,
        charEnd: end,
      };
      chunks.push({ ...chunk, ...(findPageForChunk(chunk, doc.pageSpan) ?? {}) });
      if (end === doc.text.length) break;
    }
    return chunks;
  }
}
