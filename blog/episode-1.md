# Episode 1 — Embeddings and cosine similarity

*Commit `63300bd` · 28 Nov 2026 · [Next: Episode 2](./episode-2.md)*

I'm building a RAG pipeline one commit at a time. This first commit is small: a question, twenty sentences, and a way to find the closest one.

No PDFs. No database. No chatbot.

## The shape of it

```
sentences → vectors ─┐
                     ├─→ cosine similarity → threshold → top 5
question  → vector  ─┘
```

## Getting vectors

```ts
// src/generate-embedding.ts
const embeddingClient = new OpenAI({
  baseURL: "http://localhost:11234/v1",
  apiKey: "1234",
});

const EMBEDDING_MODEL = "mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ";

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await embeddingClient.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });
  if (!response.data[0]?.embedding) {
    throw new Error("Error calculating embedding for text: " + text);
  }
  return response.data[0].embedding;
}
```

That's the OpenAI SDK, but pointed at my own machine. I'll be embedding the same text over and over while I experiment, so I don't want a network call or a bill for it. The endpoint speaks the OpenAI format, so I can switch to a hosted model later with a one-line change.

## Twenty sentences I can check

```ts
// src/sentences.ts
export type Sentence = { id: number; text: string };
export type SentenceWithEmbeddings = Sentence & { embeddings: number[] };

{ id: 20, text: "Understanding Git branches, commits, and merge conflicts" }
```

The twenty sentences cover Docker, Postgres, JWT, Kubernetes, React, and so on. Sentence 20 is about Git merge conflicts because that's what I ask. When the result comes back, I know what the right answer looks like.

## The similarity math

```ts
// src/cosine-similarity.ts
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    throw new Error("Vectors must have equal, non-zero dimensions");
  }

  let dotProduct = 0, magnitudeA = 0, magnitudeB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i]! * b[i]!;
    magnitudeA += a[i]! ** 2;
    magnitudeB += b[i]! ** 2;
  }

  const denominator = Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB);
  if (denominator === 0) {
    throw new Error("Cannot calculate similarity for zero vectors");
  }
  return dotProduct / denominator;
}
```

The dot product gets bigger when two vectors point the same way. Dividing by both lengths removes the effect of size, so only direction counts. Without that, a model that outputs larger numbers would always look more similar.

The two checks catch mismatched vectors and zero vectors. Both are bugs, and both would quietly give me `NaN` otherwise.

## Keep the good ones

```ts
// src/constants.ts
export const MINIMUM_SIMILARITY_VALUE = 0.6;
export const TOP_N = 5;

// src/calculate-similarities.ts
if (similarity > MINIMUM_SIMILARITY_VALUE) {
  similarities.push({ id: sentence.id, text: sentence.text, value: similarity });
}
return similarities.sort((a, b) => b.value - a.value).splice(0, TOP_N);
```

Below 0.6 I don't call it a match. Being first isn't enough if the score is weak. Five is an arbitrary cap for now, but it keeps future prompts small.

## Running it

```ts
// index.ts
const question = "How to resolve merge conflicts in Git?";
// embed sentences + question, then:
console.log(calculateSimilarities(embeddedSentences, questionEmbedding));
```

```sh
bun install
bun run typecheck
bun index.ts
```

With the embedding server running:

```text
[
  {
    id: 20,
    text: "Understanding Git branches, commits, and merge conflicts",
    value: 0.8523532989343923,
  }
]
```

Only sentence 20 passed the threshold. The question never uses the exact wording from the corpus, so this is matching meaning, not words.

## What's here

A retrieval loop I can read from top to bottom. Embedding, scoring, and filtering each live in their own file, so I can change the corpus or the threshold without rewriting the rest.

Still to do: real documents, saved embeddings, and something that answers questions.
