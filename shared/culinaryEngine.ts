import { parseAmountToken } from './fractions.js';
import type {
  GroceryAisle,
  Ingredient,
  RecipeCategory,
  RecipeStep,
  SocialPlatform,
} from './types.js';

export interface ParsedRecipeDraft {
  title: string;
  description: string;
  imageUrl: string;
  sourceUrl: string;
  platform: SocialPlatform;
  authorName?: string;
  category: RecipeCategory;
  servings: number;
  prepTimeMinutes: number | null;
  cookTimeMinutes: number | null;
  ingredients: Ingredient[];
  steps: RecipeStep[];
  notes?: string;
  extractionMethod?: string;
}

const UNIT_CANONICAL_MAP: Array<{ pattern: RegExp; canonical: string }> = [
  { pattern: /^(kilogramos?|kilos?|kgs?)\b\.?/i, canonical: 'kg' },
  { pattern: /^(gramos?|grs?|g)\b\.?/i, canonical: 'g' },
  { pattern: /^(mililitros?|mls?|cc)\b\.?/i, canonical: 'ml' },
  { pattern: /^(centilitros?|cls?)\b\.?/i, canonical: 'cl' },
  { pattern: /^(litros?|lts?|l)\b\.?/i, canonical: 'l' },
  { pattern: /^(cucharadas?\s+soperas?|cucharadas?|cdas?\.?|cdas|tbsp\.?|tablespoons?)\b\.?/i, canonical: 'cda' },
  { pattern: /^(cucharaditas?\s+de\s+caf[eé]|cucharaditas?|cdtas?\.?|cditas?\.?|tsp\.?|teaspoons?)\b\.?/i, canonical: 'cdta' },
  { pattern: /^(tazas?|cups?)\b\.?/i, canonical: 'taza' },
  { pattern: /^(vasos?)\b\.?/i, canonical: 'vaso' },
  { pattern: /^(pizcas?|pinch(?:es)?)\b\.?/i, canonical: 'pizca' },
  { pattern: /^(dientes?|cloves?)\b\.?/i, canonical: 'diente' },
  { pattern: /^(ramas?|ramitas?|sprigs?)\b\.?/i, canonical: 'rama' },
  { pattern: /^(hojas?|leaves?)\b\.?/i, canonical: 'hoja' },
  { pattern: /^(rebanadas?|rodajas?|slices?)\b\.?/i, canonical: 'rebanada' },
  { pattern: /^(latas?|botes?|cans?)\b\.?/i, canonical: 'lata' },
  { pattern: /^(paquetes?|sobres?|packs?|packages?)\b\.?/i, canonical: 'paquete' },
  { pattern: /^(pu[ñn]ados?|handfuls?)\b\.?/i, canonical: 'puñado' },
  { pattern: /^(chorritos?|chorros?|splash(?:es)?)\b\.?/i, canonical: 'chorrito' },
  { pattern: /^(bolas?|balls?)\b\.?/i, canonical: 'bola' },
  { pattern: /^(filetes?|lomos?|pechugas?)\b\.?/i, canonical: 'filete' },
  { pattern: /^(onzas?|oz)\b\.?/i, canonical: 'oz' },
  { pattern: /^(libras?|lbs?)\b\.?/i, canonical: 'lb' },
  { pattern: /^(unidades?|uds?\.?|piezas?)\b\.?/i, canonical: 'ud' },
];

