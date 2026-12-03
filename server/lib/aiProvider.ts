import {
  classifyGroceryAisle,
  extractTimerSeconds,
  inferCategory,
  type ParsedRecipeDraft,
} from '../../shared/culinaryEngine.js';
import {
  RECIPE_CATEGORIES,
  type AIProvider,
  type Ingredient,
  type RecipeCategory,
  type RecipeStep,
  type SocialPlatform,
} from '../../shared/types.js';

export interface AIExtractionInput {
  rawText: string;
  titleHint?: string;
  imageUrl?: string;
  sourceUrl?: string;
  platform: SocialPlatform;
  authorName?: string;
  provider: AIProvider;
  apiKey?: string;
  model?: string;
}

const SYSTEM_PROMPT = `Eres un editor culinario experto. Convierte cualquier texto, descripción de reel, subtítulos de vídeo o receta en un objeto JSON estricto en español.
Devuelve SOLO JSON válido (sin markdown ni bloques de código) con exactamente esta estructura:
{
  "title": "Nombre atractivo y limpio del plato",
  "description": "Resumen apetecible de 1-2 frases",
  "category": "Desayunos | Comidas | Cenas | Postres | Saludable | Panadería | Salsas y básicos | Bebidas",
  "servings": 2,
  "prepTimeMinutes": 15,
  "cookTimeMinutes": 20,
  "ingredients": [
    { "amount": 200, "amountMax": null, "unit": "g", "name": "Harina de trigo", "notes": "tamizada" }
  ],
  "steps": [
    { "instruction": "Paso claro y accionable.", "timerSeconds": 600 }
  ]
}
Reglas:
- Si un ingrediente es "al gusto", usa amount: null y unit: "".
- Usa unidades cortas en español: g, kg, ml, l, cda, cdta, taza, pizca, diente, rama, hoja, rebanada, lata, puñado, chorrito, bola, ud.
- Si un paso menciona tiempo de cocción/reposo/horno, calcula timerSeconds en segundos; si no, null.
- Limpia hashtags, enlaces y textos de redes sociales.`;

function sanitizeCategory(val: unknown, fallbackText: string): RecipeCategory {
  if (typeof val === 'string') {
    const match = RECIPE_CATEGORIES.find((c) => c.toLowerCase() === val.trim().toLowerCase());
    if (match) return match;
  }
  return inferCategory(fallbackText);
}

function parseAIJsonToDraft(
  jsonText: string,
  input: AIExtractionInput
): ParsedRecipeDraft | null {
  const cleaned = jsonText
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }

  const rawIngredients = Array.isArray(parsed.ingredients) ? parsed.ingredients : [];
  const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];

  if (rawIngredients.length === 0 && rawSteps.length === 0) return null;

  const ingredients: Ingredient[] = rawIngredients
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === 'object'))
    .map((item, idx) => {
      const name = String(item.name || '').trim();
      const amount =
        typeof item.amount === 'number' && Number.isFinite(item.amount) && item.amount > 0
          ? item.amount
          : null;
      const amountMax =
        typeof item.amountMax === 'number' && Number.isFinite(item.amountMax) && item.amountMax > 0
          ? item.amountMax
          : null;
      const unit = typeof item.unit === 'string' ? item.unit.trim() : '';
      const notes = typeof item.notes === 'string' && item.notes.trim() ? item.notes.trim() : undefined;
      return {
        id: `ai-ing-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
        amount,
        amountMax,
        unit,
        name: name ? name.charAt(0).toUpperCase() + name.slice(1) : 'Ingrediente',
        notes,
        aisle: classifyGroceryAisle(name),
      };
    })
    .filter((i) => i.name.length > 1);

  const steps: RecipeStep[] = rawSteps
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((item, idx) => {
      const instruction = String(item.instruction || '').trim();
      const timerSeconds =
        typeof item.timerSeconds === 'number' && item.timerSeconds >= 5
          ? Math.round(item.timerSeconds)
          : extractTimerSeconds(instruction);
      return {
        id: `ai-step-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
        stepNumber: idx + 1,
        instruction,
        timerSeconds,
      };
    })
    .filter((s) => s.instruction.length > 4);

  const title =
    (typeof parsed.title === 'string' && parsed.title.trim()) ||
    input.titleHint ||
    'Receta importada';
  const description =
    (typeof parsed.description === 'string' && parsed.description.trim()) ||
    'Receta estructurada con inteligencia artificial en RecetaLink.';
  const servings =
    typeof parsed.servings === 'number' && parsed.servings >= 1 && parsed.servings <= 50
      ? Math.round(parsed.servings)
      : 2;

  return {
    title,
    description,
    imageUrl: input.imageUrl || '/images/recipes/shakshuka-mediterranea.jpg',
    sourceUrl: input.sourceUrl || '',
    platform: input.platform,
    authorName: input.authorName,
    category: sanitizeCategory(parsed.category, `${title} ${description}`),
    servings,
    prepTimeMinutes:
      typeof parsed.prepTimeMinutes === 'number' && parsed.prepTimeMinutes >= 0
        ? Math.round(parsed.prepTimeMinutes)
        : null,
    cookTimeMinutes:
      typeof parsed.cookTimeMinutes === 'number' && parsed.cookTimeMinutes >= 0
        ? Math.round(parsed.cookTimeMinutes)
        : null,
    ingredients,
    steps,
    extractionMethod: input.provider === 'gemini' ? 'Google Gemini IA' : 'OpenAI IA',
  };
}

