import type { DocumentType } from "../types";
import { PdfExtractor } from "./pdf-extractor";
import type { TextExtractor } from "./text-extractor.interface";
import { TxtExtractor } from "./txt-extractor";

export class TextExtractorFactory {
  static create(documentType: DocumentType): TextExtractor {
    switch (documentType) {
      case "PDF":
        return new PdfExtractor();
      case "TXT":
        return new TxtExtractor();
      default:
        throw new Error(
          `Extractor for the type ${documentType} not implemented yet.`,
        );
    }
  }
}
