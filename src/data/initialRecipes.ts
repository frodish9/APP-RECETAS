import type { Recipe } from '../../shared/types';

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'receta-shakshuka-mediterranea',
    title: 'Shakshuka mediterránea con feta y pan crujiente',
    description:
      'Salsa espesa de tomate asado, pimiento rojo y especias cálidas con huevos escalfados directamente en la sartén, queso feta desmenuzado y pan de masa madre.',
    imageUrl: '/images/recipes/shakshuka-mediterranea.jpg',
    sourceUrl: 'https://www.instagram.com/reel/shakshuka-mediterranea/',
    platform: 'instagram',
    authorName: '@mesa.mediterranea',
    category: 'Desayunos',
    servings: 2,
    prepTimeMinutes: 10,
    cookTimeMinutes: 22,
    isFavorite: true,
    extractionMethod: 'Receta editorial inicial',
    notes: 'Ideal para brunch de fin de semana o cena reconfortante en una sola sartén.',
    ingredients: [
      { id: 'sh-1', amount: 2, unit: 'cda', name: 'Aceite de oliva virgen extra', aisle: 'Especias y aceites' },
      { id: 'sh-2', amount: 1, unit: '', name: 'Cebolla dulce picada fina', aisle: 'Frutas y verduras' },
      { id: 'sh-3', amount: 1, unit: '', name: 'Pimiento rojo en tiras finas', aisle: 'Frutas y verduras' },
      { id: 'sh-4', amount: 3, unit: 'diente', name: 'Ajo picado', aisle: 'Frutas y verduras' },
      { id: 'sh-5', amount: 1, unit: 'cdta', name: 'Comino molido', aisle: 'Especias y aceites' },
      { id: 'sh-6', amount: 1, unit: 'cdta', name: 'Pimentón dulce de la Vera', aisle: 'Especias y aceites' },
      { id: 'sh-7', amount: 400, unit: 'g', name: 'Tomate triturado natural', aisle: 'Despensa y granos' },
      { id: 'sh-8', amount: 4, unit: '', name: 'Huevos camperos grandes', aisle: 'Lácteos y huevos' },
      { id: 'sh-9', amount: 75, unit: 'g', name: 'Queso feta desmenuzado', aisle: 'Lácteos y huevos' },
      { id: 'sh-10', amount: 1, unit: 'puñado', name: 'Perejil y cilantro fresco', aisle: 'Frutas y verduras' },
      { id: 'sh-11', amount: 4, unit: 'rebanada', name: 'Pan de masa madre tostado', aisle: 'Panadería' },
    ],
    steps: [
      {
        id: 'sh-s1',
        stepNumber: 1,
        instruction:
          'Calienta el aceite de oliva en una sartén de hierro o fondo grueso a fuego medio. Pocha la cebolla y el pimiento rojo con una pizca de sal durante 8 minutos hasta que estén tiernos.',
        timerSeconds: 480,
      },
      {
        id: 'sh-s2',
        stepNumber: 2,
        instruction:
          'Añade el ajo picado, el comino y el pimentón. Remueve 1 minuto hasta que suelten todo su aroma sin quemarse.',
        timerSeconds: 60,
      },
      {
        id: 'sh-s3',
        stepNumber: 3,
        instruction:
          'Incorpora el tomate triturado y deja reducir a fuego suave durante 8 minutos hasta lograr una salsa densa. Prueba y corrige de sal y pimienta.',
        timerSeconds: 480,
      },
      {
        id: 'sh-s4',
        stepNumber: 4,
        instruction:
          'Haz 4 huecos en la salsa con una cuchara, casca un huevo en cada hueco, tapa la sartén y cocina 5 minutos hasta que las claras cuajen y las yemas sigan jugosas.',
        timerSeconds: 300,
      },
      {
        id: 'sh-s5',
        stepNumber: 5,
        instruction:
          'Retira del fuego, reparte el queso feta y las hierbas frescas por encima y lleva la sartén directamente a la mesa con el pan crujiente.',
        timerSeconds: null,
      },
    ],
    createdAt: '2026-11-28T09:30:00.000Z',
    updatedAt: '2026-11-28T09:30:00.000Z',
  },
  {
    id: 'receta-rigatoni-limon-ricotta',
    title: 'Rigatoni cremosos al limón, ricotta y albahaca',
    description:
      'Pasta italiana brillante sin nata: la cremosidad nace de emulsionar ricotta fresca, queso parmesano, limón asado y un cazo del agua de cocción.',
    imageUrl: '/images/recipes/pasta-limon-ricotta.jpg',
    sourceUrl: 'https://www.tiktok.com/@cocina.diaria/video/rigatoni-limon-ricotta',
    platform: 'tiktok',
    authorName: '@cocina.diaria',
    category: 'Comidas',
    servings: 3,
    prepTimeMinutes: 8,
    cookTimeMinutes: 14,
    isFavorite: true,
    extractionMethod: 'Receta editorial inicial',
    notes: 'No tires el agua de la pasta: su almidón es el secreto de la salsa sedosa.',
    ingredients: [
      { id: 'pa-1', amount: 300, unit: 'g', name: 'Rigatoni de bronce', aisle: 'Despensa y granos' },
      { id: 'pa-2', amount: 220, unit: 'g', name: 'Queso ricotta fresco', aisle: 'Lácteos y huevos' },
      { id: 'pa-3', amount: 60, unit: 'g', name: 'Queso parmesano rallado fino', aisle: 'Lácteos y huevos' },
      { id: 'pa-4', amount: 1, unit: '', name: 'Limón ecológico', notes: 'zumo y ralladura', aisle: 'Frutas y verduras' },
      { id: 'pa-5', amount: 3, unit: 'cda', name: 'Aceite de oliva virgen extra', aisle: 'Especias y aceites' },
      { id: 'pa-6', amount: 1, unit: 'puñado', name: 'Hojas de albahaca fresca', aisle: 'Frutas y verduras' },
      { id: 'pa-7', amount: 0.5, unit: 'cdta', name: 'Pimienta negra recién molida', aisle: 'Especias y aceites' },
    ],
    steps: [
      {
        id: 'pa-s1',
        stepNumber: 1,
        instruction:
          'Pon a hervir abundante agua con sal y cuece los rigatoni durante 11 minutos (o 1 minuto menos de lo que indique el paquete) hasta que queden al dente.',
        timerSeconds: 660,
      },
      {
        id: 'pa-s2',
        stepNumber: 2,
        instruction:
          'Mientras se cuece la pasta, mezcla en un bol amplio la ricotta, el parmesano, la ralladura de limón, la mitad del zumo, el aceite de oliva y abundante pimienta negra.',
        timerSeconds: null,
      },
      {
        id: 'pa-s3',
        stepNumber: 3,
        instruction:
          'Reserva una taza grande del agua de cocción. Añade 4 cucharadas de ese agua caliente a la mezcla de ricotta y remueve enérgicamente hasta crear una crema lisa.',
        timerSeconds: null,
      },
      {
        id: 'pa-s4',
        stepNumber: 4,
        instruction:
          'Escurre los rigatoni e incorpóralos al bol. Remueve durante 2 minutos añadiendo un poco más de agua de cocción si hace falta hasta que la salsa envuelva cada tubo.',
        timerSeconds: 120,
      },
      {
        id: 'pa-s5',
        stepNumber: 5,
        instruction:
          'Sirve en platos hondos con hojas de albahaca rasgadas a mano, un toque extra de ralladura de limón y un hilo de aceite crudo.',
        timerSeconds: null,
      },
    ],
    createdAt: '2026-11-29T13:15:00.000Z',
    updatedAt: '2026-11-29T13:15:00.000Z',
  },
  {
    id: 'receta-salmon-miel-mostaza',
    title: 'Salmón glaseado a la miel, mostaza y espárragos',
    description:
      'Lomos de salmón jugosos con glaseado caramelizado de mostaza antigua, miel y eneldo, horneados en la misma bandeja que unos espárragos verdes crujientes.',
    imageUrl: '/images/recipes/salmon-miel-mostaza.jpg',
    sourceUrl: 'https://www.youtube.com/watch?v=salmonMielMostaza',
    platform: 'youtube',
    authorName: 'Cuaderno de Horno',
    category: 'Cenas',
    servings: 2,
    prepTimeMinutes: 10,
    cookTimeMinutes: 14,
    isFavorite: false,
    extractionMethod: 'Receta editorial inicial',
    notes: 'Si usas freidora de aire, cocina 10 minutos a 195 °C.',
    ingredients: [
      { id: 'sa-1', amount: 2, unit: 'filete', name: 'Lomos de salmón fresco', notes: '180 g cada uno', aisle: 'Carnes y pescados' },
      { id: 'sa-2', amount: 250, unit: 'g', name: 'Espárragos verdes trigueros', aisle: 'Frutas y verduras' },
      { id: 'sa-3', amount: 1.5, unit: 'cda', name: 'Mostaza de Dijon o antigua', aisle: 'Especias y aceites' },
      { id: 'sa-4', amount: 1.5, unit: 'cda', name: 'Miel suave', aisle: 'Especias y aceites' },
      { id: 'sa-5', amount: 1, unit: 'cda', name: 'Aceite de oliva virgen extra', aisle: 'Especias y aceites' },
      { id: 'sa-6', amount: 1, unit: 'diente', name: 'Ajo rallado', aisle: 'Frutas y verduras' },
      { id: 'sa-7', amount: 0.5, unit: '', name: 'Limón en gajos', aisle: 'Frutas y verduras' },
      { id: 'sa-8', amount: 2, unit: 'rama', name: 'Eneldo fresco picado', aisle: 'Frutas y verduras' },
    ],
    steps: [
      {
        id: 'sa-s1',
        stepNumber: 1,
        instruction:
          'Precalienta el horno a 200 °C. Mezcla en un cuenco pequeño la mostaza, la miel, el ajo rallado, una pizca de sal y pimienta negra.',
        timerSeconds: null,
      },
      {
        id: 'sa-s2',
        stepNumber: 2,
        instruction:
          'Coloca los lomos de salmón en una bandeja con papel de hornear y pinta generosamente la superficie con el glaseado. Acomoda los espárragos al lado con aceite y sal.',
        timerSeconds: null,
      },
      {
        id: 'sa-s3',
        stepNumber: 3,
        instruction:
          'Hornea durante 12 minutos hasta que el salmón se desmenuce con suavidad al presionar con un tenedor y los espárragos queden tiernos pero firmes.',
        timerSeconds: 720,
      },
      {
        id: 'sa-s4',
        stepNumber: 4,
        instruction:
          'Activa el grill 2 minutos finales para caramelizar ligeramente la superficie del glaseado. Termina con eneldo fresco y gajos de limón.',
        timerSeconds: 120,
      },
    ],
    createdAt: '2026-11-30T20:10:00.000Z',
    updatedAt: '2026-11-30T20:10:00.000Z',
  },
  {
    id: 'receta-tarta-queso-donostia',
    title: 'Tarta de queso cremosa estilo Donostia',
    description:
      'Tarta vasca de exterior intensamente tostado e interior fundente de crema, preparada con solo 5 ingredientes básicos en un único bol.',
    imageUrl: '/images/recipes/tarta-queso-vasca.jpg',
    sourceUrl: 'https://cuadernodepostres.example/tarta-queso-donostia',
    platform: 'blog',
    authorName: 'Cuaderno de Postres',
    category: 'Postres',
    servings: 8,
    prepTimeMinutes: 12,
    cookTimeMinutes: 28,
    isFavorite: true,
    extractionMethod: 'Receta editorial inicial',
    notes: 'Al sacarla del horno el centro debe temblar como un flan; al enfriar toma la textura perfecta.',
    ingredients: [
      { id: 'ta-1', amount: 500, unit: 'g', name: 'Queso crema a temperatura ambiente', aisle: 'Lácteos y huevos' },
      { id: 'ta-2', amount: 250, unit: 'ml', name: 'Nata líquida para montar (35% MG)', aisle: 'Lácteos y huevos' },
      { id: 'ta-3', amount: 160, unit: 'g', name: 'Azúcar blanco fino', aisle: 'Despensa y granos' },
      { id: 'ta-4', amount: 4, unit: '', name: 'Huevos grandes', aisle: 'Lácteos y huevos' },
      { id: 'ta-5', amount: 1, unit: 'cda', name: 'Harina de trigo tamizada', aisle: 'Despensa y granos' },
      { id: 'ta-6', amount: 1, unit: 'pizca', name: 'Sal fina', aisle: 'Especias y aceites' },
      { id: 'ta-7', amount: 120, unit: 'g', name: 'Frambuesas y moras frescas para servir', aisle: 'Frutas y verduras' },
    ],
    steps: [
      {
        id: 'ta-s1',
        stepNumber: 1,
        instruction:
          'Precalienta el horno a 210 °C con calor arriba y abajo. Arruga una hoja grande de papel vegetal, mójala ligeramente, escúrrela y forra un molde desmontable de 20 cm.',
        timerSeconds: null,
      },
      {
        id: 'ta-s2',
        stepNumber: 2,
        instruction:
          'Mezcla el queso crema con el azúcar y la pizca de sal con varillas suaves (sin incorporar demasiado aire) hasta que quede completamente liso.',
        timerSeconds: null,
      },
      {
        id: 'ta-s3',
        stepNumber: 3,
        instruction:
          'Añade los huevos de uno en uno integrando suavemente, luego vierte la nata líquida y por último la harina tamizada.',
        timerSeconds: null,
      },
      {
        id: 'ta-s4',
        stepNumber: 4,
        instruction:
          'Vierte la mezcla en el molde y hornea durante 28 minutos hasta que la parte superior esté bien dorada y el centro tiemble ligeramente al mover el molde.',
        timerSeconds: 1680,
      },
      {
        id: 'ta-s5',
        stepNumber: 5,
        instruction:
          'Deja reposar a temperatura ambiente al menos 2 horas (o 4 horas en nevera si la prefieres más firme) antes de cortar y acompañar con frutos rojos.',
        timerSeconds: null,
      },
    ],
    createdAt: '2026-12-01T17:00:00.000Z',
    updatedAt: '2026-12-01T17:00:00.000Z',
  },
];
