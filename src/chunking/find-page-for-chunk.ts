import type { PageSpan } from "../ingestion/extractors/text-extractor.interface";
import type { Chunk } from "./chunkers/chunking.interface";

/**
 * Finds which pages does the specific retrieved chunk lies in the pdf or any page-based documents.
 */
export function findPageForChunk(chunk: Chunk, pages?: PageSpan[]) {
  if (!pages?.length) return null; // .txt files: no pages

  // Keep every page whose range overlaps the chunk's range
  const touched = pages.filter(
    (p) => p.charStart < chunk.charEnd && p.charEnd > chunk.charStart,
  );

  if (!touched.length) return null;

  return {
    pageStart: touched[0]!.pageNumber,
    pageEnd: touched[touched.length - 1]!.pageNumber,
  };
}
