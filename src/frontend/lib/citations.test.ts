import { describe, expect, test } from "bun:test";
import {
  getCitedSources,
  linkCitationRefs,
} from "@/frontend/lib/citations";
import type { Source } from "@/src/shared/types";

function makeSource(ref: string): Source {
  return {
    ref,
    chunkId: `chunk-${ref}`,
    documentId: `document-${ref}`,
    documentName: `Document ${ref}.pdf`,
    pageStart: 1,
    pageEnd: 2,
    content: `Excerpt for ${ref}`,
  };
}

const sources = [makeSource("S1"), makeSource("S2")];

describe("citation parsing", () => {
  test("links ASCII bracket citations", () => {
    expect(linkCitationRefs("Claim [S1] and [S2].", sources)).toBe(
      "Claim [S1](#source-S1) and [S2](#source-S2).",
    );
  });

  test("links full-width bracket citations produced by the model", () => {
    expect(linkCitationRefs("Claim 【S1】 and 【S2】.", sources)).toBe(
      "Claim [S1](#source-S1) and [S2](#source-S2).",
    );
  });

  test("finds cited sources written with full-width brackets", () => {
    expect(
      getCitedSources("Claim 【S1】 and 【S2】.", sources).map((s) => s.ref),
    ).toEqual(["S1", "S2"]);
  });

  test("leaves unknown refs and code spans untouched", () => {
    const markdown = "Text 【S1】 `【S2】` 【S9】";
    expect(linkCitationRefs(markdown, sources)).toBe(
      "Text [S1](#source-S1) `【S2】` 【S9】",
    );
    expect(getCitedSources(markdown, sources).map((s) => s.ref)).toEqual([
      "S1",
    ]);
  });
});
