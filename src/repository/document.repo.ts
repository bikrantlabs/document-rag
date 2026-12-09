import type { Document } from "../ingestion/types";
import { getDb, type Trx } from "../lib/db";

export type DocumentRow = {
  id: string;
  name: string;
  display_name: string;
  hash: string;
  storage_path: string;
  mime_type: string;
  created_at: string;
};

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
      hash: doc.hash,
      destinationPath: data.storage_path,
      type: data.mime_type,
    };
  },
  findUniqueByHash: async (hash: string) => {
    const db = getDb();
    return db<DocumentRow>("documents").select("id").where({ hash }).first(); // { id: string } | undefined
  },
};

export { documentRepo };
