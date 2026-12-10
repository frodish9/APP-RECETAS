import type { IncomingMessage, ServerResponse } from 'node:http';
import { runRecipeExtraction } from '../server/lib/extractor.js';
import type { ImportRequestPayload } from '../shared/types.js';

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

type ApiResponse = ServerResponse & {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => void;
};

function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json?.(payload);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, platform: 'blog', extractionLayers: [], error: 'Solo se admite POST.' });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as ImportRequestPayload;
    const result = await runRecipeExtraction(body);
    sendJson(res, result.ok || result.blocked ? 200 : 400, result);
  } catch (err) {
    sendJson(res, 500, {
      ok: false,
      platform: 'blog',
      extractionLayers: [],
      error:
        err instanceof Error
          ? err.message
          : 'Error inesperado al extraer la receta. Prueba pegando la descripción manualmente.',
    });
  }
}
