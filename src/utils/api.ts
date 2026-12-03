import { parseRecipeFromText } from '../../shared/culinaryEngine';
import { detectPlatformFromUrl, QUICK_DEMO_SAMPLES } from '../../shared/platforms';
import type {
  AISettings,
  ImportRequestPayload,
  ImportResponsePayload,
} from '../../shared/types';

function buildAIPayload(settings: AISettings): ImportRequestPayload['aiSettings'] {
  if (settings.provider === 'gemini') {
    return {
      provider: 'gemini',
      apiKey: settings.geminiApiKey.trim() || undefined,
      model: settings.geminiModel,
    };
  }
  if (settings.provider === 'openai') {
    return {
      provider: 'openai',
      apiKey: settings.openaiApiKey.trim() || undefined,
      model: settings.openaiModel,
    };
  }
  return { provider: 'local' };
}

export async function importRecipeRequest(
  payload: Omit<ImportRequestPayload, 'aiSettings'>,
  aiSettings: AISettings
): Promise<ImportResponsePayload> {
  const fullPayload: ImportRequestPayload = {
    ...payload,
    aiSettings: buildAIPayload(aiSettings),
  };

  try {
    const res = await fetch('/api/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fullPayload),
    });

    const data = (await res.json()) as ImportResponsePayload;
    return data;
  } catch {
    // Offline/fallback safety: handle demo or pasted text locally in the browser
    if (payload.demoId) {
      const sample = QUICK_DEMO_SAMPLES.find((d) => d.id === payload.demoId);
      if (sample) {
        return {
          ok: true,
          platform: sample.platform,
          extractionLayers: ['Modo local sin conexión', 'Motor culinario gratuito'],
          usedAI: 'local',
          recipe: parseRecipeFromText(sample.rawText, {
            imageUrl: sample.imageUrl,
            sourceUrl: sample.url,
            platform: sample.platform,
            authorName: sample.authorName,
          }),
        };
      }
    }

    if (payload.pastedText) {
      const platform =
        payload.platformOverride ||
        (payload.url ? detectPlatformFromUrl(payload.url) : 'manual');
      return {
        ok: true,
        platform,
        extractionLayers: ['Motor culinario local (offline)'],
        usedAI: 'local',
        recipe: parseRecipeFromText(payload.pastedText, {
          titleOverride: payload.titleOverride,
          imageUrl: payload.imageUrlOverride,
          sourceUrl: payload.url,
          platform,
        }),
      };
    }

    return {
      ok: false,
      blocked: true,
      blockedReason:
        'No se pudo contactar con el servidor extractor. Pega aquí la descripción del post y la procesaremos al instante.',
      platform: payload.url ? detectPlatformFromUrl(payload.url) : 'blog',
      extractionLayers: [],
    };
  }
}

export async function testAIConnectionRequest(
  settings: AISettings
): Promise<{ ok: boolean; message: string }> {
  try {
    const payload = buildAIPayload(settings);
    const res = await fetch('/api/test-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; message: string };
  } catch {
    return {
      ok: false,
      message: 'No se pudo conectar con el servidor de RecetaLink.',
    };
  }
}
