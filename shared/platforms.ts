import type { SocialPlatform } from './types.js';

export interface PlatformMeta {
  id: SocialPlatform;
  label: string;
  shortLabel: string;
  color: string;
  bgTint: string;
  placeholderUrl: string;
}

export const PLATFORM_META: Record<SocialPlatform, PlatformMeta> = {
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    color: '#B84357',
    bgTint: '#FBF0F2',
    placeholderUrl: 'https://www.instagram.com/reel/...',
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    shortLabel: 'TT',
    color: '#2B2520',
    bgTint: '#F2EFEA',
    placeholderUrl: 'https://www.tiktok.com/@chef/video/...',
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    shortLabel: 'YT',
    color: '#B83B2A',
    bgTint: '#FBEFED',
    placeholderUrl: 'https://www.youtube.com/watch?v=...',
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    color: '#34588A',
    bgTint: '#EEF3F9',
    placeholderUrl: 'https://www.facebook.com/reel/...',
  },
  x: {
    id: 'x',
    label: 'X / Twitter',
    shortLabel: 'X',
    color: '#35302B',
    bgTint: '#F1EFEA',
    placeholderUrl: 'https://x.com/usuario/status/...',
  },
  pinterest: {
    id: 'pinterest',
    label: 'Pinterest',
    shortLabel: 'Pin',
    color: '#A93439',
    bgTint: '#FAEEEF',
    placeholderUrl: 'https://www.pinterest.com/pin/...',
  },
  blog: {
    id: 'blog',
    label: 'Blog de cocina',
    shortLabel: 'Blog',
    color: '#4E6E58',
    bgTint: '#ECF3EE',
    placeholderUrl: 'https://tu-blog-favorito.com/receta/...',
  },
  manual: {
    id: 'manual',
    label: 'Receta propia',
    shortLabel: 'Propia',
    color: '#8C6239',
    bgTint: '#F7F1E7',
    placeholderUrl: '',
  },
};

export function detectPlatformFromUrl(rawUrl: string): SocialPlatform {
  const input = rawUrl.trim();
  if (!input) return 'blog';

  let hostname = '';
  try {
    const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    hostname = new URL(normalized).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return 'blog';
  }

  if (hostname === 'instagram.com' || hostname.endsWith('.instagram.com') || hostname === 'instagr.am') {
    return 'instagram';
  }
  if (hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com') || hostname === 'vm.tiktok.com') {
    return 'tiktok';
  }
  if (
    hostname === 'youtube.com' ||
    hostname.endsWith('.youtube.com') ||
    hostname === 'youtu.be' ||
    hostname === 'youtube-nocookie.com'
  ) {
    return 'youtube';
  }
  if (
    hostname === 'facebook.com' ||
    hostname.endsWith('.facebook.com') ||
    hostname === 'fb.watch' ||
    hostname === 'fb.com'
  ) {
    return 'facebook';
  }
  if (
    hostname === 'x.com' ||
    hostname.endsWith('.x.com') ||
    hostname === 'twitter.com' ||
    hostname.endsWith('.twitter.com') ||
    hostname === 't.co'
  ) {
    return 'x';
  }
  if (
    hostname === 'pinterest.com' ||
    hostname.endsWith('.pinterest.com') ||
    hostname === 'pinterest.es' ||
    hostname.endsWith('.pinterest.es') ||
    hostname === 'pin.it'
  ) {
    return 'pinterest';
  }
  return 'blog';
}

export interface QuickDemoSample {
  id: string;
  label: string;
  badge: string;
  platform: SocialPlatform;
  url: string;
  authorName: string;
  imageUrl: string;
  rawText: string;
}

