import type { Knex } from "knex";
import type { Document, DocumentType } from "../ingestion/types";
import { getDb, type Trx } from "../lib/db";

export type DocumentRow = {
  id: string;
  name: string;
  display_name: string;
  hash: string;
  storage_path: string;
  mime_type: string | null;
  created_at: Date;
};

export type StoredDocument = Document & {
  id: string;
};

export type DocumentListItem = {
  id: string;
  name: string;
  displayName: string;
  mimeType: DocumentType | null;
  createdAt: Date;
};

const toDocument = (row: DocumentRow): StoredDocument => ({
  id: row.id,
  name: row.name,
  displayName: row.display_name,
  hash: row.hash,
  destinationPath: row.storage_path,
  type: row.mime_type as DocumentType,
});

const toListItem = (row: DocumentRow): DocumentListItem => ({
  id: row.id,
  name: row.name,
  displayName: row.display_name,
  mimeType: row.mime_type as DocumentType | null,
  createdAt: row.created_at,
});

const documentRepo = {
  create: async (
    doc: Document,
    trx: Trx,
  ): Promise<Document & { id: string }> => {
    const [data] = await trx("documents")
      .insert({
        name: doc.name,
        display_name: doc.displayName,
        mime_type: doc.type,
        hash: doc.hash,
        storage_path: doc.destinationPath,
      })
      .returning("*");
    if (!data) {
      throw new Error(
        "Failed to insert the document in database, No rows returned!",
      );
    }
    return {
      id: data.id,
      name: data.name,
      displayName: data.display_name,
      hash: data.hash,
      destinationPath: data.storage_path,
      type: data.mime_type,
    };
  },
  findByHash: async (hash: string): Promise<StoredDocument | null> => {
    const row = await getDb()<DocumentRow>("documents")
      .where({ hash })
      .first();
    return row ? toDocument(row) : null;
  },
  findUniqueByHash: async (hash: string): Promise<{ id: string } | null> => {
    const document = await documentRepo.findByHash(hash);
    return document ? { id: document.id } : null;
  },
  linkToProject: async (
    projectId: string,
    documentId: string,
    trx?: Trx | Knex,
  ): Promise<void> => {
    await (trx ?? getDb())("project_documents")
      .insert({ project_id: projectId, document_id: documentId })
      .onConflict(["project_id", "document_id"])
      .ignore();
  },
  linkToConversation: async (
    conversationId: string,
    documentId: string,
    trx?: Trx | Knex,
  ): Promise<void> => {
    await (trx ?? getDb())("conversation_documents")
      .insert({ conversation_id: conversationId, document_id: documentId })
      .onConflict(["conversation_id", "document_id"])
      .ignore();
  },
  findIdsByProject: async (projectId: string): Promise<string[]> => {
    const rows = await getDb()("project_documents")
      .select("document_id")
      .where({ project_id: projectId });
    return rows.map((row: { document_id: string }) => row.document_id);
  },
  findIdsByConversation: async (conversationId: string): Promise<string[]> => {
    const rows = await getDb()("conversation_documents")
      .select("document_id")
      .where({ conversation_id: conversationId });
    return rows.map((row: { document_id: string }) => row.document_id);
  },
  findIdsByProjectAndConversation: async (
    projectId: string,
    conversationId: string,
  ): Promise<string[]> => {
    const result = await getDb().raw(
      `
      SELECT document_id FROM project_documents WHERE project_id = ?
      UNION
      SELECT document_id FROM conversation_documents WHERE conversation_id = ?
      `,
      [projectId, conversationId],
    );
    return result.rows.map((row: { document_id: string }) => row.document_id);
  },
  listByProject: async (projectId: string): Promise<DocumentListItem[]> => {
    const rows = await getDb()<DocumentRow>("documents as d")
      .join("project_documents as pd", "pd.document_id", "d.id")
      .where("pd.project_id", projectId)
      .select(
        "d.id",
        "d.name",
        "d.display_name",
        "d.hash",
        "d.storage_path",
        "d.mime_type",
        "d.created_at",
      )
      .orderBy("d.created_at", "desc")
      .orderBy("d.id", "desc");
    return rows.map(toListItem);
  },
  listByConversation: async (
    conversationId: string,
  ): Promise<DocumentListItem[]> => {
    const rows = await getDb()<DocumentRow>("documents as d")
      .join(
        "conversation_documents as cd",
        "cd.document_id",
        "d.id",
      )
      .where("cd.conversation_id", conversationId)
      .select(
        "d.id",
        "d.name",
        "d.display_name",
        "d.hash",
        "d.storage_path",
        "d.mime_type",
        "d.created_at",
      )
      .orderBy("d.created_at", "desc")
      .orderBy("d.id", "desc");
    return rows.map(toListItem);
  },
  unlinkFromProject: async (
    projectId: string,
    documentId: string,
    trx: Trx,
  ): Promise<boolean> => {
    const count = await trx("project_documents")
      .where({ project_id: projectId, document_id: documentId })
      .delete();
    return count > 0;
  },
  unlinkFromConversation: async (
    conversationId: string,
    documentId: string,
    trx: Trx,
  ): Promise<boolean> => {
    const count = await trx("conversation_documents")
      .where({ conversation_id: conversationId, document_id: documentId })
      .delete();
    return count > 0;
  },
  deleteOrphanDocuments: async (
    documentIds: string[],
    trx: Trx,
  ): Promise<string[]> => {
    if (documentIds.length === 0) return [];

    const result = await trx.raw(
      `
      DELETE FROM documents AS d
      WHERE d.id = ANY(?::uuid[])
        AND NOT EXISTS (
          SELECT 1 FROM project_documents AS pd WHERE pd.document_id = d.id
        )
        AND NOT EXISTS (
          SELECT 1 FROM conversation_documents AS cd WHERE cd.document_id = d.id
        )
      RETURNING d.storage_path
      `,
      [documentIds],
    );
    return result.rows.map(
      (row: { storage_path: string }) => row.storage_path,
    );
  },
};

export { documentRepo };
