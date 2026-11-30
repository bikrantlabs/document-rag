import type { Document } from "../types";

export type PageSpan = {
  pageNumber: number;
  charStart: number;
  charEnd: number;
};
export type ParsedDocument = {
  text: string;
  totalPages: number;
  pageSpan?: PageSpan[]; // Only available for multi-pages documents like pdfs, docx, etc.
};
export interface TextExtractor {
  extract(document: Document): Promise<ParsedDocument | null>;
}