const AISLE_KEYWORDS: Array<{ aisle: GroceryAisle; keywords: RegExp }> = [
  {
    aisle: 'Especias y aceites',
    keywords:
      /\b(aceite|vinagre|sal|pimienta|piment[oó]n|comino|or[eé]gano|canela|cardamomo|c[uú]rcuma|curry|nuez moscada|cayena|chiles?|chipotle|ajo en polvo|cebolla en polvo|laurel|mostaza|miel|salsa de soja|soja|siracha|tabasco|vainilla|extracto|azafr[aá]n|s[eé]samo)\b/i,
  },
  {
    aisle: 'Frutas y verduras',
    keywords:
      /\b(tomates?|cebollas?|ajos?|pimientos?|aguacates?|limas?|lim[oó]n(?:es)?|naranjas?|coliflor(?:es)?|esp[aá]rragos?|cilantro|perejil|albahaca|eneldo|espinacas?|lechugas?|zanahorias?|patatas?|papas?|calabac[ií]n(?:es)?|berenjenas?|champi[ñn][oó]n(?:es)?|setas?|br[oó]coli|pepinos?|manzanas?|pl[aá]tanos?|fresas?|frambuesas?|moras?|ar[aá]ndanos?|frutos rojos|jengibre|puerros?|apio|r[uú]cula|cebollino|hierbabuena|menta|romero|tomillo|calabazas?|boniatos?|ma[ií]z dulce|guisantes?)\b/i,
  },
  {
    aisle: 'Carnes y pescados',
    keywords:
      /\b(salm[oó]n(?:es)?|pollo|ternera|cerdo|carne|jam[oó]n|bacon|beicon|chorizo|at[uú]n|merluza|bacalao|gambas?|langostinos?|calamar(?:es)?|pulpo|pavo|lomos?|solomillos?|pechugas?|costillas?|hamburguesas?|salchichas?|pescado|marisco|anchoas?|boquer[oó]n(?:es)?|mejill[oó]n(?:es)?)\b/i,
  },
  {
    aisle: 'Lácteos y huevos',
    keywords:
      /\b(huevos?|quesos?|feta|ricotta|burrata|mozzarella|parmesano|parmigiano|cheddar|crema de queso|queso crema|nata|crema de leche|leche|yogur(?:es)?|mantequilla|k[eé]fir|mascarpone|reques[oó]n|bechamel)\b/i,
  },
  {
    aisle: 'Panadería',
    keywords:
      /\b(pan(?:es)?|hogaza|baguette|masa madre|tortillas? de ma[ií]z|tortillas? de trigo|brioche|pita|focaccia|pan rallado|hojaldre|masa quebrada|croissants?|bizcochos?)\b/i,
  },
  {
    aisle: 'Despensa y granos',
    keywords:
      /\b(harina|az[uú]car|arroz|pasta|rigatoni|espaguetis?|macarrones|[ñn]oquis|gnocchi|lentejas?|garbanzos?|alubias?|frijoles?|avena|quinoa|cusc[uú]s|levadura|polvo de hornear|bicarbonato|maicena|cacao|chocolate|almendras?|nueces|nuez|avellanas?|pistachos?|pi[ñn][oó]n(?:es)?|cacahuetes?|tomate triturado|tomate frito|caldo|leche de coco|caf[eé]|t[eé]|mermelada|aceitunas?|alcaparras?|tahini)\b/i,
  },
];

const CATEGORY_KEYWORDS: Array<{ category: RecipeCategory; keywords: RegExp }> = [
  {
    category: 'Postres',
    keywords:
      /\b(tarta|pastel|bizcocho|cheesecake|galleta|brownie|flan|tiramis[uú]|helado|mousse|postre|dulce|magdalena|muffin|crepe|tortita|natilla|arroz con leche|cookie|cake)\b/i,
  },
  {
    category: 'Panadería',
    keywords: /\b(pan casero|focaccia|brioche|masa madre|bollo|empanada|pizza|baguette|croissant)\b/i,
  },
  {
    category: 'Desayunos',
    keywords: /\b(desayuno|brunch|shakshuka|tostada|porridge|avena|granola|huevos revueltos|pancake|tortitas|batido matinal|bowl de yogur)\b/i,
  },
  {
    category: 'Bebidas',
    keywords: /\b(smoothie|batido|limonada|c[oó]ctel|caf[eé] helado|matcha|infusi[oó]n|sangr[ií]a|horchata)\b/i,
  },
  {
    category: 'Salsas y básicos',
    keywords: /\b(salsa casera|pesto|alioli|mayonesa|vinagreta|hummus|guacamole|chimichurri|sofrito|caldo base|encurtido)\b/i,
  },
  {
    category: 'Cenas',
    keywords: /\b(cena|tacos?|salm[oó]n|tortilla|fajitas?|wraps?|sopa|crema|salteado|[ñn]oquis|gnocchi)\b/i,
  },
  {
    category: 'Saludable',
    keywords: /\b(ensalada|bowl|quinoa|poke|saludable|fit|vegano|vegetariano|coliflor|crema de verduras)\b/i,
  },
];

