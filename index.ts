import { calculateSimilarities } from "./src/calculate-similarities";
import { generateEmbedding } from "./src/generate-embedding";
import { sentences, type SentenceWithEmbeddings } from "./src/sentences";

const question = "How to resolve merge conflicts in Git?";

const embeddedSentences = await Promise.all(
  sentences.map(async (sentence): Promise<SentenceWithEmbeddings> => {
    const embeddings = (await generateEmbedding(sentence.text)) as number[];

    return {
      id: sentence.id,
      text: sentence.text,
      embeddings,
    };
  }),
);

const questionEmbedding = await generateEmbedding(question);

const similarities = calculateSimilarities(
  embeddedSentences,
  questionEmbedding,
);

console.log(similarities);
