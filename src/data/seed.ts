import { Product, StoreSettings, ThemePalette } from '../types/store';

export const HERO_IMAGE = '/src/assets/images/hero_monochrome_fashion_1797811669750.jpg';
export const HERO_LOGO = '/assets/logo-sol-e-lua-sun-black.png';

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'galeria',
    label: 'Galeria (Branco e Preto)',
    bg: '#ffffff',
    surface: '#f4f4f5',
    surfaceElevated: '#ffffff',
    border: '#e4e4e7',
    borderStrong: '#a1a1aa',
    fg: '#0a0a0a',
    muted: '#52525b',
    accent: '#0a0a0a',
    accentFg: '#ffffff',
  },
  {
    id: 'noir',
    label: 'Noir (Preto e Branco)',
    bg: '#080808',
    surface: '#111111',
    surfaceElevated: '#181818',
    border: '#262626',
    borderStrong: '#404040',
    fg: '#f5f5f5',
    muted: '#9a9a9a',
    accent: '#ffffff',
    accentFg: '#080808',
  },
  {
    id: 'pinho_areia',
    label: 'Verde-Pinho & Areia',
    bg: '#f4efe6',
    surface: '#ece5d9',
    surfaceElevated: '#faf6ef',
    border: '#d6ccb9',
    borderStrong: '#b5a892',
    fg: '#1a2b24',
    muted: '#526158',
    accent: '#1b3a2e',
    accentFg: '#f4efe6',
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: 'NOIR STUDIO',
  storeTagline: 'Alfaiataria contemporânea e peças essenciais de arquitetura limpa.',
  whatsapp: '5511999999999',
  pixKey: 'contato@noirstudio.com.br',
  pixHolder: 'NOIR STUDIO (Exemplo)',
  fixedShipping: 24.9,
  freeShippingThreshold: 499,
  coupons: [{ code: 'BEMVINDO', percent: 10 }],
  pin: '93621',
  themeId: 'galeria',
};

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'prod_trench_01',
    sku: 'NS-001',
    name: 'Sobretudo Estruturado Monolith',
    category: 'Casacos',
    description:
      'Modelagem ampla com ombros definidos, lapela arquitetônica, cinto no mesmo tecido e fechamento oculto. Construído para sobreposição leve em clima urbano.',
    composition: '72% algodão técnico repelente à água, 28% poliamida fosca.',
    price: 689,
    promoPrice: 549,
    image: '/src/assets/images/product_coat_black_1797811669954.jpg',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: [
      { name: 'Preto Fosco', hex: '#141414' },
      { name: 'Grafite', hex: '#3a3a3a' },
    ],
    stockBySize: { P: 3, M: 5, G: 4, GG: 2 },
    soldCount: 42,
    isNew: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
  },
  {
    id: 'prod_tee_02',
    sku: 'NS-002',
    name: 'Camiseta Boxy Heavyweight 280g',
    category: 'Camisetas',
    description:
      'Malha encorpada de algodão penteado com gola canelada estruturada de 3 cm e corte quadrado de ombro deslocado. Caimento firme que não marca.',
    composition: '100% algodão brasileiro penteado, gramatura 280 g/m².',
    price: 189,
    promoPrice: null,
    image: '/src/assets/images/product_tee_white_1797811670318.jpg',
    sizes: ['PP', 'P', 'M', 'G', 'GG'],
    colors: [
      { name: 'Branco Puro', hex: '#f2f2f2' },
      { name: 'Preto Carbono', hex: '#121212' },
    ],
    stockBySize: { PP: 2, P: 6, M: 9, G: 7, GG: 0 },
    soldCount: 87,
    isNew: false,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
  },
  {
    id: 'prod_trouser_03',
    sku: 'NS-003',
    name: 'Calça Alfaiataria Reta Pregas',
    category: 'Calças',
    description:
      'Corte reto amplo com prega frontal dupla, vinco marcado e cintura média. Tecido de toque seco que mantém a estrutura ao longo do dia sem amassar com facilidade.',
    composition: '65% viscose estruturada, 32% poliéster reciclado, 3% elastano.',
    price: 389,
    promoPrice: 329,
    image: '/src/assets/images/product_trouser_charcoal_1797811671053.jpg',
    sizes: ['P', 'M', 'G', 'GG'],
    colors: [
      { name: 'Preto', hex: '#111111' },
      { name: 'Chumbo', hex: '#464646' },
    ],
    stockBySize: { P: 4, M: 3, G: 5, GG: 2 },
    soldCount: 64,
    isNew: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
  },
  {
    id: 'prod_tote_04',
    sku: 'NS-004',
    name: 'Bolsa Tote Geométrica Axiom',
    category: 'Acessórios',
    description:
      'Silhueta retangular rígida em acabamento fosco, laterais em nylon balístico resistente e fecho metálico escovado minimalista. Compartimento interno para notebook até 15".',
    composition: 'Painel frontal em poliuretano técnico fosco, laterais em nylon balístico e ferragens em aço escovado.',
    price: 459,
    promoPrice: null,
    image: '/src/assets/images/product_tote_noir_1797811671533.jpg',
    sizes: ['Único'],
    colors: [{ name: 'Preto Técnico', hex: '#161616' }],
    stockBySize: { Único: 6 },
    soldCount: 31,
    isNew: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
  },
];

export const SIZE_GUIDE_APPAREL = [
  { size: 'PP', chest: '92 – 96', waist: '72 – 76', hip: '92 – 96', length: '66' },
  { size: 'P', chest: '97 – 102', waist: '77 – 82', hip: '97 – 102', length: '68' },
  { size: 'M', chest: '103 – 108', waist: '83 – 88', hip: '103 – 108', length: '70' },
  { size: 'G', chest: '109 – 114', waist: '89 – 95', hip: '109 – 114', length: '72' },
  { size: 'GG', chest: '115 – 122', waist: '96 – 104', hip: '115 – 122', length: '74' },
];

export const SIZE_GUIDE_TROUSERS = [
  { size: 'P', waist: '76 – 80', hip: '96 – 100', inseam: '76', length: '103' },
  { size: 'M', waist: '81 – 86', hip: '101 – 106', inseam: '78', length: '106' },
  { size: 'G', waist: '87 – 92', hip: '107 – 112', inseam: '79', length: '108' },
  { size: 'GG', waist: '93 – 100', hip: '113 – 120', inseam: '80', length: '110' },
];

export const SIZE_GUIDE_ACCESSORIES = [
  { size: 'Único', width: '40 cm', height: '32 cm', depth: '13 cm', strap: '24 cm' },
];

export const AVAILABLE_SIZE_OPTIONS = ['PP', 'P', 'M', 'G', 'GG', '36', '38', '40', '42', '44', 'Único'];
