export const MINIMUM_SIMILARITY_VALUE = 0.4; // minimum threshold to accept the similarity.
export const TOP_N = 20; // Return top n result from search

/**
 * While inserting chunks into database at once, use specified batch size.
 * If a large document generated 1000 chunks, instead of inserting 1000 chunks at once, convert into batches and do
 * bulk insert.
 * Used by: `chunk.repo.ts:createMany`.
 */
export const BATCH_CHUNKS_INSERT_SIZE = 500;
