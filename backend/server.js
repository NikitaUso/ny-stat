import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createExamService, ExamServiceError } from './examService.js';
import { createPersistentStore } from './store.js';

const backendDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(backendDirectory, '..');
const MAX_BODY_BYTES = 256 * 1024;
const GEMINI_HTTP_TIMEOUT_MS = 120_000;
const DEFAULT_GEMINI_MODEL = 'gemini-3.6-flash';
const LOCAL_ENV_OVERRIDE_KEYS = new Set(['GEMINI_API_KEY', 'GEMINI_MODEL']);
const DEFAULT_FRONTEND_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://nikitauso.github.io',
];

export async function loadLocalEnvironment(filePath = resolve(projectDirectory, '.env')) {
  let contents;
  try {
    contents = await readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const rawLine of contents.split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    if (!/^[A-Z_][A-Z0-9_]*$/u.test(key) ||
        (process.env[key] !== undefined && !LOCAL_ENV_OVERRIDE_KEYS.has(key))) continue;
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new ExamServiceError('REQUEST_TOO_LARGE', 'Förfrågan är för stor.', 413);
    }
    chunks.push(chunk);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ExamServiceError('INVALID_JSON', 'Förfrågan innehöll ogiltig JSON.', 400);
  }
}

function makeRateLimiter() {
  const buckets = new Map();
  return function isAllowed(key, limit, windowMilliseconds) {
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.expiresAt <= now) {
      bucket = { count: 0, expiresAt: now + windowMilliseconds };
      buckets.set(key, bucket);
    }
    bucket.count++;
    if (buckets.size > 1000) {
      for (const [bucketKey, value] of buckets) {
        if (value.expiresAt <= now) buckets.delete(bucketKey);
      }
    }
    return bucket.count <= limit;
  };
}

export function createExamServer({
  service,
  apiKeyConfigured,
  model = DEFAULT_GEMINI_MODEL,
  frontendOrigins = DEFAULT_FRONTEND_ORIGINS,
}) {
  const isAllowed = makeRateLimiter();
  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    if (origin && frontendOrigins.includes(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Vary', 'Origin');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Idempotency-Key');
    } else if (origin) {
      sendJson(response, 403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Den här webbplatsen får inte använda tentatjänsten.' } });
      return;
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204);
      response.end();
      return;
    }

    const url = new URL(request.url, 'http://localhost');
    try {
      if (request.method === 'GET' && url.pathname === '/api/health') {
        sendJson(response, 200, {
          configured: apiKeyConfigured,
          model,
        });
        return;
      }

      const clientKey = request.socket.remoteAddress || 'unknown';
      if (request.method === 'POST' && url.pathname === '/api/exams/generate') {
        if (!isAllowed(`generate:${clientKey}`, 4, 15 * 60 * 1000)) {
          throw new ExamServiceError('RATE_LIMITED', 'För många försök att skapa tentor. Vänta en stund och försök igen.', 429);
        }
        const body = await readJsonBody(request);
        if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) {
          throw new ExamServiceError('INVALID_GENERATION_REQUEST', 'Klienten får inte skicka instruktioner eller tentainnehåll.');
        }
        const result = await service.generateExam(request.headers['x-idempotency-key']);
        sendJson(response, 201, result);
        return;
      }

      const submitMatch = url.pathname.match(/^\/api\/exams\/([0-9a-f-]{36})\/submit$/iu);
      if (request.method === 'POST' && submitMatch) {
        if (!isAllowed(`submit:${clientKey}`, 12, 60 * 1000)) {
          throw new ExamServiceError('RATE_LIMITED', 'För många inlämningsförsök. Vänta en stund och försök igen.', 429);
        }
        const body = await readJsonBody(request);
        if (!body || typeof body !== 'object' || Array.isArray(body)) {
          throw new ExamServiceError('INVALID_ANSWERS', 'Svaren kunde inte läsas. Kontrollera dem och försök igen.');
        }
        const result = await service.submitExam(submitMatch[1], body.answers);
        sendJson(response, result.status === 'grading_pending' ? 202 : 200, result);
        return;
      }

      sendJson(response, 404, { error: { code: 'NOT_FOUND', message: 'API-adressen hittades inte.' } });
    } catch (error) {
      if (error instanceof ExamServiceError) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message } });
        return;
      }
      console.error('Tentatjänsten misslyckades:', error instanceof Error ? error.name : 'okänt fel');
      sendJson(response, 500, { error: { code: 'INTERNAL_ERROR', message: 'Ett tekniskt fel uppstod. Försök igen.' } });
    }
  });
  return server;
}

export async function startServer() {
  await loadLocalEnvironment();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const store = await createPersistentStore(resolve(backendDirectory, 'data', 'exams.json'));
  const ai = apiKey ? new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: GEMINI_HTTP_TIMEOUT_MS,
      retryOptions: { attempts: 1 },
    },
  }) : null;
  const service = createExamService({
    ai,
    store,
    model,
    apiKeyConfigured: Boolean(apiKey),
    timeoutMs: GEMINI_HTTP_TIMEOUT_MS + 1000,
  });
  const apiKeyConfigured = Boolean(apiKey);
  const configuredOrigin = process.env.FRONTEND_ORIGIN?.trim();
  const frontendOrigins = configuredOrigin
    ? [...DEFAULT_FRONTEND_ORIGINS, configuredOrigin]
    : DEFAULT_FRONTEND_ORIGINS;
  const server = createExamServer({ service, apiKeyConfigured, model, frontendOrigins });
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
  server.listen(port, host, () => {
    console.log(`Tentabackend lyssnar på http://${host}:${port}`);
    if (!apiKeyConfigured) console.warn('GEMINI_API_KEY saknas; generering och fritext-rättning är inaktiverade.');
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer().catch(error => {
    console.error('Kunde inte starta tentabackend:', error instanceof Error ? error.message : 'okänt fel');
    process.exitCode = 1;
  });
}
