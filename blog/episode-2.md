# Episode 2 — Reading PDFs

*Commit `ef0fdbe` · 28 Nov 2026 · [Episode 1](./episode-1.md) · [Next: Episode 3](./episode-3.md)*

Last commit used sentences I typed myself. This one starts using my actual course notes: eight PDFs from a Software Engineering class.

The work here is plain plumbing. Put a file somewhere stable, work out what kind of file it is, and get text out of it.

## Where documents go

```ts
// src/config/paths.ts
export const APP_PATH = path.join(os.homedir(), ".document-rag");
export const DOCUMENT_PATH = path.join(APP_PATH, "documents");
```

Files live outside the repo. I don't want the project folder to grow every time I add a PDF.

## Uploading a file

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

Only `.pdf` and `.txt` are allowed for now. I copy the file into storage instead of keeping the original path, so the pipeline works with a fixed snapshot even if I move or delete the source later. The UUID prefix means two files with the same name don't overwrite each other.

## Choosing an extractor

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

The type comes from the file extension. `MARKDOWN` and `DOCX` exist in the type union but don't have extractors yet. Adding one later means a new class and one more `case`.

## Cleaning up the text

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

PDF text arrives page by page with odd line breaks. This joins words split across lines, turns hard wraps inside a paragraph into spaces, and collapses extra blank lines. `example.ts` keeps one raw page around so I can see what came out before I decide how to cut it up.

## Remembering page positions

```ts
// src/ingestion/extractors/pdf-extractor.ts
const pageSpan = pages.map((rawPage, i): PageSpan => {
  if (i > 0) mergedText += "\n\n";

  const charStart = mergedText.length;
  mergedText += normalizeText(rawPage);

  return {
    pageNumber: i + 1,
    charStart,
    charEnd: mergedText.length,
  };
});
```

As the pages are joined, each one records where it starts and ends in the merged string. Later, a piece of text can point back to a page instead of just floating somewhere in the document.

## Running it

`uploadDocument()` and `textExtractor.process()` give this. I've cut the long text and the middle of the page list to keep the post readable:

```text
document: {
  type: "PDF",
  destinationPath: "/Users/bikrant/.document-rag/documents/<uuid>-Unit 1 - Introduction to Software Engineering.pdf",
}

{
  text: "Unit 1 – Introduction to Software Engineering\n\n\n\nWhat is Software? Software is: (1) instructions ... (3) documentation that describes the operatio… [16,369 characters total]",
  totalPages: 30,
  pageSpan: [
    { pageNumber: 1, charStart: 0, charEnd: 45 },
    { pageNumber: 2, charStart: 47, charEnd: 47 },
    { pageNumber: 3, charStart: 49, charEnd: 599 },
    … 26 more spans …,
    { pageNumber: 30, charStart: 16143, charEnd: 16369 },
  ],
}
```

The object has the three fields from `ParsedDocument`: `text`, `totalPages`, and `pageSpan`. The character count is just `res.text.length`, which I measured while checking the run; it isn't a field on the object.

Page 2 came back empty, so its start and end are the same. That happens with slide-style PDFs, and the span shows it instead of pretending the page had text.

## What's here

The project can now take a real file and return cleaned text with page positions. `index.ts` still runs the sentence demo first, then uploads Unit 1 and prints the parsed result. The two halves aren't connected yet.

Nothing here is chunked or embedded. That's next.
