const apiBaseUrl = (import.meta.env.VITE_EXAM_API_BASE_URL || 'http://localhost:8787').replace(/\/+$/u, '');
const DEFAULT_REQUEST_TIMEOUT_MS = 150000;
const GENERATION_TIMEOUT_MS = 510000;

export class ExamApiError extends Error {
  constructor(code, message, status = 0) {
    super(message);
    this.name = 'ExamApiError';
    this.code = code;
    this.status = status;
  }
}

async function request(path, options = {}, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      signal: options.signal ?? AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new ExamApiError('REQUEST_TIMEOUT', 'Anropet tog för lång tid. Försök igen; ditt försök behålls.', 0);
    }
    throw new ExamApiError('BACKEND_UNREACHABLE', 'Tentabackenden kunde inte nås. Kontrollera att den körs lokalt.', 0);
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new ExamApiError('INVALID_BACKEND_RESPONSE', 'Tentabackenden returnerade ett oläsligt svar.', response.status);
  }
  if (!response.ok && response.status !== 202) {
    throw new ExamApiError(
      payload?.error?.code ?? 'BACKEND_ERROR',
      payload?.error?.message ?? 'Tentabackenden kunde inte behandla förfrågan.',
      response.status,
    );
  }
  return payload;
}

export function getExamApiHealth() {
  return request('/api/health', { method: 'GET' });
}

export function generateExam(idempotencyKey) {
  return request('/api/exams/generate', {
    method: 'POST',
    headers: { 'X-Idempotency-Key': idempotencyKey },
  }, GENERATION_TIMEOUT_MS);
}

export function submitExam(attemptId, answers) {
  return request(`/api/exams/${encodeURIComponent(attemptId)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  }, 270000);
}
