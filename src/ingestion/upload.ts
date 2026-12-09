import { basename, extname, join } from "node:path";
import { mkdir } from "node:fs/promises";
import type { Document } from "./types";
import { getDocumentTypeFromExtension } from "./get-document-type";
import { DOCUMENT_PATH } from "../config/paths";
import { documentRepo } from "../repository/document.repo";
import { hashFile } from "../utils/hash-file";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".txt"]);

// Accept the document and save it in our storage.
export async function uploadDocument(
  sourcePath: string,
  hash: string,
): Promise<Document> {
  const extension = extname(sourcePath).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(extension)) {
    throw new Error(
      `Unsupported file type "${extension}". Only .pdf and .txt are allowed.`,
    );
  }

  const documentType = getDocumentTypeFromExtension(extension);

  const source = Bun.file(sourcePath);

  if (!(await source.exists())) {
    throw new Error(`File not found: ${sourcePath}`);
  }

  await mkdir(DOCUMENT_PATH, { recursive: true });

  // Unique prefix so two uploads with the same file name don't overwrite each other.
  const originalName = basename(sourcePath);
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
