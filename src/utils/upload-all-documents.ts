import fs from "node:fs/promises";
import path from "node:path";
import { uploadService } from "../upload.service";

const DOCUMENTS_DIR = path.resolve(process.cwd(), "documents");

export async function uploadAllDocuments(projectId: string) {
  const files = await fs.readdir(DOCUMENTS_DIR, {
    withFileTypes: true,
  });

  const documents = files.filter(
    (file) => file.isFile() && !file.name.startsWith("."),
  );

  for (const document of documents) {
    const filePath = path.join(DOCUMENTS_DIR, document.name);

    await uploadService.upload({ sourcePath: filePath, projectId });
  }
}
