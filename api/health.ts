import type { IncomingMessage, ServerResponse } from 'node:http';

type ApiRequest = IncomingMessage & { method?: string };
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

export default function handler(req: ApiRequest, res: ApiResponse): void {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    app: 'RecetaLink API',
    runtime: 'vercel',
    timestamp: new Date().toISOString(),
    serverAI: {
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
    },
  });
}
