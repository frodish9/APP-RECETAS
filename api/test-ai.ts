import type { IncomingMessage, ServerResponse } from 'node:http';
import { testAIProviderConnection } from '../server/lib/aiProvider.js';
import type { AIProvider } from '../shared/types.js';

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
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, message: 'Solo se admite POST.' });
    return;
  }

  try {
    const { provider, apiKey, model } = (await readJsonBody(req)) as {
      provider?: AIProvider;
      apiKey?: string;
      model?: string;
    };
    const result = await testAIProviderConnection(provider || 'local', apiKey, model);
    sendJson(res, 200, result);
  } catch {
    sendJson(res, 500, { ok: false, message: 'No se pudo verificar la conexión de IA.' });
  }
}
