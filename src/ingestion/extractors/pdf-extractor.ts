import { logger } from "../../lib/logger";
import { normalizeText } from "../../utils/normalize-text";
import type { Document } from "../types";
import type {
  PageSpan,
  ParsedDocument,
  TextExtractor,
} from "./text-extractor.interface";
import { readFile } from "node:fs/promises";
import { extractText, getDocumentProxy } from "unpdf";

export class PdfExtractor implements TextExtractor {
  async extract(document: Document): Promise<ParsedDocument | null> {
    const buffer = await readFile(document.destinationPath);

    const pdf = await getDocumentProxy(new Uint8Array(buffer));

    const { text, totalPages } = await extractText(pdf);
    const result = text.every((value) => value.trim() === "") ? null : text;
    if (!result) {
      return null;
    }
    const parsed = this.parseText(text);
    return parsed;
  }
  /**
   *
   * @param text
   */
  private parseText(pages: string[]): ParsedDocument {
    const PAGE_SEPARATOR = "\n\n";
    let mergedText = "";

    const pageSpan = pages.map((rawPage, i): PageSpan => {
      if (i > 0) mergedText += PAGE_SEPARATOR;

      const charStart = mergedText.length;
      mergedText += normalizeText(rawPage);

      return {
        pageNumber: i + 1,
        charStart,
        charEnd: mergedText.length,
      };
    });

    return {
      text: mergedText,
      totalPages: pages.length,
      pageSpan,
    };
  }
}
