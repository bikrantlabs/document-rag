# SciFact evaluation

Runs the app's retrieval stack (full-text + vector + RRF + reranker) against the
SciFact corpus and reports standard IR metrics.

The evaluation owns two independent tables, `eval_documents` and `eval_chunks`.
It never reads or writes the app's `documents` / `document_chunks` tables, and
no migration is required.

## Run

```sh
# First run creates the tables, embeds the corpus, then evaluates.
# Later runs skip the already-embedded corpus and only run retrieval.
bun src/evaluation/index.ts
```

After changing the embedding model (or its vector dimension), re-embed once:

```sh
bun src/evaluation/reset.ts
```

`reset.ts` probes the new model's dimension, drops both eval tables, recreates
them, and re-ingests the whole corpus.

## Programmatic API

```ts
import { ingest } from "./src/evaluation/ingest";
import { retrieve } from "./src/evaluation/retrieve";
import { runEvaluation } from "./src/evaluation";

// Reads dataset/scifact/corpus.jsonl, embeds only documents not already stored.
const stats = await ingest();

// Same shape the app consumes, backed by the eval tables.
const chunks = await retrieve("a scientific claim", { topK: 10 });

// Tables + ingest + all queries + metrics.
const report = await runEvaluation({ limitQueries: 20 });
```

Relevant options:

- `retrieve()` defaults to the app's candidate/rerank settings and similarity
  floor (`MINIMUM_SIMILARITY_VALUE`).
- `runEvaluation()` raises the result limits to 100 so `Recall@100` and
  `MAP@100` are meaningful, and disables the app's similarity floor because
  short SciFact abstracts score around 0.3 with the default Qwen3 model.

## Reported metrics

- `nDCG@10`
- `Recall@10`, `Recall@100`
- `MRR@10`
- `MAP@100`
- `Precision@10`

Metrics are computed per query against `qrels/test.tsv`, then averaged.
Chunk results are collapsed to document level before scoring, because SciFact
qrels are document-level.
