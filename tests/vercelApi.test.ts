import { describe, expect, it } from 'vitest';
import healthHandler from '../api/health.js';
import importHandler from '../api/import.js';
import testAiHandler from '../api/test-ai.js';

function createMockResponse() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;

  const res = {
    setHeader(key: string, value: string) {
      headers[key.toLowerCase()] = value;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
    },
    end(raw?: string) {
      if (raw) body = JSON.parse(raw);
    },
  };

  return {
    res,
    getResult: () => ({ statusCode, headers, body }),
  };
}

describe('Funciones serverless de Vercel (/api/*)', () => {
  it('responde correctamente en api/health', () => {
    const mock = createMockResponse();
    healthHandler({ method: 'GET' } as never, mock.res as never);
    const { statusCode, body } = mock.getResult();
    expect(statusCode).toBe(200);
    expect((body as { ok: boolean; runtime: string }).ok).toBe(true);
    expect((body as { runtime: string }).runtime).toBe('vercel');
  });

  it('importa ejemplo 1-clic y bloquea SSRF en api/import', async () => {
    const demoMock = createMockResponse();
    await importHandler(
      { method: 'POST', body: { demoId: 'demo-instagram-tacos' } } as never,
      demoMock.res as never
    );
    expect(demoMock.getResult().statusCode).toBe(200);
    expect(
      (demoMock.getResult().body as { ok: boolean; recipe?: { category: string } }).recipe?.category
    ).toBe('Cenas');

    const ssrfMock = createMockResponse();
    await importHandler(
      { method: 'POST', body: { url: 'http://127.0.0.1:3001/api/health' } } as never,
      ssrfMock.res as never
    );
    expect(ssrfMock.getResult().statusCode).toBe(400);
  });

  it('valida el motor local gratuito en api/test-ai', async () => {
    const mock = createMockResponse();
    await testAiHandler(
      { method: 'POST', body: { provider: 'local' } } as never,
      mock.res as never
    );
    expect(mock.getResult().statusCode).toBe(200);
    expect((mock.getResult().body as { ok: boolean }).ok).toBe(true);
  });
});
