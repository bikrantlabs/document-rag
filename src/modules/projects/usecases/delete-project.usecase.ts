import { withTransaction } from "../../../lib/db";
import {
  deleteOrphanDocuments,
  removeDocumentFiles,
} from "../../documents/cleanup-orphans";
import { projectRepo } from "../project.repo";
import { ProjectNotFoundError } from "../types";

export async function deleteProjectUseCase(id: string): Promise<void> {
  const storagePaths = await withTransaction(async (trx) => {
    const candidateDocumentIds =
      await projectRepo.findDocumentIdsForDeletion(id, trx);

    const deleted = await projectRepo.delete(id, trx);
    if (!deleted) throw new ProjectNotFoundError(id);

    return deleteOrphanDocuments(candidateDocumentIds, trx);
  });

  await removeDocumentFiles(storagePaths);
}
