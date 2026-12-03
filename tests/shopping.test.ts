import { describe, expect, it } from 'vitest';
import {
  addIngredientsToShoppingList,
  formatShoppingListForWhatsApp,
  groupShoppingItemsByAisle,
} from '../shared/shopping.js';
import type { Ingredient } from '../shared/types.js';

describe('Lista de la compra agrupada y formato WhatsApp', () => {
  it('combina ingredientes duplicados con unidades compatibles y agrupa por pasillo', () => {
    const recipeA: Ingredient[] = [
      { id: '1', amount: 400, unit: 'g', name: 'Tomate triturado', aisle: 'Despensa y granos' },
      { id: '2', amount: 2, unit: '', name: 'Aguacates maduros', aisle: 'Frutas y verduras' },
    ];
    const recipeB: Ingredient[] = [
      { id: '3', amount: 800, unit: 'g', name: 'Tomate triturado', aisle: 'Despensa y granos' },
      { id: '4', amount: 1, unit: '', name: 'Aguacates', aisle: 'Frutas y verduras' },
    ];

    const list1 = addIngredientsToShoppingList([], recipeA, 'Shakshuka', 2, 2);
    const list2 = addIngredientsToShoppingList(list1, recipeB, 'Salsa casera', 2, 2);

    const tomato = list2.find((i) => i.name.includes('Tomate'));
    expect(tomato?.amount).toBe(1.2);
    expect(tomato?.unit).toBe('kg');
    expect(tomato?.fromRecipes).toEqual(['Shakshuka', 'Salsa casera']);

    const groups = groupShoppingItemsByAisle(list2);
    expect(groups.length).toBe(2);
    expect(groups[0].aisle).toBe('Frutas y verduras');
  });

  it('genera texto limpio y copiable para WhatsApp', () => {
    const items = addIngredientsToShoppingList(
      [],
      [
        { id: '1', amount: 250, unit: 'g', name: 'Espárragos verdes', aisle: 'Frutas y verduras' },
        { id: '2', amount: 0.5, unit: 'cda', name: 'Miel suave', aisle: 'Especias y aceites' },
      ],
      'Salmón',
      2,
      2
    );

    const whatsapp = formatShoppingListForWhatsApp(items);
    expect(whatsapp).toContain('Lista de la compra — RecetaLink');
    expect(whatsapp).toContain('*Frutas y verduras*');
    expect(whatsapp).toContain('250 g de Espárragos verdes');
    expect(whatsapp).toContain('½ cda de Miel suave');
  });
});
