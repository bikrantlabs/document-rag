import type { DocumentType } from "../types";
import { PdfExtractor } from "./pdf-extractor";
import type { TextExtractor } from "./text-extractor.interface";
import { TxtExtractor } from "./txt-extractor";

const EXTRACTOR_FACTORIES: Partial<Record<DocumentType, () => TextExtractor>> =
  {
    PDF: () => new PdfExtractor(),
    TXT: () => new TxtExtractor(),
  };

export function isSupportedDocumentType(type: DocumentType): boolean {
  return type in EXTRACTOR_FACTORIES;
}

export class TextExtractorFactory {
  static create(documentType: DocumentType): TextExtractor {
    const createExtractor = EXTRACTOR_FACTORIES[documentType];
    if (!createExtractor) {
      throw new Error(
        `Extractor for the type ${documentType} not implemented yet.`,
      );
    }
    return createExtractor();
  }
}
