import { describe, expect, it } from 'vitest';
import {
  classifyGroceryAisle,
  extractTimerSeconds,
  parseIngredientLine,
  parseRecipeFromText,
} from '../shared/culinaryEngine.js';
import { QUICK_DEMO_SAMPLES } from '../shared/platforms.js';

describe('Motor culinario inteligente gratuito', () => {
  it('extrae cantidad, fracción, unidad, nombre, notas y pasillo de cada ingrediente', () => {
    const ing1 = parseIngredientLine('- 1 1/2 cucharaditas de pimentón ahumado');
    expect(ing1.amount).toBe(1.5);
    expect(ing1.unit).toBe('cdta');
    expect(ing1.name).toBe('Pimentón ahumado');
    expect(ing1.aisle).toBe('Especias y aceites');

    const ing2 = parseIngredientLine('• 300 g de tomates cherry (partidos por la mitad)');
    expect(ing2.amount).toBe(300);
    expect(ing2.unit).toBe('g');
    expect(ing2.name).toBe('Tomates cherry');
    expect(ing2.notes).toBe('partidos por la mitad');
    expect(ing2.aisle).toBe('Frutas y verduras');

    const ing3 = parseIngredientLine('Media cebolla dulce');
    expect(ing3.amount).toBe(0.5);
    expect(ing3.name).toBe('Cebolla dulce');
  });

  it('detecta temporizadores en segundos, minutos, rangos y horas', () => {
    expect(extractTimerSeconds('Hornea durante 25 minutos a 200 °C.')).toBe(1500);
    expect(extractTimerSeconds('Cocina a fuego lento 1 hora y 15 minutos.')).toBe(4500);
    expect(extractTimerSeconds('Saltea 45 segundos sin dejar de remover.')).toBe(45);
    expect(extractTimerSeconds('Cuece entre 8-10 min hasta que espese.')).toBe(540);
    expect(extractTimerSeconds('Sirve en un molde de 22 cm.')).toBeNull();
  });

  it('clasifica ingredientes en pasillos del supermercado', () => {
    expect(classifyGroceryAisle('Lomos de salmón')).toBe('Carnes y pescados');
    expect(classifyGroceryAisle('Queso ricotta')).toBe('Lácteos y huevos');
    expect(classifyGroceryAisle('Harina de trigo')).toBe('Despensa y granos');
    expect(classifyGroceryAisle('Pan de masa madre')).toBe('Panadería');
    expect(classifyGroceryAisle('Ajo en polvo')).toBe('Especias y aceites');
  });

  it('estructura correctamente las 3 recetas de demostración en 1 clic sin API key', () => {
    for (const demo of QUICK_DEMO_SAMPLES) {
      const parsed = parseRecipeFromText(demo.rawText, {
        imageUrl: demo.imageUrl,
        sourceUrl: demo.url,
        platform: demo.platform,
        authorName: demo.authorName,
      });

      expect(parsed.title.length).toBeGreaterThan(5);
      expect(parsed.ingredients.length).toBeGreaterThanOrEqual(7);
      expect(parsed.steps.length).toBeGreaterThanOrEqual(4);
      expect(parsed.steps.some((s) => s.timerSeconds !== null && s.timerSeconds > 0)).toBe(true);
      // Social noise hashtags stripped
      expect(parsed.steps.every((s) => !s.instruction.includes('#recetas'))).toBe(true);
      if (demo.id === 'demo-instagram-tacos') {
        expect(parsed.category).toBe('Cenas');
      }
    }
  });
});
