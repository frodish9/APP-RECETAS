import type { AISettings, BackupPayload, Recipe, ShoppingItem } from '../../shared/types';
import { INITIAL_RECIPES } from '../data/initialRecipes';

const RECIPES_KEY = 'recetalink_recipes_v2';
const SHOPPING_KEY = 'recetalink_shopping_v2';
const AI_SETTINGS_KEY = 'recetalink_ai_settings_v2';

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'local',
  geminiApiKey: '',
  geminiModel: 'gemini-2.0-flash',
  openaiApiKey: '',
  openaiModel: 'gpt-4o-mini',
};

export function loadRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(RECIPES_KEY);
    if (!raw) {
      localStorage.setItem(RECIPES_KEY, JSON.stringify(INITIAL_RECIPES));
      return INITIAL_RECIPES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as Recipe[];
    }
  } catch {
    // Fallback to initial recipes
  }
  return INITIAL_RECIPES;
}

export function saveRecipes(recipes: Recipe[]): void {
  try {
    localStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
  } catch {
    // Storage quota exceeded or restricted mode
  }
}

export function loadShoppingList(): ShoppingItem[] {
  try {
    const raw = localStorage.getItem(SHOPPING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShoppingItem[]) : [];
  } catch {
    return [];
  }
}

export function saveShoppingList(items: ShoppingItem[]): void {
  try {
    localStorage.setItem(SHOPPING_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage error
  }
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AISettings>;
    return {
      ...DEFAULT_AI_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function saveAISettings(settings: AISettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function createBackupJson(recipes: Recipe[], shoppingList: ShoppingItem[]): string {
  const payload: BackupPayload = {
    app: 'RecetaLink',
    version: 2,
    exportedAt: new Date().toISOString(),
    recipes,
    shoppingList,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(rawText: string): { recipes: Recipe[]; shoppingList: ShoppingItem[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo seleccionado no es un JSON válido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato de copia de seguridad no reconocido.');
  }

  const obj = parsed as Partial<BackupPayload>;
  if (!Array.isArray(obj.recipes)) {
    throw new Error('La copia de seguridad no contiene una lista válida de recetas.');
  }

  const validRecipes = obj.recipes.filter(
    (r): r is Recipe =>
      Boolean(r && typeof r === 'object' && typeof r.title === 'string' && Array.isArray(r.ingredients))
  );

  const validShopping = Array.isArray(obj.shoppingList)
    ? obj.shoppingList.filter(
        (item): item is ShoppingItem =>
          Boolean(item && typeof item === 'object' && typeof item.name === 'string')
      )
    : [];

  return {
    recipes: validRecipes,
    shoppingList: validShopping,
  };
}
