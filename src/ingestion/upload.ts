import { basename, extname, join } from "node:path";
import { mkdir } from "node:fs/promises";
import type { Document } from "./types";
import { getSupportedDocumentTypeFromExtension } from "./get-document-type";
import { DOCUMENT_PATH } from "../config/paths";

// Accept the document and save it in our storage.
export async function uploadDocument(
  sourcePath: string,
  hash: string,
  displayName?: string,
): Promise<Document> {
  const originalName = basename(displayName ?? sourcePath);
  const extension = extname(originalName).toLowerCase();

  const documentType = getSupportedDocumentTypeFromExtension(extension);

  if (!documentType) {
    throw new Error(
      `Unsupported file type "${extension}". Only supported document types are allowed.`,
    );
  }

  const source = Bun.file(sourcePath);

  if (!(await source.exists())) {
    throw new Error(`File not found: ${sourcePath}`);
  }

  await mkdir(DOCUMENT_PATH, { recursive: true });

  // Unique prefix so two uploads with the same file name don't overwrite each other.
  const documentName = `${crypto.randomUUID()}-${originalName}`;
  const destinationPath = join(DOCUMENT_PATH, documentName);

  await Bun.write(destinationPath, source);

  const document: Document = {
    name: documentName,
    displayName: originalName,
    hash,
    destinationPath,
    type: documentType,
  };

  //  We do not store the document immediately in db, we do it in transaction with chunks, so both documents and
  // it's chunks are saved together.

  return document;
}
