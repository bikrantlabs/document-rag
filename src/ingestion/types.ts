export type DocumentType = "PDF" | "TXT" | "MARKDOWN" | "DOCX" | "OTHER";
export type Document = {
  type: DocumentType;
  destinationPath: string;
};

export interface TextExtractor {
  extract(document: Document): string;
}