export const QUICK_DEMO_SAMPLES: QuickDemoSample[] = [
  {
    id: 'demo-instagram-tacos',
    label: 'Tacos crujientes de coliflor y chipotle',
    badge: 'Instagram Reel',
    platform: 'instagram',
    url: 'https://www.instagram.com/reel/C8xRecetaLinkTacos/',
    authorName: '@cocinademercado',
    imageUrl: '/images/recipes/tacos-coliflor-chipotle.jpg',
    rawText: `Tacos crujientes de coliflor asada con crema de aguacate y chipotle 🌮✨
¡Guarda este reel para tu cena de hoy! Para 4 personas. Prep: 15 min. Horno: 25 min.

Ingredientes:
- 1 coliflor mediana en ramilletes pequeños
- 2 cucharadas de aceite de oliva virgen extra
- 1 1/2 cucharaditas de pimentón ahumado
- 1 cucharadita de comino molido
- 1/2 cucharadita de ajo en polvo
- 8 tortillas de maíz
- 2 aguacates maduros
- 1/2 taza de yogur griego natural
- 1 lima (zumo y ralladura)
- 1/4 taza de cilantro fresco picado
- 1 cebolla morada en juliana fina
- Sal y pimienta negra al gusto

Preparación:
1. Precalienta el horno a 210 °C y forra una bandeja con papel vegetal.
2. Mezcla la coliflor con el aceite de oliva, el pimentón ahumado, el comino, el ajo en polvo, sal y pimienta. Extiéndela sin amontonar y hornea durante 25 minutos hasta que los bordes estén dorados y crujientes.
3. Mientras tanto, tritura los aguacates con el yogur griego, el zumo de lima, una pizca de sal y la mitad del cilantro hasta obtener una crema sedosa.
4. Calienta las tortillas de maíz en una sartén seca durante 1 minuto por cada lado para que queden flexibles.
5. Monta los tacos con una base de crema de aguacate, la coliflor caliente, cebolla morada y cilantro fresco. Sirve al momento.

#recetasfaciles #tacosvegetarianos #cenasaludable #recetastiktok`,
  },
  {
    id: 'demo-tiktok-gnocchi',
    label: 'Ñoquis salteados con tomates cherry y burrata',
    badge: 'TikTok Viral',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@mesacotidiana/video/7394810293847102',
    authorName: '@mesacotidiana',
    imageUrl: '/images/recipes/pasta-limon-ricotta.jpg',
    rawText: `Ñoquis dorados en sartén con tomates cherry confitados y burrata fresca 🍅🧀
Cena lista en 18 minutos y en una sola sartén! Para 2 personas.

Ingredientes:
- 500 g de ñoquis de patata frescos
- 300 g de tomates cherry variados
- 3 dientes de ajo laminados
- 3 cucharadas de aceite de oliva virgen extra
- 20 g de mantequilla sin sal
- 1 bola de burrata fresca (125 g)
- 1 puñado de hojas de albahaca fresca
- 1/2 cucharadita de orégano seco
- Escamas de sal marina y pimienta recién molida

Paso a paso:
1. Calienta 2 cucharadas de aceite de oliva en una sartén amplia a fuego medio-alto y dora los ñoquis directamente (sin hervir antes) durante 6 minutos removiendo solo de vez en cuando hasta que estén tostados por fuera. Retíralos a un plato.
2. En la misma sartén añade el resto del aceite, la mantequilla, el ajo laminado y los tomates cherry enteros con una pizca de sal y orégano. Cocina 8 minutos a fuego medio hasta que los tomates estallen y suelten su jugo.
3. Devuelve los ñoquis dorados a la sartén y mezcla durante 2 minutos para que se impregnen bien de la salsa de tomate.
4. Aparta del fuego, rompe la burrata por encima, añade las hojas de albahaca fresca y termina con pimienta negra.

¡Sígueme para más recetas rápidas! #gnocchi #recetasrapidas #cenafacil`,
  },
  {
    id: 'demo-youtube-bizcocho',
    label: 'Bizcocho esponjoso de aceite de oliva y naranja',
    badge: 'YouTube + Blog',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=RecetaLinkBizcocho01',
    authorName: 'Horno de Domingo',
    imageUrl: '/images/recipes/tarta-queso-vasca.jpg',
    rawText: `Bizcocho casero de aceite de oliva virgen extra, naranja y cardamomo
Un bizcocho de miga tierna que aguanta jugoso 4 días. Rinde 8 raciones. Preparación: 15 min. Cocción: 40 min.

Ingredientes:
- 3 huevos grandes a temperatura ambiente
- 180 g de azúcar moreno fino
- 150 ml de aceite de oliva virgen extra suave
- 120 ml de zumo de naranja recién exprimido
- Ralladura de 2 naranjas ecológicas
- 250 g de harina de trigo todo uso
- 1 1/2 cucharaditas de levadura química (polvo de hornear)
- 1/2 cucharadita de cardamomo molido
- 1 pizca de sal fina
- 2 cucharadas de almendras laminadas para decorar

Elaboración:
1. Precalienta el horno a 175 °C con calor arriba y abajo. Engrasa un molde redondo de 22 cm y cubre la base con papel de hornear.
2. Bate los huevos con el azúcar y la ralladura de naranja durante 4 minutos hasta que la mezcla blanquee y doble su volumen.
3. Añade el aceite de oliva en hilo fino sin dejar de batir a velocidad baja, y después incorpora el zumo de naranja.
4. Tamiza la harina junto con la levadura química, el cardamomo y la sal. Intégralo con espátula haciendo movimientos envolventes suaves para no perder aire.
5. Vierte la masa en el molde, reparte las almendras laminadas por encima y hornea durante 40 minutos o hasta que al pinchar en el centro salga limpio.
6. Deja templar en el molde durante 10 minutos antes de desmoldar sobre una rejilla.`,
  },
];
