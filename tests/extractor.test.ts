import { describe, expect, it } from 'vitest';
import { runRecipeExtraction } from '../server/lib/extractor.js';

describe('Extractor multicapa (demo, texto pegado y SSRF)', () => {
  it('importa cualquiera de los 3 ejemplos rápidos en 1 clic', async () => {
    const res = await runRecipeExtraction({ demoId: 'demo-instagram-tacos' });
    expect(res.ok).toBe(true);
    expect(res.platform).toBe('instagram');
    expect(res.recipe?.title).toContain('Tacos');
    expect(res.recipe?.ingredients.length).toBeGreaterThanOrEqual(8);
    expect(res.recipe?.steps.length).toBeGreaterThanOrEqual(4);
  });

  it('estructura una descripción pegada manualmente mediante el asistente anti-bloqueo', async () => {
    const res = await runRecipeExtraction({
      url: 'https://www.instagram.com/reel/test123/',
      pastedText: `Tortilla de patatas jugosa para 4 personas
Ingredientes:
- 600 g de patatas
- 1 cebolla dulce
- 5 huevos camperos
- 200 ml de aceite de oliva virgen extra
- Sal al gusto

Preparación:
1. Pela y corta las patatas y la cebolla en láminas finas. Confitar 18 minutos a fuego suave.
2. Escurre el aceite, mezcla con los huevos batidos y cuaja 3 minutos por cada lado.`,
    });

    expect(res.ok).toBe(true);
    expect(res.platform).toBe('instagram');
    expect(res.recipe?.servings).toBe(4);
    expect(res.recipe?.ingredients).toHaveLength(5);
    expect(res.recipe?.steps).toHaveLength(2);
    expect(res.recipe?.steps[0].timerSeconds).toBe(1080);
  });

  it('bloquea intentos SSRF hacia localhost o red interna', async () => {
    const res = await runRecipeExtraction({
      url: 'http://127.0.0.1:3001/api/health',
    });

    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/SSRF/i);
  });
});
