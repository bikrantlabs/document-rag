# document-rag

A RAG project for exploring augmentation, chunking, embeddings, searching and vector databases. I'm testing it against my 8 PDF notes from a Software Engineering course.

For now it indexes whatever is in the `documents` folder. Uploading custom documents and chatting against them is next.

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

To load documents, drop files into `documents/` and run:

```sh
bun index.ts
```

That uploads everything in `documents/`, skipping files whose hash is already in the database, and then runs a sample retrieval query.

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
