export type DocumentType = "PDF" | "TXT" | "MARKDOWN" | "DOCX" | "OTHER";
export type Document = {
  name: string;
  displayName: string;
  type: DocumentType;
  hash: string;
  destinationPath: string;
};

export interface TextExtractor {
  extract(document: Document): string;
}
