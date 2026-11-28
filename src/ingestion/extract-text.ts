import type { TextExtractor } from "./extractors/text-extractor.interface";
import type { Document } from "./types";

export class ExtractText {
  private textExtractor: TextExtractor;

  constructor(extractor: TextExtractor) {
    this.textExtractor = extractor;
  }

  public setTextExtractor(extractor: TextExtractor) {
    this.textExtractor = extractor;
  }

  public async process(document: Document) {
    return await this.textExtractor.extract(document);
  }
}
