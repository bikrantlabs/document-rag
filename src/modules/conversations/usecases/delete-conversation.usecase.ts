import { withTransaction } from "../../../lib/db";
import {
  deleteOrphanDocuments,
  removeDocumentFiles,
} from "../../documents/cleanup-orphans";
import { conversationRepo } from "../conversation.repo";
import { ConversationNotFoundError } from "../types";

export async function deleteConversationUseCase(id: string): Promise<void> {
  const storagePaths = await withTransaction(async (trx) => {
    const candidateDocumentIds =
      await conversationRepo.findDocumentIdsForDeletion(id, trx);

    const deleted = await conversationRepo.delete(id, trx);
    if (!deleted) throw new ConversationNotFoundError(id);

    return deleteOrphanDocuments(candidateDocumentIds, trx);
  });

  await removeDocumentFiles(storagePaths);
}