const SOCIAL_NOISE_LINE_PATTERNS: RegExp[] = [
  /^(#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]+\s*)+$/,
  /(s[ií]gueme|follow me|guarda este|save this|dale like|dale me gusta|comenta ["“]?receta|link en (mi )?bio|enlace en (la )?bio|etiqueta a|suscr[ií]bete|activa la campanita)/i,
  /^(ver m[aá]s|read more|see more|m[aá]s recetas en)\b/i,
];

const INGREDIENTS_HEADER_RE =
  /^(?:[^\wáéíóúñ]*)(ingredientes?|ingredients?|para la masa|para la salsa|para el relleno|qu[eé] necesitas|necesitas|lista de ingredientes)\s*:?$/i;

const STEPS_HEADER_RE =
  /^(?:[^\wáéíóúñ]*)(preparaci[oó]n|elaboraci[oó]n|paso a paso|pasos|instrucciones|c[oó]mo hacerlo|c[oó]mo se hace|modo de preparaci[oó]n|directions?|instructions?|method|steps?)\s*:?$/i;

const ACTION_VERB_RE =
  /\b(precalienta|calienta|mezcla|bate|a[ñn]ade|incorpora|agrega|hornea|cocina|sofr[ií]e|dora|saltea|hierve|corta|pica|trocea|tritura|vierte|sirve|deja|retira|escurre|tapa|cuece|asa|ralla|exprime|engrasa|forra|tamiza|monta|rompe|reparte|aparta|coloca|extiende|preheat|heat|mix|whisk|add|bake|cook|saute|boil|chop|serve|pour)\b/i;

export function classifyGroceryAisle(name: string): GroceryAisle {
  for (const entry of AISLE_KEYWORDS) {
    if (entry.keywords.test(name)) {
      return entry.aisle;
    }
  }
  return 'Otros';
}

export function inferCategory(text: string): RecipeCategory {
  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.keywords.test(text)) {
      return entry.category;
    }
  }
  return 'Comidas';
}

/**
 * Extracts a single actionable cooking timer duration (in seconds) from a step text.
 * Example: "Hornea 25 minutos" -> 1500, "1 hora y 15 min" -> 4500, "45 segundos" -> 45.
 */
export function extractTimerSeconds(instruction: string): number | null {
  const text = instruction.toLowerCase();

  // Combined hours + minutes: "1 hora y 15 minutos", "1h 30min"
  const hmMatch = text.match(
    /(\d+(?:[.,]\d+)?)\s*(?:horas?|hrs?|h)\s*(?:y\s*)?(\d+)\s*(?:minutos?|mins?|m)\b/i
  );
  if (hmMatch) {
    const hours = Number(hmMatch[1].replace(',', '.'));
    const mins = Number(hmMatch[2]);
    const total = Math.round(hours * 3600 + mins * 60);
    return total > 0 && total <= 24 * 3600 ? total : null;
  }

  // Hours only: "2 horas", "1,5 horas"
  const hMatch = text.match(/(\d+(?:[.,]\d+)?)(?:\s*(?:[-–a]|o)\s*(\d+(?:[.,]\d+)?))?\s*(?:horas?|hrs?)\b/i);
  if (hMatch) {
    const first = Number(hMatch[1].replace(',', '.'));
    const second = hMatch[2] ? Number(hMatch[2].replace(',', '.')) : first;
    const avg = (first + second) / 2;
    const total = Math.round(avg * 3600);
    return total > 0 && total <= 24 * 3600 ? total : null;
  }

  // Minutes (including ranges like "15-20 minutos" or "8 a 10 min")
  const mMatch = text.match(
    /(\d+(?:[.,]\d+)?)(?:\s*(?:[-–]|a|o)\s*(\d+(?:[.,]\d+)?))?\s*(?:minutos?|mins?|min\.?)\b/i
  );
  if (mMatch) {
    const first = Number(mMatch[1].replace(',', '.'));
    const second = mMatch[2] ? Number(mMatch[2].replace(',', '.')) : first;
    const picked = second > first ? Math.round((first + second) / 2) : first;
    const total = Math.round(picked * 60);
    return total > 0 && total <= 12 * 3600 ? total : null;
  }

  // Seconds: "45 segundos", "30 seg"
  const sMatch = text.match(
    /(\d+)(?:\s*(?:[-–]|a|o)\s*(\d+))?\s*(?:segundos?|segs?|seg\.?)\b/i
  );
  if (sMatch) {
    const first = Number(sMatch[1]);
    const second = sMatch[2] ? Number(sMatch[2]) : first;
    const picked = second > first ? Math.round((first + second) / 2) : first;
    return picked >= 5 && picked <= 3600 ? picked : null;
  }

  return null;
}

/**
 * Strips leading bullet icons/emojis and trailing hashtags from a line.
 */
function stripDecorativePrefix(line: string): string {
  return line
    .replace(/^\s*[-•*▪︎▫︎▸►✓✔︎☑️🔸🔹🟢🟠🍅🧄🧂🌿🍋✨🥘🍳]+\s*/u, '')
    .replace(/\s+#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]+/g, '')
    .trim();
}

function stripStepNumberPrefix(line: string): string {
  return line
    .replace(/^\s*(?:paso\s*)?\d+\s*[.):\-–]\s*/i, '')
    .replace(/^\s*[1-9]️⃣\s*/u, '')
    .trim();
}

/**
 * Parses a single raw ingredient string into structured amount, unit, name, notes, and aisle.
 */
export function parseIngredientLine(rawLine: string, index = 0): Ingredient {
  const cleaned = stripDecorativePrefix(rawLine).replace(/\s+/g, ' ').trim();

  // Regex for leading quantity (supports "1 1/2", "1½", "1/2", "2-3", "2,5", "½")
  const qtyPattern =
    /^(?:aprox\.?\s*)?(\d+\s+\d+\s*\/\s*\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\s*\/\s*\d+|[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:[.,]\d+)?)(?:\s*(?:[-–]|a)\s*(\d+\s+\d+\s*\/\s*\d+|\d+\s*\/\s*\d+|[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:[.,]\d+)?))?\s*(.*)$/i;

  let amount: number | null = null;
  let amountMax: number | null = null;
  let rest = cleaned;

  const qtyMatch = cleaned.match(qtyPattern);
  if (qtyMatch) {
    const parsedMin = parseAmountToken(qtyMatch[1]);
    if (parsedMin !== null) {
      amount = parsedMin;
      if (qtyMatch[2]) {
        const parsedMax = parseAmountToken(qtyMatch[2]);
        if (parsedMax !== null && parsedMax > parsedMin) {
          amountMax = parsedMax;
        }
      }
      rest = qtyMatch[3].trim();
    }
  }

  // Handle "Un chorrito de...", "Una pizca de...", "Media cebolla", "Medio limón"
  if (amount === null) {
    const halfMatch = cleaned.match(/^(?:media|medio)\s+(.+)$/i);
    if (halfMatch) {
      amount = 0.5;
      rest = halfMatch[1].trim();
    } else {
      const indefiniteUnit = cleaned.match(/^(?:un|una)\s+(pizca|chorrito|pu[ñn]ado|rama|diente|hoja|lata|paquete|bola|vaso|taza|cucharada|cucharadita)\b\s*(.*)$/i);
      if (indefiniteUnit) {
        amount = 1;
        rest = `${indefiniteUnit[1]} ${indefiniteUnit[2]}`.trim();
      }
    }
  }

  // Match unit at the start of `rest`
  let unit = '';
  for (const entry of UNIT_CANONICAL_MAP) {
    const m = rest.match(entry.pattern);
    if (m) {
      unit = entry.canonical;
      rest = rest.slice(m[0].length).trim();
      break;
    }
  }

  // Strip Spanish/English connector "de " / "del " / "of "
  rest = rest.replace(/^(?:de\s+|del\s+|of\s+)/i, '').trim();

  // Separate optional parenthetical notes e.g. "burrata fresca (125 g)" or "ajo (laminado)"
  let notes: string | undefined;
  const parenMatch = rest.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch && parenMatch[1].trim().length >= 2) {
    rest = parenMatch[1].trim();
    notes = parenMatch[2].trim();
  }

  // If still empty name, fall back to cleaned line
  const finalName = rest || cleaned;
  const capitalizedName = finalName.charAt(0).toUpperCase() + finalName.slice(1);

  return {
    id: `ing-${index + 1}-${Math.random().toString(36).slice(2, 7)}`,
    amount,
    amountMax,
    unit,
    name: capitalizedName,
    notes,
    aisle: classifyGroceryAisle(finalName),
    raw: cleaned,
  };
}

