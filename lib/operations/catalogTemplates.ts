export interface PredefinedCatalogItem {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  cost: number;
  stock: number;
}

/**
 * Catálogo base de productos veterinarios para cargar rápido en la tienda.
 * La clínica puede elegir solo lo que vende y ajustar precios/stock después.
 */
export const PREDEFINED_PRODUCT_CATALOG: PredefinedCatalogItem[] = [
  // Alimentos
  {
    id: 'alimento-perro-adulto-15',
    name: 'Alimento Premium Perro Adulto 15 kg',
    category: 'Alimentos',
    description: 'Alimento balanceado completo para perros adultos de todas las razas.',
    price: 1250,
    cost: 940,
    stock: 10,
  },
  {
    id: 'alimento-perro-cachorro-4',
    name: 'Alimento Cachorro 4 kg',
    category: 'Alimentos',
    description: 'Fórmula para cachorros con DHA y proteína de alta calidad.',
    price: 620,
    cost: 470,
    stock: 10,
  },
  {
    id: 'alimento-gato-adulto-3',
    name: 'Alimento Gato Adulto 3 kg',
    category: 'Alimentos',
    description: 'Alimento completo para gatos adultos con control urinario.',
    price: 540,
    cost: 400,
    stock: 10,
  },
  {
    id: 'alimento-gato-cachorro-15',
    name: 'Alimento Gatito 1.5 kg',
    category: 'Alimentos',
    description: 'Nutrición para gatitos en crecimiento.',
    price: 330,
    cost: 245,
    stock: 8,
  },
  {
    id: 'alimento-hipoalergenico-10',
    name: 'Alimento Hipoalergénico 10 kg',
    category: 'Alimentos',
    description: 'Dieta terapéutica para mascotas con sensibilidad alimentaria.',
    price: 1480,
    cost: 1120,
    stock: 6,
  },
  // Medicamentos
  {
    id: 'antibiotico-oral',
    name: 'Antibiótico oral 250 mg',
    category: 'Medicamentos',
    description: 'Uso bajo prescripción veterinaria. Presentación en tabletas.',
    price: 280,
    cost: 190,
    stock: 12,
  },
  {
    id: 'antiinflamatorio',
    name: 'Antiinflamatorio oral',
    category: 'Medicamentos',
    description: 'Alivio de dolor e inflamación. Requiere receta del veterinario.',
    price: 320,
    cost: 220,
    stock: 12,
  },
  {
    id: 'suero-oral',
    name: 'Suero oral veterinario',
    category: 'Medicamentos',
    description: 'Hidratación y electrolitos para episodios de deshidratación.',
    price: 145,
    cost: 90,
    stock: 15,
  },
  {
    id: 'vitaminas-pelaje',
    name: 'Vitaminas para pelaje y piel',
    category: 'Medicamentos',
    description: 'Suplemento con omega 3 y biotina para perros y gatos.',
    price: 265,
    cost: 180,
    stock: 12,
  },
  // Antipulgas y garrapatas
  {
    id: 'pipeta-perro',
    name: 'Pipeta antipulgas y garrapatas perro',
    category: 'Antipulgas',
    description: 'Protección mensual contra pulgas y garrapatas según peso.',
    price: 310,
    cost: 215,
    stock: 15,
  },
  {
    id: 'pipeta-gato',
    name: 'Pipeta antipulgas para gato',
    category: 'Antipulgas',
    description: 'Aplicación tópica mensual para gatos.',
    price: 290,
    cost: 200,
    stock: 12,
  },
  {
    id: 'collar-antipulgas',
    name: 'Collar antipulgas',
    category: 'Antipulgas',
    description: 'Protección prolongada contra pulgas y garrapatas.',
    price: 210,
    cost: 140,
    stock: 10,
  },
  {
    id: 'shampoo-antipulgas',
    name: 'Shampoo antipulgas',
    category: 'Antipulgas',
    description: 'Limpieza profunda con efecto antiparasitario.',
    price: 195,
    cost: 125,
    stock: 12,
  },
  // Higiene y estética
  {
    id: 'shampoo-hipoalergenico',
    name: 'Shampoo hipoalergénico',
    category: 'Higiene',
    description: 'Fórmula suave para pieles sensibles, pH neutro.',
    price: 185,
    cost: 115,
    stock: 14,
  },
  {
    id: 'cepillos-deslanador',
    name: 'Cepillo deslanador',
    category: 'Higiene',
    description: 'Retira pelo muerto y evita nudos en el pelaje.',
    price: 175,
    cost: 105,
    stock: 10,
  },
  {
    id: 'cortaurias',
    name: 'Cortaúñas profesional',
    category: 'Higiene',
    description: 'Acero inoxidable con seguro para uñas de perros y gatos.',
    price: 160,
    cost: 95,
    stock: 10,
  },
  {
    id: 'toallitas-humedas',
    name: 'Toallitas húmedas pet',
    category: 'Higiene',
    description: 'Paquete de 80 toallitas con aloe vera.',
    price: 95,
    cost: 55,
    stock: 18,
  },
  {
    id: 'limpiador-oidos',
    name: 'Limpiador de oídos',
    category: 'Higiene',
    description: 'Solución limpiadora y antiséptica suave.',
    price: 165,
    cost: 100,
    stock: 12,
  },
  // Accesorios
  {
    id: 'correa-reforzada',
    name: 'Correa reforzada',
    category: 'Accesorios',
    description: 'Correa resistente con mosquetón metálico.',
    price: 240,
    cost: 150,
    stock: 10,
  },
  {
    id: 'arnes',
    name: 'Arnés ajustable',
    category: 'Accesorios',
    description: 'Arnés acolchado con malla transpirable.',
    price: 330,
    cost: 210,
    stock: 10,
  },
  {
    id: 'plato-doble',
    name: 'Plato doble para comida y agua',
    category: 'Accesorios',
    description: 'Base antideslizante de acero inoxidable.',
    price: 210,
    cost: 130,
    stock: 10,
  },
  {
    id: 'arenero',
    name: 'Arenero con pala',
    category: 'Accesorios',
    description: 'Arenero plástico sanitario para gatos.',
    price: 295,
    cost: 190,
    stock: 6,
  },
  {
    id: 'juguete-mordedor',
    name: 'Juguete mordedor resistente',
    category: 'Accesorios',
    description: 'Diseño duradero para entretenimiento y limpieza dental.',
    price: 145,
    cost: 80,
    stock: 15,
  },
  // Vacunas y biológicos
  {
    id: 'vacuna-multiple-canina',
    name: 'Vacuna múltiple canina',
    category: 'Vacunas',
    description: 'Protección contra parvovirus, moquillo, hepatitis y leptospira.',
    price: 450,
    cost: 300,
    stock: 8,
  },
  {
    id: 'vacuna-rabia',
    name: 'Vacuna antirrábica',
    category: 'Vacunas',
    description: 'Aplicación anual obligatoria.',
    price: 280,
    cost: 170,
    stock: 10,
  },
  {
    id: 'vacuna-triple-felina',
    name: 'Vacuna triple felina',
    category: 'Vacunas',
    description: 'Panleucopenia, calicivirus y rinitis viral felina.',
    price: 420,
    cost: 280,
    stock: 8,
  },
  {
    id: 'desparasitante-interno',
    name: 'Desparasitante interno',
    category: 'Vacunas',
    description: 'Tratamiento oral contra parásitos internos.',
    price: 210,
    cost: 130,
    stock: 14,
  },
];

export const PREDEFINED_CATEGORIES = Array.from(
  new Set(PREDEFINED_PRODUCT_CATALOG.map((item) => item.category))
);
