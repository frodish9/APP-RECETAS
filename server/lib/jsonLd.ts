import * as cheerio from 'cheerio';
import {
  extractTimerSeconds,
  inferCategory,
  parseIngredientLine,
  type ParsedRecipeDraft,
} from '../../shared/culinaryEngine.js';
import type { RecipeStep, SocialPlatform } from '../../shared/types.js';

export function parseIsoDurationMinutes(iso: unknown): number | null {
  if (typeof iso !== 'string') return null;
  const trimmed = iso.trim().toUpperCase();
  const match = trimmed.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) {
    const plainMin = trimmed.match(/^(\d+)\s*(?:MIN|M)/);
    return plainMin ? Number(plainMin[1]) : null;
  }
  const days = Number(match[1] || 0);
  const hours = Number(match[2] || 0);
  const mins = Number(match[3] || 0);
  const secs = Number(match[4] || 0);
  const total = days * 1440 + hours * 60 + mins + Math.round(secs / 60);
  return total > 0 ? total : null;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isRecipeNode(node: Record<string, unknown>): boolean {
  const typeVal = node['@type'];
  if (typeof typeVal === 'string') {
    return typeVal.toLowerCase() === 'recipe' || typeVal.toLowerCase().endsWith('/recipe');
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === 'string' && (t.toLowerCase() === 'recipe' || t.toLowerCase().endsWith('/recipe'))
    );
  }
  return false;
}

function findRecipeObject(data: unknown): Record<string, unknown> | null {
  if (!data || typeof data !== 'object') return null;

  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findRecipeObject(item);
      if (found) return found;
    }
    return null;
  }

  const record = data as Record<string, unknown>;
  if (isRecipeNode(record)) return record;

  if (Array.isArray(record['@graph'])) {
    const found = findRecipeObject(record['@graph']);
    if (found) return found;
  }

  for (const val of Object.values(record)) {
    if (val && typeof val === 'object') {
      const found = findRecipeObject(val);
      if (found) return found;
    }
  }

  return null;
}

function extractImageUrl(raw: unknown): string | undefined {
  if (typeof raw === 'string' && raw.startsWith('http')) return raw;
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const found = extractImageUrl(entry);
      if (found) return found;
    }
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.url === 'string' && obj.url.startsWith('http')) return obj.url;
    if (typeof obj.contentUrl === 'string' && obj.contentUrl.startsWith('http')) return obj.contentUrl;
  }
  return undefined;
}

function extractAuthorName(raw: unknown): string | undefined {
  if (typeof raw === 'string') return raw.trim() || undefined;
  if (Array.isArray(raw) && raw.length > 0) return extractAuthorName(raw[0]);
  if (raw && typeof raw === 'object') {
    const name = (raw as Record<string, unknown>).name;
    if (typeof name === 'string') return name.trim() || undefined;
  }
  return undefined;
}

function extractServingsCount(raw: unknown): number {
  if (typeof raw === 'number' && raw >= 1 && raw <= 50) return Math.round(raw);
  if (Array.isArray(raw) && raw.length > 0) return extractServingsCount(raw[0]);
  if (typeof raw === 'string') {
    const m = raw.match(/(\d{1,2})/);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 50) return n;
    }
  }
  return 2;
}

function flattenInstructions(raw: unknown): string[] {
  if (!raw) return [];
  if (typeof raw === 'string') {
    return raw
      .split(/\n+/)
      .map((s) => decodeHtmlEntities(s))
      .filter((s) => s.length > 4);
  }
  if (Array.isArray(raw)) {
    const result: string[] = [];
    for (const item of raw) {
      result.push(...flattenInstructions(item));
    }
    return result;
  }
  if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.itemListElement)) {
      return flattenInstructions(obj.itemListElement);
    }
    const text = typeof obj.text === 'string' ? obj.text : typeof obj.name === 'string' ? obj.name : '';
    const cleaned = decodeHtmlEntities(text);
    return cleaned.length > 4 ? [cleaned] : [];
  }
  return [];
}

export function extractJsonLdRecipe(
  html: string,
  sourceUrl: string,
  platform: SocialPlatform
): ParsedRecipeDraft | null {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]');

  let recipeNode: Record<string, unknown> | null = null;
  scripts.each((_, el) => {
    if (recipeNode) return;
    const rawJson = $(el).contents().text().trim();
    if (!rawJson) return;
    try {
      const parsed = JSON.parse(rawJson);
      const found = findRecipeObject(parsed);
      if (found) recipeNode = found;
    } catch {
      // Ignore malformed JSON-LD script tags
    }
  });

  if (!recipeNode) return null;

  const node = recipeNode as Record<string, unknown>;
  const rawIngredients = Array.isArray(node.recipeIngredient)
    ? node.recipeIngredient.filter((x): x is string => typeof x === 'string')
    : Array.isArray(node.ingredients)
      ? node.ingredients.filter((x): x is string => typeof x === 'string')
      : [];

  const stepTexts = flattenInstructions(node.recipeInstructions);

  if (rawIngredients.length === 0 && stepTexts.length === 0) {
    return null;
  }

  const title =
    typeof node.name === 'string' ? decodeHtmlEntities(node.name) : 'Receta importada';
  const description =
    typeof node.description === 'string'
      ? decodeHtmlEntities(node.description).slice(0, 280)
      : `Receta extraída de ${sourceUrl}`;

  const ingredients = rawIngredients.map((line, i) =>
    parseIngredientLine(decodeHtmlEntities(line), i)
  );

  const steps: RecipeStep[] = stepTexts.map((instruction, i) => ({
    id: `step-${i + 1}-${Math.random().toString(36).slice(2, 7)}`,
    stepNumber: i + 1,
    instruction,
    timerSeconds: extractTimerSeconds(instruction),
  }));

  const prepTimeMinutes = parseIsoDurationMinutes(node.prepTime);
  const cookTimeMinutes =
    parseIsoDurationMinutes(node.cookTime) ?? parseIsoDurationMinutes(node.totalTime);

  return {
    title,
    description,
    imageUrl: extractImageUrl(node.image) || '/images/recipes/shakshuka-mediterranea.jpg',
    sourceUrl,
    platform,
    authorName: extractAuthorName(node.author),
    category: inferCategory(`${title} ${description} ${rawIngredients.join(' ')}`),
    servings: extractServingsCount(node.recipeYield),
    prepTimeMinutes,
    cookTimeMinutes,
    ingredients,
    steps,
    extractionMethod: 'schema.org/Recipe (JSON-LD)',
  };
}