function extractServings(text: string): number {
  const patterns = [
    /(?:para|rinde|da para|porciones?|raciones?|personas?|comensales?|serves?|yield)\s*:?\s*(\d{1,2})\b/i,
    /\b(\d{1,2})\s*(?:personas?|raciones?|porciones?|comensales?|servings?)\b/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 40) return n;
    }
  }
  return 2;
}

function extractMetadataTimes(text: string): { prep: number | null; cook: number | null } {
  let prep: number | null = null;
  let cook: number | null = null;

  const prepMatch = text.match(
    /(?:prep(?:araci[oó]n)?|tiempo de preparaci[oó]n)\s*:?\s*(\d{1,3})\s*(?:min|minutos?|m)\b/i
  );
  if (prepMatch) prep = Number(prepMatch[1]);

  const cookMatch = text.match(
    /(?:cocci[oó]n|horno|horneado|fuego|cook(?:ing)?\s*time)\s*:?\s*(\d{1,3})\s*(?:min|minutos?|m)\b/i
  );
  if (cookMatch) cook = Number(cookMatch[1]);

  if (prep === null && cook === null) {
    const readyMatch = text.match(/(?:lista?\s+en|en\s+solo|total)\s*:?\s*(\d{1,3})\s*(?:min|minutos?)\b/i);
    if (readyMatch) {
      cook = Number(readyMatch[1]);
    }
  }

  return { prep, cook };
}

