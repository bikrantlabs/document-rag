import { describe, expect, test } from "bun:test";
import {
  getSupportedDocumentTypeFromExtension,
  SUPPORTED_EXTENSION_TYPES,
} from "./get-document-type";
import { isSupportedDocumentType } from "./extractors/text-extractor.factory";

describe("getSupportedDocumentTypeFromExtension", () => {
  test("accepts PDF and TXT extensions", () => {
    expect(getSupportedDocumentTypeFromExtension(".pdf")).toBe("PDF");
    expect(getSupportedDocumentTypeFromExtension(".txt")).toBe("TXT");
  });

  test("matches extensions case-insensitively", () => {
    expect(getSupportedDocumentTypeFromExtension(".PDF")).toBe("PDF");
    expect(getSupportedDocumentTypeFromExtension(".TXT")).toBe("TXT");
  });

  test("rejects extensions without a document adapter", () => {
    for (const extension of [".md", ".mdx", ".docx", "", ".unknown"]) {
      expect(getSupportedDocumentTypeFromExtension(extension)).toBeNull();
    }
  });

  test("every supported extension maps to a type with an extractor", () => {
    for (const [extension, type] of Object.entries(
      SUPPORTED_EXTENSION_TYPES,
    )) {
      expect(getSupportedDocumentTypeFromExtension(extension)).toBe(type);
      expect(isSupportedDocumentType(type)).toBe(true);
    }
  });
});
