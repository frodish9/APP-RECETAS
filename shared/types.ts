export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'x'
  | 'youtube'
  | 'pinterest'
  | 'blog'
  | 'manual';

export type RecipeCategory =
  | 'Desayunos'
  | 'Comidas'
  | 'Cenas'
  | 'Postres'
  | 'Saludable'
  | 'Panadería'
  | 'Salsas y básicos'
  | 'Bebidas';

export type GroceryAisle =
  | 'Frutas y verduras'
  | 'Carnes y pescados'
  | 'Lácteos y huevos'
  | 'Despensa y granos'
  | 'Especias y aceites'
  | 'Panadería'
  | 'Otros';

export interface Ingredient {
  id: string;
  amount: number | null;
  amountMax?: number | null;
  unit: string;
  name: string;
  notes?: string;
  aisle: GroceryAisle;
  raw?: string;
}

export interface RecipeStep {
  id: string;
  stepNumber: number;
  instruction: string;
  timerSeconds: number | null;
}

export interface Recipe {
  id: string;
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
  isFavorite: boolean;
  notes?: string;
  extractionMethod?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  normalizedName: string;
  amount: number | null;
  unit: string;
  aisle: GroceryAisle;
  checked: boolean;
  fromRecipes: string[];
}

export type AIProvider = 'local' | 'gemini' | 'openai';

export interface AISettings {
  provider: AIProvider;
  geminiApiKey: string;
  geminiModel: string;
  openaiApiKey: string;
  openaiModel: string;
}

export interface BackupPayload {
  app: 'RecetaLink';
  version: number;
  exportedAt: string;
  recipes: Recipe[];
  shoppingList: ShoppingItem[];
}

export interface ImportRequestPayload {
  url?: string;
  pastedText?: string;
  titleOverride?: string;
  imageUrlOverride?: string;
  platformOverride?: SocialPlatform;
  demoId?: string;
  aiSettings?: {
    provider: AIProvider;
    apiKey?: string;
    model?: string;
  };
}

export interface ImportResponsePayload {
  ok: boolean;
  blocked?: boolean;
  blockedReason?: string;
  platform: SocialPlatform;
  extractionLayers: string[];
  usedAI?: AIProvider;
  partialMeta?: {
    title?: string;
    description?: string;
    imageUrl?: string;
    authorName?: string;
    sourceUrl?: string;
  };
  recipe?: Omit<Recipe, 'id' | 'isFavorite' | 'createdAt' | 'updatedAt'>;
  error?: string;
}

export const RECIPE_CATEGORIES: RecipeCategory[] = [
  'Desayunos',
  'Comidas',
  'Cenas',
  'Postres',
  'Saludable',
  'Panadería',
  'Salsas y básicos',
  'Bebidas',
];

export const GROCERY_AISLES: GroceryAisle[] = [
  'Frutas y verduras',
  'Carnes y pescados',
  'Lácteos y huevos',
  'Panadería',
  'Despensa y granos',
  'Especias y aceites',
  'Otros',
];
