import type { DocumentType } from "./types";

export function getDocumentTypeFromExtension(extension: string): DocumentType {
  if (extension === ".pdf") return "PDF";
  if (extension === ".txt") return "TXT";
  if (extension === ".md" || extension === ".mdx") return "MARKDOWN";
  return "OTHER";
}