function isLikelyIngredientLine(line: string): boolean {
  const clean = stripDecorativePrefix(line);
  if (!clean || clean.length > 130) return false;
  if (/^\d+[.)]\s+/.test(line.trim()) && clean.length > 55) return false;

  // Starts with quantity or fraction
  if (/^(\d+|[¼½¾⅓⅔⅛]|media?\s+|un[ao]?\s+(pizca|chorrito|pu[ñn]ado|diente|rama))/i.test(clean)) {
    return !ACTION_VERB_RE.test(clean.split(' ').slice(0, 4).join(' '));
  }

  // Common short seasoning lines like "Sal y pimienta al gusto"
  if (clean.length <= 55 && /\b(sal|pimienta|aceite|agua|ralladura|al gusto|albahaca|cilantro|perejil|orégano)\b/i.test(clean)) {
    return !ACTION_VERB_RE.test(clean);
  }

  return false;
}

function isLikelyStepLine(line: string): boolean {
  const trimmed = line.trim();
  if (/^(?:paso\s*)?\d+[.):\-–]\s+/i.test(trimmed)) return true;
  if (/^[1-9]️⃣/u.test(trimmed)) return true;
  const clean = stripDecorativePrefix(trimmed);
  if (clean.length >= 45 && ACTION_VERB_RE.test(clean)) return true;
  return false;
}

export interface SmartParseOptions {
  titleOverride?: string;
  descriptionOverride?: string;
  imageUrl?: string;
  sourceUrl?: string;
  platform?: SocialPlatform;
  authorName?: string;
  extractionMethod?: string;
}

/**
 * Main zero-API-key Smart Culinary Engine:
 * Converts unstructured social captions, video descriptions, subtitles, or notes into a clean structured Recipe draft.
 */
