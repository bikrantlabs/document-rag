import { normalizeText } from "../../utils/normalize-text";
import type { Document } from "../types";
import type { ParsedDocument, TextExtractor } from "./text-extractor.interface";
import { readFile } from "node:fs/promises";

export class TxtExtractor implements TextExtractor {
  async extract(document: Document): Promise<ParsedDocument> {
    const text = await readFile(document.destinationPath, "utf8");
    return { text: normalizeText(text), totalPages: 1 };
  }
}
