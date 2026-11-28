import type { ParsedDocument } from "../../ingestion/extractors/text-extractor.interface";

export type Chunk = {
  index: number; // order within the document: 0, 1, 2...
  text: string;
  charStart: number; // offsets into ParsedDocument.text
  charEnd: number;
  metadata?: Record<string, unknown>; // chunking-algorithm-specific extra metadata.
};

export interface Chunking {
  chunk(doc: ParsedDocument): Chunk[];
}
