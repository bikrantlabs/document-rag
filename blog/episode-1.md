# Episode 1: Embeddings and cosine similarity

_Commit `63300bd` · 28 Nov 2026_

I'm building a RAG pipeline one commit at a time, and writing a short note after each part so I don't forget why I made the choices I made. This first commit is about the smallest thing that still deserves to be called "search by meaning": take a few sentences, turn them into vectors, and work out which one is closest to a question.

## What we're actually trying to do

If two sentences are about the same thing, a keyword search can still miss them. "Resolve a conflict after merging" and "Understanding Git branches, commits, and merge conflicts" share almost no words, but a human sees the connection immediately. An embedding model turns each sentence into a list of numbers so that sentences with similar meaning land near each other. Once that's done, finding the relevant sentence is just a matter of comparing lists of numbers.

That's the whole loop for now:

```
sentences → embeddings ─┐
                        ├─→ cosine similarity → sort → top N
question  → embedding  ─┘
```

## Step 1: Get embeddings from a local server

I use the OpenAI SDK, but I point it at my own machine:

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

I could have used the real API, but I'm going to be embedding a lot of text once the real documents arrive, and I didn't want every experiment to cost money or wait on the network. A small quantized model served locally is plenty for development, and since the endpoint speaks the same format, pointing this at a hosted model later is a one-line change.

## Step 2: A corpus I can check by eye

There's no document loading yet, so `src/sentences.ts` is just twenty sentences I typed myself. Most are ordinary software topics — Docker, PostgreSQL, JWT, Kubernetes, React — and one of them is about Git merge conflicts, because that's what I plan to ask.

```ts
export type Sentence = { id: number; text: string };
export type SentenceWithEmbeddings = Sentence & { embeddings: number[] };

{ id: 20, text: "Understanding Git branches, commits, and merge conflicts" }
```

Keeping the set small and known matters more than it sounds: when the ranking comes back, I can see immediately whether it's right.

## Step 3: Cosine similarity

```ts
// src/cosine-similarity.ts
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    throw new Error("Vectors must have equal, non-zero dimensions");
  }

  let dotProduct = 0,
    magnitudeA = 0,
    magnitudeB = 0;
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

The dot product measures how much two vectors point the same way. Dividing by their lengths cancels out size, so only direction counts. Without that division, a model that tends to output larger numbers would win every comparison even when the meaning is unrelated.

The two checks at the top are there because a mismatched pair of vectors is a bug, and a zero vector has no direction at all. Better to get an error than a quiet `NaN` somewhere in the results.

## Step 4: Keep the good matches

```ts
// src/calculate-similarities.ts
if (similarity > MINIMUM_SIMILARITY_VALUE) {
  similarities.push({
    id: sentence.id,
    text: sentence.text,
    value: similarity,
  });
}
return similarities.sort((a, b) => b.value - a.value).splice(0, TOP_N);
```

with `MINIMUM_SIMILARITY_VALUE = 0.6` and `TOP_N = 5` in `src/constants.ts`.

A score near 1 means the two texts are close; near 0 means they aren't related. But being the closest isn't the same as being _good_, so I throw out anything below 0.6 and keep only the top five. Otherwise the retriever would hand the model irrelevant text and call it context. These two numbers are guesses for now and will need tuning once there are real documents to test against.

## Step 5: Put it together

```ts
// index.ts
const question = "How to resolve merge conflicts in Git?";

const embeddedSentences = await Promise.all(
  sentences.map(async (sentence) => ({
    id: sentence.id,
    text: sentence.text,
    embeddings: await generateEmbedding(sentence.text),
  })),
);

const questionEmbedding = await generateEmbedding(question);
console.log(calculateSimilarities(embeddedSentences, questionEmbedding));

Output: [
  {
    id: 20,
    text: "Understanding Git branches, commits, and merge conflicts",
    value: 0.8523532989343923,
  },
];
```

```sh
# embedding server running on localhost:11234
bun install
bun run typecheck
bun index.ts
```

The Git sentence comes out on top, even though the question never uses the exact phrase from the corpus. It found the right sentence from meaning rather than word overlap, which is the thing I wanted to prove here.

## Where this leaves us

After one commit the retrieval loop exists: embedding, similarity, threshold, ranking. Each piece sits in its own file, so I can replace the corpus or the scoring without rewriting everything else. It's not a RAG system yet — the sentences are typed by hand, everything is recomputed on every run, and nothing is sent to a chat model. That's fine for day one.

Next I'll stop typing sentences and start reading my actual course PDFs. That's where the boring, awkward problems usually show up: extracting usable text from PDFs and deciding where one chunk ends and the next begins. Continued in [Episode 2](./episode-2.md).
