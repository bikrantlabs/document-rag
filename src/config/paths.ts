import os from "node:os";
import path from "node:path";

export const APP_PATH = path.join(os.homedir(), ".document-rag");

export const DOCUMENT_PATH = path.join(APP_PATH, "documents");
