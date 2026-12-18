import type { DocumentType } from "./types";
import { isSupportedDocumentType } from "./extractors/text-extractor.factory";

// Supported upload extensions. A type is only usable when the text extractor
// factory has an adapter for it.
export const SUPPORTED_EXTENSION_TYPES = {
  ".pdf": "PDF",
  ".txt": "TXT",
} as const satisfies Record<string, DocumentType>;

export function getSupportedDocumentTypeFromExtension(
  extension: string,
): DocumentType | null {
  const type =
    SUPPORTED_EXTENSION_TYPES[
      extension.toLowerCase() as keyof typeof SUPPORTED_EXTENSION_TYPES
    ];
  if (!type) return null;
  return isSupportedDocumentType(type) ? type : null;
}

export function getDocumentTypeFromExtension(extension: string): DocumentType {
  return getSupportedDocumentTypeFromExtension(extension) ?? "OTHER";
}