export async function extractWithOptionalAI(
  input: AIExtractionInput
): Promise<ParsedRecipeDraft | null> {
  if (input.provider === 'local') return null;

  const userPrompt = `Título orientativo: ${input.titleHint || 'Sin título'}\nContenido a estructurar:\n${input.rawText.slice(0, 12000)}`;

  if (input.provider === 'gemini') {
    const key = input.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!key) return null;
    const model = input.model?.trim() || 'gemini-2.0-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      return text ? parseAIJsonToDraft(text, input) : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  if (input.provider === 'openai') {
    const key = input.apiKey?.trim() || process.env.OPENAI_API_KEY?.trim();
    if (!key) return null;
    const model = input.model?.trim() || 'gpt-4o-mini';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content;
      return text ? parseAIJsonToDraft(text, input) : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export async function testAIProviderConnection(
  provider: AIProvider,
  apiKey?: string,
  model?: string
): Promise<{ ok: boolean; message: string }> {
  if (provider === 'local') {
    return { ok: true, message: 'Motor culinario local gratuito activo (sin API key).' };
  }

  if (provider === 'gemini') {
    const key = apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!key) return { ok: false, message: 'Introduce tu API key de Google Gemini.' };
    const selectedModel = model?.trim() || 'gemini-2.0-flash';
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Responde solo OK' }] }],
            generationConfig: { maxOutputTokens: 8 },
          }),
        }
      );
      if (res.ok) {
        return { ok: true, message: `Conexión correcta con Google Gemini (${selectedModel}).` };
      }
      return { ok: false, message: `Google Gemini respondió con error ${res.status}. Revisa tu clave.` };
    } catch {
      return { ok: false, message: 'No se pudo conectar con Google Gemini.' };
    }
  }

  if (provider === 'openai') {
    const key = apiKey?.trim() || process.env.OPENAI_API_KEY?.trim();
    if (!key) return { ok: false, message: 'Introduce tu API key de OpenAI.' };
    const selectedModel = model?.trim() || 'gpt-4o-mini';
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: selectedModel,
          max_tokens: 8,
          messages: [{ role: 'user', content: 'Responde solo OK' }],
        }),
      });
      if (res.ok) {
        return { ok: true, message: `Conexión correcta con OpenAI (${selectedModel}).` };
      }
      return { ok: false, message: `OpenAI respondió con error ${res.status}. Revisa tu clave.` };
    } catch {
      return { ok: false, message: 'No se pudo conectar con OpenAI.' };
    }
  }

  return { ok: false, message: 'Proveedor no reconocido.' };
}
