import { withTransaction } from "../../lib/db";
import { documentRepo } from "../../repository/document.repo";
import { deleteOrphanDocuments, removeDocumentFiles } from "./cleanup-orphans";

export type DocumentScope =
  | { projectId: string }
  | { conversationId: string };

/**
 * Removes a document link from a project or conversation. The document and its
 * file are only deleted when no other project or conversation still links it.
 * Returns false when the document was not linked to the given scope.
 */
export async function removeDocumentFromScopeUseCase(
  scope: DocumentScope,
  documentId: string,
): Promise<boolean> {
  const storagePaths = await withTransaction(async (trx) => {
    const unlinked =
      "projectId" in scope
        ? await documentRepo.unlinkFromProject(
            scope.projectId,
            documentId,
            trx,
          )
        : await documentRepo.unlinkFromConversation(
            scope.conversationId,
            documentId,
            trx,
          );

    if (!unlinked) return null;

    return deleteOrphanDocuments([documentId], trx);
  });

  if (storagePaths === null) return false;

  await removeDocumentFiles(storagePaths);
  return true;
}
