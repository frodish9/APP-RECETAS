import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import type { AIProvider, ImportRequestPayload } from '../shared/types.js';
import { testAIProviderConnection } from './lib/aiProvider.js';
import { runRecipeExtraction } from './lib/extractor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveStaticDistDir(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../dist'),
    path.resolve(__dirname, '../dist'),
    path.resolve(process.cwd(), 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return null;
}

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'RecetaLink API',
      timestamp: new Date().toISOString(),
      serverAI: {
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        openaiConfigured: Boolean(process.env.OPENAI_API_KEY?.trim()),
      },
    });
  });

  app.post('/api/import', async (req, res) => {
    try {
      const body = (req.body || {}) as ImportRequestPayload;
      const result = await runRecipeExtraction(body);
      res.status(result.ok || result.blocked ? 200 : 400).json(result);
    } catch (err) {
      res.status(500).json({
        ok: false,
        platform: 'blog',
        extractionLayers: [],
        error:
          err instanceof Error
            ? err.message
            : 'Error inesperado al extraer la receta. Prueba pegando la descripción manualmente.',
      });
    }
  });

  app.post('/api/test-ai', async (req, res) => {
    try {
      const { provider, apiKey, model } = (req.body || {}) as {
        provider?: AIProvider;
        apiKey?: string;
        model?: string;
      };
      const result = await testAIProviderConnection(provider || 'local', apiKey, model);
      res.json(result);
    } catch {
      res.status(500).json({ ok: false, message: 'No se pudo verificar la conexión de IA.' });
    }
  });

  // Serve built Vite SPA in production
  if (process.env.NODE_ENV === 'production') {
    const distDir = resolveStaticDistDir();
    if (distDir) {
      app.use(express.static(distDir));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) return next();
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const port = Number(process.env.PORT || 3001);
  const app = createApp();
  app.listen(port, () => {
    console.log(`RecetaLink API escuchando en http://localhost:${port}`);
  });
}
