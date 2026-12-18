# document-rag

A RAG project for exploring augmentation, chunking, embeddings, searching and vector databases. It indexes PDF and TXT files and lets you chat against them with source citations.

Documents can be uploaded into **projects** and **conversations**. A project groups shared documents and chats; a standalone conversation can own its own documents. Retrieval is scoped: project chats search the project's documents plus the conversation's documents, and standalone chats search only their own documents.

## What you need

- [Bun](https://bun.sh)
- Docker (for Postgres with pgvector)
- An OpenAI-compatible chat endpoint and API key. Defaults to Groq with `openai/gpt-oss-120b`.
- An OpenAI-compatible embeddings endpoint. It must return **1024-dimension** vectors, since the database column is `VECTOR(1024)`. Defaults to LM Studio serving `mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ`.

## Running locally

```sh
bun install
```

Copy the env file and fill in your keys:

```sh
cp .env.example .env.local
```

Start Postgres:

```sh
docker compose up -d
```

Run the migrations:

```sh
bun run db:push
```

Start the dev server on [http://localhost:3000](http://localhost:3000):

```sh
bun run dev
```

`DATABASE_URL` in `.env.example` already matches the Docker Compose setup, so for local development you only need to set `GROQ_API_KEY` (or your own chat provider key).

## Using the app

1. In the sidebar, create a project (or use a standalone chat).
2. Open the project page and upload multiple `.pdf` or `.txt` files at once to the project, or open a conversation and manage its documents from the **Documents** panel. Uploads continue in the background while pending document cards show a spinner, so more files can be queued before earlier ones finish. Documents can be removed from a project or conversation; the underlying file is deleted only when it has no remaining links.
3. Start a chat inside the project, or start a standalone **New chat**. In a standalone new chat, attaching a file creates a draft conversation and links the file to it before the first message is sent.
4. Uploading a file with the same contents as an existing document reuses that document and links it to the selected project or conversation instead of storing a duplicate.

Uploads are supported for PDF and TXT only. Deleting a project or conversation removes its conversations/messages and links, and deletes only documents that are no longer linked to any project or conversation.

### HTTP API

| Endpoint | What it does |
| --- | --- |
| `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/:projectId` | List, create, read, rename, and delete projects |
| `POST /api/documents` | Upload multipart `file` with exactly one of `projectId` or `conversationId` |
| `GET /api/projects/:projectId/documents` | List documents linked to a project |
| `GET /api/conversations/:conversationId/documents` | List documents linked to a conversation |
| `DELETE /api/projects/:projectId/documents/:documentId` | Unlink a document from a project and delete it if orphaned |
| `DELETE /api/conversations/:conversationId/documents/:documentId` | Unlink a document from a conversation and delete it if orphaned |
| `GET/POST /api/conversations` | List conversations (optionally `?projectId=`) or create a draft conversation |
| `POST /api/conversations/start` | Create a conversation and stream the first message |
| `POST /api/conversations/:conversationId/messages` | Stream a follow-up message in an existing conversation |
| `DELETE /api/conversations/:conversationId` | Delete a conversation and clean up unreferenced documents |

### Loading documents from the `documents/` folder

Create a project first (for example with the sidebar or `POST /api/projects`), then run the seed script with its project ID:

```sh
bun index.ts <projectId>
```

That uploads every file in `documents/` into the given project. Existing documents with the same content hash are reused and linked to the project rather than uploaded again. The script requires a project ID and uses a valid project scope for every upload.

## Configuration

The chat and embedding endpoints live in `~/.document-rag/config.json`:

```json
{
  "OPENAI_API": {
    "BASE_URL": "https://api.groq.com/openai/v1/",
    "API_KEY": "1234",
    "MODEL_NAME": "openai/gpt-oss-120b"
  },
  "embeddingModel": {
    "BASE_URL": "http://localhost:11234/v1",
    "API_KEY": "5678",
    "MODEL_NAME": "mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ"
  }
}
```

Both sections are OpenAI-compatible endpoints, so they can point at different servers. `OPENAI_API` is used for chat (its API key comes from `GROQ_API_KEY` in `.env.local`) and `embeddingModel` for embeddings.

The file is created with these defaults on first run. If an existing file does not match the schema, it is kept as `config.json.invalid-<timestamp>` and replaced with the defaults.

## Database scripts

| Command | What it does |
| --- | --- |
| `bun run db:push` | Apply pending migrations |
| `bun run db:rollback` | Roll back the last batch |
| `bun run db:status` | List applied migrations |
| `bun run db:reset` | Recreate the Postgres volume and migrate from scratch |

In production, set `NODE_ENV=production` and put your values in `.env`, then run `bun run start`.
