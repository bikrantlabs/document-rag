import { calculateSimilarities } from "./src/calculate-similarities";
import { generateEmbedding } from "./src/generate-embedding";
import { ExtractText } from "./src/ingestion/extract-text";
import { TextExtractorFactory } from "./src/ingestion/extractors/text-extractor.factory";
import { uploadDocument } from "./src/ingestion/upload";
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

// Upload a document and extract text
const document = await uploadDocument(
  "./documents/Unit 1 - Introduction to Software Engineering.pdf",
);

TextExtractorFactory.create(document.type);
const textExtractor = new ExtractText(
  TextExtractorFactory.create(document.type),
);

const res = await textExtractor.process(document);
console.log(res);
