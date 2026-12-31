import type { IncomingMessage, ServerResponse } from 'node:http';
import { ZodError } from 'zod';

export class HttpError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, message: string, code = 'ERROR', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setSecurityHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  setSecurityHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function parseCookies(req: IncomingMessage): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

export function appendSetCookie(res: ServerResponse, cookieValue: string): void {
  const existing = res.getHeader('Set-Cookie');
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieValue]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieValue]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieValue]);
  }
}

export async function readJsonBody(req: IncomingMessage, maxBytes = 3 * 1024 * 1024): Promise<unknown> {
  // Vercel Node runtime may already parse req.body
  const maybeReq = req as IncomingMessage & { body?: unknown };
  if (maybeReq.body !== undefined) {
    if (typeof maybeReq.body === 'string') {
      try {
        return JSON.parse(maybeReq.body);
      } catch {
        throw new HttpError(400, 'Некорректный формат JSON', 'INVALID_JSON');
      }
    }
    return maybeReq.body;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new HttpError(413, 'Слишком большой размер запроса', 'PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, 'Некорректный формат JSON', 'INVALID_JSON'));
      }
    });

    req.on('error', () => {
      reject(new HttpError(400, 'Ошибка чтения тела запроса', 'BODY_READ_ERROR'));
    });
  });
}

export function handleRouteError(res: ServerResponse, err: unknown): void {
  if (err instanceof HttpError) {
    sendJson(res, err.status, {
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    }));
    sendJson(res, 400, {
      error: issues[0]?.message || 'Ошибка проверки введённых данных',
      code: 'VALIDATION_ERROR',
      details: issues,
    });
    return;
  }

  // Handle PostgreSQL constraint errors safely without leaking SQL internals
  const pgErr = err as { code?: string; cause?: { code?: string } };
  const pgCode = pgErr?.code || pgErr?.cause?.code;
  if (pgCode === '23505') {
    sendJson(res, 409, { error: 'Запись с такими данными уже существует', code: 'CONFLICT' });
    return;
  }
  if (pgCode === '23503') {
    sendJson(res, 400, { error: 'Связанная запись не найдена', code: 'FOREIGN_KEY_ERROR' });
    return;
  }
  if (pgCode === '22P02') {
    sendJson(res, 400, { error: 'Некорректный идентификатор записи', code: 'INVALID_UUID' });
    return;
  }

  console.error('[VolnaGO API Error]', err instanceof Error ? err.message : 'Unknown error');
  sendJson(res, 500, {
    error: 'Произошла внутренняя ошибка сервера. Попробуйте позже.',
    code: 'INTERNAL_ERROR',
  });
}
