import { formatCulinaryAmount, scaleAmount } from './fractions.js';
import { GROCERY_AISLES, type GroceryAisle, type Ingredient, type ShoppingItem } from './types.js';

export function normalizeIngredientKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(frescos?|frescas?|picados?|picadas?|laminados?|rallados?|maduros?|grandes?|medianos?|pequenos?|sin sal|virgen extra|al gusto)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeUnitConversion(amount: number, unit: string): { amount: number; unit: string } {
  const u = unit.trim().toLowerCase();
  if (u === 'kg') return { amount: amount * 1000, unit: 'g' };
  if (u === 'l') return { amount: amount * 1000, unit: 'ml' };
  if (u === 'cl') return { amount: amount * 10, unit: 'ml' };
  return { amount, unit: u };
}

function prettifyUnitAmount(amount: number, unit: string): { amount: number; unit: string } {
  if (unit === 'g' && amount >= 1000) {
    return { amount: Math.round((amount / 1000) * 100) / 100, unit: 'kg' };
  }
  if (unit === 'ml' && amount >= 1000) {
    return { amount: Math.round((amount / 1000) * 100) / 100, unit: 'l' };
  }
  return { amount, unit };
}

export function addIngredientsToShoppingList(
  existing: ShoppingItem[],
  ingredients: Ingredient[],
  recipeTitle: string,
  originalServings: number,
  targetServings: number
): ShoppingItem[] {
  const next = existing.map((item) => ({ ...item, fromRecipes: [...item.fromRecipes] }));

  for (const ing of ingredients) {
    const normalizedName = normalizeIngredientKey(ing.name) || ing.name.toLowerCase().trim();
    const scaled = scaleAmount(ing.amount, originalServings, targetServings);
    const unit = ing.unit.trim().toLowerCase();

    const existingMatch = next.find((item) => {
      if (item.checked) return false;
      if (item.normalizedName !== normalizedName) return false;
      const a = item.unit.trim().toLowerCase();
      if (a === unit) return true;
      const weightPair = (a === 'g' || a === 'kg') && (unit === 'g' || unit === 'kg');
      const volPair = (a === 'ml' || a === 'l' || a === 'cl') && (unit === 'ml' || unit === 'l' || unit === 'cl');
      return weightPair || volPair;
    });

    if (existingMatch) {
      if (existingMatch.amount !== null && scaled !== null) {
        const baseA = normalizeUnitConversion(existingMatch.amount, existingMatch.unit);
        const baseB = normalizeUnitConversion(scaled, unit);
        const combined = prettifyUnitAmount(baseA.amount + baseB.amount, baseA.unit);
        existingMatch.amount = combined.amount;
        existingMatch.unit = combined.unit;
      } else if (existingMatch.amount === null && scaled !== null) {
        existingMatch.amount = scaled;
        existingMatch.unit = unit;
      }
      if (recipeTitle && !existingMatch.fromRecipes.includes(recipeTitle)) {
        existingMatch.fromRecipes.push(recipeTitle);
      }
    } else {
      next.push({
        id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: ing.name,
        normalizedName,
        amount: scaled,
        unit,
        aisle: ing.aisle,
        checked: false,
        fromRecipes: recipeTitle ? [recipeTitle] : [],
      });
    }
  }

  return next;
}

export interface GroupedAisleSection {
  aisle: GroceryAisle;
  items: ShoppingItem[];
}

export function groupShoppingItemsByAisle(items: ShoppingItem[]): GroupedAisleSection[] {
  const map = new Map<GroceryAisle, ShoppingItem[]>();
  for (const aisle of GROCERY_AISLES) {
    map.set(aisle, []);
  }
  for (const item of items) {
    const bucket = map.get(item.aisle) ?? map.get('Otros')!;
    bucket.push(item);
  }
  return GROCERY_AISLES.map((aisle) => ({
    aisle,
    items: (map.get(aisle) ?? []).sort((a, b) => Number(a.checked) - Number(b.checked)),
  })).filter((section) => section.items.length > 0);
}

const AISLE_EMOJI: Record<GroceryAisle, string> = {
  'Frutas y verduras': '🥬',
  'Carnes y pescados': '🐟',
  'Lácteos y huevos': '🧀',
  'Panadería': '🥖',
  'Despensa y granos': '🫙',
  'Especias y aceites': '🫒',
  'Otros': '🛒',
};

export function formatShoppingListForWhatsApp(items: ShoppingItem[]): string {
  const pending = items.filter((i) => !i.checked);
  if (pending.length === 0) {
    return '🛒 *Lista de la compra — RecetaLink*\n\n¡Todo comprado!';
  }

  const sections = groupShoppingItemsByAisle(pending);
  const lines: string[] = ['🛒 *Lista de la compra — RecetaLink*', ''];

  for (const section of sections) {
    lines.push(`${AISLE_EMOJI[section.aisle]} *${section.aisle}*`);
    for (const item of section.items) {
      const qty = formatCulinaryAmount(item.amount, item.unit);
      const qtyPart = qty ? `${qty}${item.unit ? ` ${item.unit}` : ''} de ` : '';
      lines.push(`☐ ${qtyPart}${item.name}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
