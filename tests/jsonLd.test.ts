import { describe, expect, it } from 'vitest';
import { extractJsonLdRecipe, parseIsoDurationMinutes } from '../server/lib/jsonLd.js';

describe('Extractor schema.org/Recipe (JSON-LD)', () => {
  it('convierte duraciones ISO-8601 a minutos', () => {
    expect(parseIsoDurationMinutes('PT25M')).toBe(25);
    expect(parseIsoDurationMinutes('PT1H15M')).toBe(75);
    expect(parseIsoDurationMinutes('P1DT2H')).toBe(1560);
    expect(parseIsoDurationMinutes(undefined)).toBeNull();
  });

  it('extrae recetas dentro de @graph con HowToStep e ingredientes', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <script type="application/ld+json">
          {
            "@context": "https://schema.org",
            "@graph": [
              { "@type": "WebPage", "name": "Blog" },
              {
                "@type": "Recipe",
                "name": "Crema de calabaza asada",
                "description": "Crema otoñal suave y reconfortante.",
                "image": ["https://ejemplo.com/calabaza.jpg"],
                "author": { "@type": "Person", "name": "Chef Clara" },
                "recipeYield": "4 raciones",
                "prepTime": "PT15M",
                "cookTime": "PT35M",
                "recipeIngredient": [
                  "800 g de calabaza pelada",
                  "1 cebolla dulce",
                  "2 cucharadas de aceite de oliva"
                ],
                "recipeInstructions": [
                  { "@type": "HowToStep", "text": "Asa la calabaza 30 minutos a 200 °C." },
                  { "@type": "HowToStep", "text": "Tritura con caldo caliente hasta obtener una crema fina." }
                ]
              }
            ]
          }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const recipe = extractJsonLdRecipe(html, 'https://ejemplo.com/crema', 'blog');
    expect(recipe).not.toBeNull();
    expect(recipe!.title).toBe('Crema de calabaza asada');
    expect(recipe!.servings).toBe(4);
    expect(recipe!.prepTimeMinutes).toBe(15);
    expect(recipe!.cookTimeMinutes).toBe(35);
    expect(recipe!.authorName).toBe('Chef Clara');
    expect(recipe!.ingredients).toHaveLength(3);
    expect(recipe!.steps).toHaveLength(2);
    expect(recipe!.steps[0].timerSeconds).toBe(1800);
  });
});
