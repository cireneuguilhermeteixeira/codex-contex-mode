import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";

const PROJECT_ROOT = process.cwd();
const PROJECT_ID = createHash("sha256").update(PROJECT_ROOT).digest("hex").slice(0, 16);
const STORE_PATH = join(homedir(), ".codex", "context-mode", "projects", `${PROJECT_ID}.json`);

function ensureStoreDir() {
  mkdirSync(dirname(STORE_PATH), { recursive: true });
}

function readStore() {
  ensureStoreDir();
  if (!existsSync(STORE_PATH)) {
    return { projectRoot: PROJECT_ROOT, checkpoints: [] };
  }

  try {
    return JSON.parse(readFileSync(STORE_PATH, "utf8"));
  } catch {
    return { projectRoot: PROJECT_ROOT, checkpoints: [] };
  }
}

function writeStore(store) {
  ensureStoreDir();
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

export function appendCheckpoint({ task, summary, files = [], decisions = [], nextSteps = [] }) {
  const store = readStore();
  const entry = {
    id: `ckpt_${Date.now()}`,
    task,
    summary,
    files,
    decisions,
    nextSteps,
    createdAt: new Date().toISOString(),
  };

  store.projectRoot = PROJECT_ROOT;
  store.checkpoints.push(entry);
  writeStore(store);
  return entry;
}

export function searchCheckpoints(query, limit = 3) {
  const store = readStore();
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);

  const scored = store.checkpoints
    .map((entry) => {
      const haystack = [
        entry.task,
        entry.summary,
        ...(entry.files || []),
        ...(entry.decisions || []),
        ...(entry.nextSteps || []),
      ]
        .join("\n")
        .toLowerCase();

      let score = 0;
      for (const term of terms) {
        if (haystack.includes(term)) score += 1;
      }

      return { entry, score };
    })
    .filter((item) => item.score > 0 || terms.length === 0)
    .sort((a, b) => b.score - a.score || b.entry.createdAt.localeCompare(a.entry.createdAt))
    .slice(0, limit)
    .map((item) => item.entry);

  return scored;
}
