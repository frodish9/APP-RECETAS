import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/index.js';

describe('Servidor Express API y archivos estáticos', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    const app = createApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('responde correctamente en GET /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; app: string };
    expect(data.ok).toBe(true);
    expect(data.app).toBe('RecetaLink API');
  });

  it('sirve POST /api/import con ejemplo 1-clic y bloquea SSRF', async () => {
    const demoRes = await fetch(`${baseUrl}/api/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ demoId: 'demo-instagram-tacos' }),
    });
    expect(demoRes.status).toBe(200);
    const demoData = (await demoRes.json()) as {
      ok: boolean;
      recipe?: { imageUrl: string; category: string };
    };
    expect(demoData.ok).toBe(true);
    expect(demoData.recipe?.imageUrl).toBe('/images/recipes/tacos-coliflor-chipotle.jpg');
    expect(demoData.recipe?.category).toBe('Cenas');

    const ssrfRes = await fetch(`${baseUrl}/api/import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    expect(ssrfRes.status).toBe(400);
  });

  it('sirve todas las fotografías de recetas con HTTP 200', async () => {
    const files = [
      '/images/recipes/shakshuka-mediterranea.jpg',
      '/images/recipes/pasta-limon-ricotta.jpg',
      '/images/recipes/salmon-miel-mostaza.jpg',
      '/images/recipes/tarta-queso-vasca.jpg',
      '/images/recipes/tacos-coliflor-chipotle.jpg',
    ];
    for (const file of files) {
      const res = await fetch(`${baseUrl}${file}`);
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('image/jpeg');
    }
  });
});
