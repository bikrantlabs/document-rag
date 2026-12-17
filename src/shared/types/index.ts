export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export type PaginatedOptions = {
  limit?: number;
  offset?: number;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
};

export type RetrievedContext = {
  chunkId: string;
  documentId: string;
  documentName: string;
  pageStart: number | undefined;
  pageEnd: number | undefined;
  content: string;
};

export type Source = RetrievedContext & {
  ref: string;
};
