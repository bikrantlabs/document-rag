# Episode 2: Getting text out of real documents

*Commit `ef0fdbe` · 28 Nov 2026* · [Previous: Episode 1](./episode-1.md)

Last time I proved the retrieval loop with twenty sentences I typed myself. It worked, but it wasn't a document RAG system — it was a demo with training wheels. This commit swaps the imagined corpus for something real: eight PDF notes from my Software Engineering course, plus the front half of the pipeline that takes a file, stores it, works out what kind of file it is, and pulls usable text out of it.

## Step 1: Real input files

The `documents/` folder now holds the eight course units — intro, process models, project management, requirements, design, testing, metrics, and trends. I'm using my own notes rather than a downloaded dataset because I actually care about the questions I'll ask them later, which makes it much easier to judge whether retrieval is any good.

## Step 2: A place to keep uploads

`src/config/paths.ts` defines a dedicated directory under the home folder:

```ts
export const APP_PATH = path.join(os.homedir(), ".document-rag");
export const DOCUMENT_PATH = path.join(APP_PATH, "documents");
```

Keeping documents outside the repo matters. The source files shouldn't grow with every PDF I throw at the system, and eventually uploads should work no matter where the original file lives on disk.

## Step 3: Upload a file

```ts
// src/ingestion/upload.ts
const extension = extname(sourcePath).toLowerCase();
if (!ALLOWED_EXTENSIONS.has(extension)) {
  throw new Error(`Unsupported file type "${extension}"...`);
}

const source = Bun.file(sourcePath);
if (!(await source.exists())) {
  throw new Error(`File not found: ${sourcePath}`);
}

await mkdir(DOCUMENT_PATH, { recursive: true });

const destinationPath = join(
  DOCUMENT_PATH,
  `${crypto.randomUUID()}-${basename(sourcePath)}`,
);

await Bun.write(destinationPath, source);
return { type: getDocumentTypeFromExtension(extension), destinationPath };
```

Only `.pdf` and `.txt` are accepted for now. The upload function copies the file into the storage directory under a random UUID prefix, so two files called `Unit 1.pdf` don't silently overwrite each other. It returns a small `Document` object with the type and the stored path, which is all the rest of the pipeline needs to know.

## Step 4: Pick the right extractor

A tiny helper maps the file extension to a type (`PDF`, `TXT`, `MARKDOWN`, `DOCX`, or `OTHER`), and a factory turns that type into an extractor:

```ts
// src/ingestion/extractors/text-extractor.factory.ts
switch (documentType) {
  case "PDF":
    return new PdfExtractor();
  case "TXT":
    return new TxtExtractor();
  default:
    throw new Error(`Extractor for the type ${documentType} not implemented yet.`);
}
```

This is the seam I care about. When DOCX or Markdown support arrives, it should be a new class and one new `case`, not changes scattered through the pipeline. `ExtractText` is a thin wrapper around the chosen extractor with a `setTextExtractor()` method if I need to swap it later.

## Step 5: Extract and clean the text

PDFs don't hand back clean prose. `unpdf` gives us an array of pages, and a normalizer cleans up the common artefacts:

```ts
// src/utils/normalize-text.ts
return raw
  .replace(/\r\n/g, "\n")
  .replace(/-\n(?=\w)/g, "")          // re-join hyphenated words
  .replace(/(?<!\n)\n(?!\n)/g, " ")  // single newline -> space
  .replace(/[ \t]+/g, " ")
  .replace(/\n{3,}/g, "\n\n")
  .trim();
```

A word broken across two lines becomes one word again, hard wraps inside a paragraph become spaces, and extra blank lines are collapsed. `example.ts` keeps one raw page of extracted text around so I can see exactly what the extractor is producing before deciding how to chunk it. It's not pretty — bullet glyphs and run-together words are still there — but it's a starting point.

## Step 6: Remember where each page went

The PDF extractor merges the pages into one string with a blank line between them. As it does that, it records the character range of each page:

```ts
return {
  pageNumber: i + 1,
  charStart,
  charEnd: mergedText.length,
};
```

The point is provenance. Once I cut this text into chunks, I want to be able to say "this chunk came from page 4" instead of just "somewhere in the document". That will matter when I start showing sources alongside answers.

## What it actually prints

Running that upload-and-extract snippet against Unit 1 gives this (path shortened, text truncated):

```text
document: {
  type: "PDF",
  destinationPath: "/Users/bikrant/.document-rag/documents/<uuid>-Unit 1 - Introduction to Software Engineering.pdf",
}

parsed: {
  totalPages: 30,
  textLength: 16369,
  textStart: "Unit 1 – Introduction to Software Engineering\n\n\n\nWhat is Software? Software is: (1) instructions (computer programs) that when executed provide desired features, function, and performance; (2) data structures that enable the programs to adequately manipulate information and (3) documentation that describes the operatio…",
  pageSpan: [
    { pageNumber: 1, charStart: 0, charEnd: 45 },
    { pageNumber: 2, charStart: 47, charEnd: 47 },
    { pageNumber: 3, charStart: 49, charEnd: 599 },
    ...
  ],
  lastPageSpan: [{ pageNumber: 30, charStart: 16143, charEnd: 16369 }],
}
```

Thirty pages become roughly sixteen thousand characters of text. One detail worth noticing: page 2 has `charStart === charEnd`, so it contributed no text at all. Not every page in a slide-style PDF has anything to extract, and the page spans are honest about that.

## Where this leaves us

This commit turns the project from "a search demo with typed strings" into something with an ingestion path: copy the document in, identify its type, extract the text, clean it up, and keep a map back to the pages. The entry point still runs the old similarity demo first, then uploads Unit 1 and prints the parsed result, so the two halves aren't connected yet. That's intentional — I want to look at the raw output before I decide how to slice it.

Still missing: chunking, embeddings for the course notes, a vector store, and of course a model that answers questions. `MARKDOWN` and `DOCX` are declared but have no extractor, and the page spans aren't used by anything yet.

Next up: turn one long extracted string into chunks that are small enough to embed and meaningful enough to retrieve. Continued in [Episode 3](./episode-3.md).
