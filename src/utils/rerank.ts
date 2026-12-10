import {
  AutoTokenizer,
  AutoModelForSequenceClassification,
} from "@huggingface/transformers";
import type { RetrievedContext } from "../shared/types";

const MODEL = "Xenova/ms-marco-TinyBERT-L-2-v2";

// Load once at startup, not on every request
const tokenizer = await AutoTokenizer.from_pretrained(MODEL);
const model = await AutoModelForSequenceClassification.from_pretrained(MODEL, {
  dtype: "q8", // quantized, about 4.5 MB
});

export type RerankedContext = RetrievedContext & {
  rerankScore: number;
};

export async function rerank(
  query: string,
  contexts: RetrievedContext[],
  topK = 5,
): Promise<RerankedContext[]> {
  if (contexts.length === 0) return [];

  const inputs = tokenizer(new Array(contexts.length).fill(query), {
    text_pair: contexts.map((context) => context.content), // model needs strings
    padding: true,
    truncation: true,
  });

  const { logits } = await model(inputs); // one batch for all pairs

  return contexts
    .map((context, i) => ({
      ...context, // keeps chunkId, documentName, pages, etc.
      rerankScore: Number(logits.data[i]),
    }))
    .sort((a, b) => b.rerankScore - a.rerankScore)
    .slice(0, topK);
}
