# document-rag

A RAG project aimed in exploring Augmentation, Chunking, Embeddings, Searching and Vector Databases.

I am currently testing the RAG against my 8 PDF Notes from my Software Engineering Course.

For now, I will embed the documents inside the `documents` folder. Later, we will have ability to upload any custom documents and chat against it.

## Configuration

API settings live in `~/.document-rag/config.json`:

```json
{
  "OPENAI_API": {
    "BASE_URL": "http://localhost:11234/v1",
    "API_KEY": "1234",
    "MODEL_NAME": "lmstudio-community/Qwen3.5-4B-MLX-4bit"
  },
  "embeddingModel": {
    "BASE_URL": "http://localhost:11234/v1",
    "API_KEY": "5678",
    "MODEL_NAME": "mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ"
  }
}
```

Both sections are OpenAI-compatible endpoints. `OPENAI_API` is used for chat and `embeddingModel` for embeddings, so they can point at different servers. The app creates the file with defaults automatically when it is missing. A file that does not match the schema is kept as `config.json.invalid-<timestamp>` and replaced with defaults.

`index.ts` loads and validates the config before doing any database or AI work:

```ts
import { loadConfig } from "./src/config/config";

loadConfig();
```

### Using the config

Read values anywhere after that:

```ts
import { getConfig } from "./src/config/config";

const chat = getConfig().OPENAI_API;
const embedding = getConfig().embeddingModel;
```

Update values with `updateConfig()`. The patch is merged into each section, validated, and written to disk:

```ts
import { updateConfig } from "./src/config/config";

updateConfig({
  OPENAI_API: {
    API_KEY: "new-key",
  },
});

updateConfig({
  embeddingModel: {
    BASE_URL: "http://localhost:1234/v1",
  },
});
```

To add a new setting later, add it to `ConfigSchema` in `src/config/config.ts`. Loading, validation, serialization, and updates are handled there automatically.
