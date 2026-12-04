import type {
  AnswerInput,
  LLMProvider,
} from "../../../ai/llm-provider.interface";

export class StreamMessageUseCase {
  constructor(private readonly llm: LLMProvider) {}

  async *execute(input: AnswerInput) {
    yield* this.llm.stream(input, {
      temperature: 0.7,
      maxTokens: 2048,
    });
  }
}
