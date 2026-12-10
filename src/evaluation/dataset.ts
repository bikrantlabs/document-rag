import path from "node:path";

export type SciFactCorpusDocument = {
  corpusId: string;
  title: string | null;
  text: string;
};

export type SciFactQuery = {
  queryId: string;
  text: string;
};

/** queryId -> (corpus document id -> relevance score). Only positive scores are kept. */
export type Qrels = Map<string, Map<string, number>>;

export type ScifactSplit = "test" | "train";

const PROJECT_ROOT = path.resolve(import.meta.dir, "../..");

/** `dataset/scifact` by default. Override with `SCIFACT_DIR` when running elsewhere. */
export const DEFAULT_SCIFACT_DIR =
  process.env.SCIFACT_DIR ?? path.join(PROJECT_ROOT, "dataset", "scifact");

async function readLines(filePath: string): Promise<string[]> {
  const file = Bun.file(filePath);
  if (!(await file.exists())) {
    throw new Error(`Dataset file not found: ${filePath}`);
  }

  return (await file.text())
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
}

export async function loadScifactCorpus(
  datasetDir = DEFAULT_SCIFACT_DIR,
): Promise<SciFactCorpusDocument[]> {
  const lines = await readLines(path.join(datasetDir, "corpus.jsonl"));

  return lines.map((line, index) => {
    const raw = JSON.parse(line) as {
      _id?: unknown;
      title?: unknown;
      text?: unknown;
    };

    if (typeof raw._id !== "string" || typeof raw.text !== "string") {
      throw new Error(
        `Invalid SciFact corpus row at line ${index + 1}: expected _id and text strings.`,
      );
    }

    return {
      corpusId: raw._id,
      title: typeof raw.title === "string" ? raw.title : null,
      text: raw.text,
    };
  });
}

export async function loadScifactQueries(
  datasetDir = DEFAULT_SCIFACT_DIR,
): Promise<SciFactQuery[]> {
  const lines = await readLines(path.join(datasetDir, "queries.jsonl"));

  return lines.map((line, index) => {
    const raw = JSON.parse(line) as { _id?: unknown; text?: unknown };

    if (typeof raw._id !== "string" || typeof raw.text !== "string") {
      throw new Error(
        `Invalid SciFact query row at line ${index + 1}: expected _id and text strings.`,
      );
    }

    return { queryId: raw._id, text: raw.text };
  });
}

export async function loadScifactQrels(
  datasetDir = DEFAULT_SCIFACT_DIR,
  split: ScifactSplit = "test",
): Promise<Qrels> {
  const lines = await readLines(path.join(datasetDir, "qrels", `${split}.tsv`));
  const [header, ...rows] = lines;

  if (!header) return new Map();

  const columns = header.split("\t").map((column) => column.trim());
  const queryIdIndex = columns.indexOf("query-id");
  const corpusIdIndex = columns.indexOf("corpus-id");
  const scoreIndex = columns.indexOf("score");

  if (queryIdIndex === -1 || corpusIdIndex === -1 || scoreIndex === -1) {
    throw new Error(
      `Invalid qrels header in ${split}.tsv: expected query-id, corpus-id and score columns.`,
    );
  }

  const qrels: Qrels = new Map();

  for (const row of rows) {
    const cells = row.split("\t");
    const queryId = cells[queryIdIndex]?.trim();
    const corpusId = cells[corpusIdIndex]?.trim();
    const score = Number.parseFloat(cells[scoreIndex]?.trim() ?? "");

    if (!queryId || !corpusId || !Number.isFinite(score) || score <= 0) {
      continue;
    }

    const relevant = qrels.get(queryId) ?? new Map<string, number>();
    relevant.set(corpusId, score);
    qrels.set(queryId, relevant);
  }

  return qrels;
}

/**
 * Loads the whole SciFact dataset. Queries without any qrels entry are dropped,
 * because they cannot contribute to the reported metrics.
 */
export async function loadScifactDataset(
  options: { datasetDir?: string; split?: ScifactSplit } = {},
) {
  const datasetDir = options.datasetDir ?? DEFAULT_SCIFACT_DIR;
  const split = options.split ?? "test";

  const [corpus, queries, qrels] = await Promise.all([
    loadScifactCorpus(datasetDir),
    loadScifactQueries(datasetDir),
    loadScifactQrels(datasetDir, split),
  ]);

  return {
    corpus,
    queries: queries.filter((query) => qrels.has(query.queryId)),
    qrels,
    split,
  };
}
