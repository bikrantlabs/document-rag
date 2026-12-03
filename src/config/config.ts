import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";
import { APP_PATH } from "./paths";

export const CONFIG_PATH = path.join(APP_PATH, "config.json");

const text = z
  .string()
  .refine((s) => s.trim().length > 0, "must be a non-empty string");

/** An OpenAI-compatible endpoint. Missing fields are filled from `defaults`. */
const endpoint = (defaults: {
  BASE_URL: string;
  API_KEY: string;
  MODEL_NAME: string;
}) =>
  z
    .object({
      BASE_URL: text.default(defaults.BASE_URL),
      API_KEY: text.default(defaults.API_KEY),
      MODEL_NAME: text.default(defaults.MODEL_NAME),
    })
    .prefault({});

// Add new settings here. Types, defaults and validation all follow from this.
const ConfigSchema = z.object({
  OPENAI_API: endpoint({
    BASE_URL: "https://api.groq.com/openai/v1/",
    API_KEY: "1234",
    MODEL_NAME: "openai/gpt-oss-120b",
  }),
  embeddingModel: endpoint({
    BASE_URL: "http://localhost:11234/v1",
    API_KEY: "5678",
    MODEL_NAME: "mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ",
  }),
});

export type Config = z.infer<typeof ConfigSchema>;
export type EndpointConfig = Config["OPENAI_API"];
export type ConfigPatch = { [K in keyof Config]?: Partial<Config[K]> };

let active: Config | null = null;

function save(config: Config): void {
  mkdirSync(APP_PATH, { recursive: true });
  // Write then rename, so a crash cannot leave a half-written config.
  const tempPath = `${CONFIG_PATH}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(config, null, 2)}\n`, {
    mode: 0o600,
  });
  renameSync(tempPath, CONFIG_PATH);
}

function read(): Config {
  if (!existsSync(CONFIG_PATH)) {
    const defaults = ConfigSchema.parse({});
    save(defaults);
    return defaults;
  }

  // Read errors (such as permissions) are thrown, not treated as a bad file.
  const contents = readFileSync(CONFIG_PATH, "utf8");

  try {
    const raw: unknown = JSON.parse(contents);
    const config = ConfigSchema.parse(raw);

    if (JSON.stringify(config) !== JSON.stringify(raw)) {
      try {
        save(config);
      } catch {
        // Never block startup on a write.
      }
    }
    return config;
  } catch (error) {
    const backupPath = `${CONFIG_PATH}.invalid-${Date.now()}`;
    renameSync(CONFIG_PATH, backupPath);
    const reason =
      error instanceof z.ZodError ? z.prettifyError(error) : String(error);
    console.warn(
      `Invalid config moved to ${backupPath}. Using defaults.\n${reason}`,
    );

    const defaults = ConfigSchema.parse({});
    save(defaults);
    return defaults;
  }
}

/** Load once at startup. */
export function loadConfig(): Config {
  active = read();
  return active;
}

export function getConfig(): Readonly<Config> {
  if (active === null) {
    throw new Error("Config has not been loaded. Call loadConfig() first.");
  }
  return active;
}

/** Merge a partial change into each section, validate it, then persist it. */
export function updateConfig(patch: ConfigPatch): Config {
  const current = getConfig();
  const merged: Record<string, unknown> = { ...current };

  for (const key of Object.keys(patch) as (keyof Config)[]) {
    merged[key] = { ...current[key], ...patch[key] };
  }

  const next = ConfigSchema.parse(merged);
  save(next);
  active = next;
  return next;
}
