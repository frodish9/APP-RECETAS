import { describe, expect, it } from 'vitest';
import {
  formatCulinaryAmount,
  formatIngredientQuantity,
  parseAmountToken,
  scaleAmount,
} from '../shared/fractions.js';

describe('Fracciones y escalado culinario', () => {
  it('interpreta fracciones ASCII, Unicode, mixtas y decimales con coma', () => {
    expect(parseAmountToken('1/2')).toBe(0.5);
    expect(parseAmountToken('3/4')).toBe(0.75);
    expect(parseAmountToken('1 1/2')).toBe(1.5);
    expect(parseAmountToken('1½')).toBe(1.5);
    expect(parseAmountToken('¼')).toBe(0.25);
    expect(parseAmountToken('2,5')).toBe(2.5);
    expect(parseAmountToken('250')).toBe(250);
  });

  it('formatea fracciones limpias para unidades culinarias y redondea gramos', () => {
    expect(formatCulinaryAmount(0.5, 'taza')).toBe('½');
    expect(formatCulinaryAmount(1.5, 'cda')).toBe('1 ½');
    expect(formatCulinaryAmount(0.25, 'cdta')).toBe('¼');
    expect(formatCulinaryAmount(0.3333, 'taza')).toBe('⅓');
    expect(formatCulinaryAmount(266.666, 'g')).toBe('265');
    expect(formatCulinaryAmount(45.4, 'ml')).toBe('45');
  });

  it('escala ingredientes de forma limpia al cambiar raciones', () => {
    expect(scaleAmount(2, 4, 2)).toBe(1);
    expect(formatIngredientQuantity(1, null, 'taza', 4, 2)).toBe('½ taza');
    expect(formatIngredientQuantity(300, null, 'g', 3, 6)).toBe('600 g');
    expect(formatIngredientQuantity(1, 2, 'cda', 2, 4)).toBe('2–4 cda');
  });
});