export function parseRecipeFromText(
  rawText: string,
  options: SmartParseOptions = {}
): ParsedRecipeDraft {
  const normalizedText = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .trim();

  const rawLines = normalizedText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .filter((l) => !SOCIAL_NOISE_LINE_PATTERNS.some((re) => re.test(l)));

  const servings = extractServings(normalizedText);
  const { prep, cook } = extractMetadataTimes(normalizedText);

  let mode: 'preamble' | 'ingredients' | 'steps' = 'preamble';
  const preambleLines: string[] = [];
  const ingredientLines: string[] = [];
  const stepLines: string[] = [];

  for (const line of rawLines) {
    if (INGREDIENTS_HEADER_RE.test(line)) {
      mode = 'ingredients';
      continue;
    }
    if (STEPS_HEADER_RE.test(line)) {
      mode = 'steps';
      continue;
    }

    // Inline header like "Ingredientes: 2 huevos, 100g harina..."
    const inlineIng = line.match(/^(?:[^\wáéíóúñ]*)(?:ingredientes?|ingredients?)\s*:\s*(.+)$/i);
    if (inlineIng) {
      mode = 'ingredients';
      const parts = inlineIng[1].split(/[•·;]|,\s*(?=\d|[¼½¾⅓⅔])/).map((p) => p.trim()).filter(Boolean);
      ingredientLines.push(...parts);
      continue;
    }

    const inlineStep = line.match(/^(?:[^\wáéíóúñ]*)(?:preparaci[oó]n|elaboraci[oó]n|pasos?|instrucciones?|method|directions?)\s*:\s*(.+)$/i);
    if (inlineStep) {
      mode = 'steps';
      stepLines.push(inlineStep[1].trim());
      continue;
    }

    if (mode === 'ingredients') {
      if (isLikelyStepLine(line) && ingredientLines.length >= 2) {
        mode = 'steps';
        stepLines.push(line);
      } else {
        ingredientLines.push(line);
      }
    } else if (mode === 'steps') {
      stepLines.push(line);
    } else {
      if (isLikelyIngredientLine(line) && preambleLines.length >= 1) {
        mode = 'ingredients';
        ingredientLines.push(line);
      } else if (isLikelyStepLine(line) && preambleLines.length >= 1) {
        mode = 'steps';
        stepLines.push(line);
      } else {
        preambleLines.push(line);
      }
    }
  }

  // Fallback if everything landed in preamble (e.g. single paragraph transcript)
  if (ingredientLines.length === 0 && stepLines.length === 0 && preambleLines.length > 0) {
    const sentences = normalizedText
      .replace(/#[a-zA-Z0-9_áéíóúñÁÉÍÓÚÑ]+/g, '')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 15);

    for (const sentence of sentences) {
      if (isLikelyIngredientLine(sentence)) {
        ingredientLines.push(sentence);
      } else if (ACTION_VERB_RE.test(sentence)) {
        stepLines.push(sentence);
      }
    }
  }

  const rawTitle =
    options.titleOverride?.trim() ||
    stripDecorativePrefix(preambleLines[0] || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .trim() ||
    'Receta importada';

  const cleanTitle = rawTitle.length > 92 ? `${rawTitle.slice(0, 89).trim()}…` : rawTitle;

  const inferredDescription =
    options.descriptionOverride?.trim() ||
    preambleLines
      .slice(1)
      .map((l) => stripDecorativePrefix(l))
      .filter(Boolean)
      .join(' ')
      .slice(0, 260) ||
    `Receta preparada y organizada automáticamente con RecetaLink para ${servings} ${servings === 1 ? 'ración' : 'raciones'}.`;

  const ingredients: Ingredient[] = ingredientLines
    .map((l) => stripDecorativePrefix(l))
    .filter((l) => l.length >= 2)
    .map((l, idx) => parseIngredientLine(l, idx));

  const steps: RecipeStep[] = stepLines
    .map((l) => stripStepNumberPrefix(stripDecorativePrefix(l)))
    .filter((l) => l.length >= 6)
    .map((instruction, idx) => ({
      id: `step-${idx + 1}-${Math.random().toString(36).slice(2, 7)}`,
      stepNumber: idx + 1,
      instruction,
      timerSeconds: extractTimerSeconds(instruction),
    }));

  // Estimate cook time from step timers if not explicitly declared
  const timerMinutesSum = Math.round(
    steps.reduce((acc, s) => acc + (s.timerSeconds ?? 0), 0) / 60
  );
  const finalCookTime = cook ?? (timerMinutesSum > 0 ? timerMinutesSum : null);

  const category = inferCategory(`${cleanTitle} ${inferredDescription} ${ingredientLines.join(' ')}`);

  return {
    title: cleanTitle,
    description: inferredDescription,
    imageUrl: options.imageUrl || '/images/recipes/shakshuka-mediterranea.jpg',
    sourceUrl: options.sourceUrl || '',
    platform: options.platform || 'manual',
    authorName: options.authorName,
    category,
    servings,
    prepTimeMinutes: prep,
    cookTimeMinutes: finalCookTime,
    ingredients,
    steps,
    extractionMethod: options.extractionMethod || 'Motor culinario local gratuito',
  };
}
