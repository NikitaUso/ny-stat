import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

function emptyState() {
  return { version: 1, attempts: {}, generationKeys: {}, recentLayouts: [] };
}

function validateState(state) {
  if (!state || state.version !== 1 || typeof state.attempts !== 'object' ||
      typeof state.generationKeys !== 'object' || !Array.isArray(state.recentLayouts)) {
    throw new Error('Tentadatabasen har ett ogiltigt format; kontrollera backend/data/exams.json.');
  }
  return state;
}

export async function createPersistentStore(filePath) {
  let state;
  try {
    state = validateState(JSON.parse(await readFile(filePath, 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    state = emptyState();
  }
  let saveQueue = Promise.resolve();

  async function save() {
    const snapshot = JSON.stringify(state);
    const writePromise = saveQueue.catch(() => {}).then(async () => {
      await mkdir(dirname(filePath), { recursive: true });
      const temporaryPath = `${filePath}.tmp`;
      await writeFile(temporaryPath, snapshot, { encoding: 'utf8', mode: 0o600 });
      await rename(temporaryPath, filePath);
    });
    saveQueue = writePromise;
    await writePromise;
  }

  return createStoreApi(state, save);
}

export function createMemoryStore(initialState = emptyState()) {
  const state = structuredClone(validateState(initialState));
  return createStoreApi(state, async () => {});
}

function createStoreApi(state, save) {
  return {
    getAttempt(id) {
      return state.attempts[id] ?? null;
    },
    getAttemptForGenerationKey(key) {
      const id = state.generationKeys[key];
      return id ? state.attempts[id] ?? null : null;
    },
    getRecentLayouts() {
      return [...state.recentLayouts];
    },
    async saveAttempt(attempt) {
      state.attempts[attempt.id] = attempt;
      await save();
    },
    async createAttempt(attempt, generationKey, layout) {
      state.attempts[attempt.id] = attempt;
      state.generationKeys[generationKey] = attempt.id;
      state.recentLayouts = [layout, ...state.recentLayouts].slice(0, 5);
      await save();
    },
  };
}
