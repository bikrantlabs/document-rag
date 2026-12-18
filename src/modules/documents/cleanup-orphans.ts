import { rm } from "node:fs/promises";
import type { Trx } from "../../lib/db";
import { documentRepo } from "../../repository/document.repo";

/**
 * Deletes documents that are no longer linked to any project or conversation.
 * Returns the storage paths that should be removed after the transaction
 * commits.
 */
export async function deleteOrphanDocuments(
  candidateDocumentIds: string[],
  trx: Trx,
): Promise<string[]> {
  return documentRepo.deleteOrphanDocuments(candidateDocumentIds, trx);
}

/** Best-effort file cleanup for documents whose DB rows were deleted. */
export async function removeDocumentFiles(storagePaths: string[]): Promise<void> {
  await Promise.all(
    storagePaths.map((storagePath) =>
      rm(storagePath, { force: true }).catch(() => {}),
    ),
  );
}
