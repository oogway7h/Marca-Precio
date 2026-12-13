/**
 * Catálogo de productos de prueba para búsqueda por SKU.
 * En React Native esto se reemplaza por tu API / SQLite / escáner de código de barras.
 */

// Factor aproximado observado en las muestras (cuota mensual en 12 CUminiTAS ≈ precio * 0.1215)
const INSTALLMENT_12_FACTOR = 0.1215;

export function estimateInstallment12(priceNumber) {
  if (!priceNumber || Number.isNaN(priceNumber) || priceNumber <= 0) return '';
  const cuota = priceNumber * INSTALLMENT_12_FACTOR;
  return cuota.toFixed(2).replace('.', ',');
}

export function formatNumberToInput(num) {
  if (Number.isNaN(num)) return '';
  const isWhole = Math.abs(num - Math.round(num)) < 0.005;
  if (isWhole) return String(Math.round(num));
  return num.toFixed(2).replace('.', ',');
}

export const PRODUCTS_CATALOG = [
  {
    sku: 'ORG000846',
    producto: 'SOPORTE TV FIJO SLIM 32IN A 55IN CAPACIDAD DE PESO 50KG ACE',
    precioRegular: 7599,
    precioPromoSugerido: 3999,
    descuentoSugerido: 48,
    cuotaDesdePromo: '485,74',
    categoria: 'Organización',
  },
  {
    sku: 'HER002979',
    producto:
      'SET TALADRO INALAMBRICO 20V + AMOLADORA 750W 115mm C/3 DISCOS +1 BAT, CARGADOR Y BROCA COOFIX',
    precioRegular: 649,
    precioPromoSugerido: 579,
    descuentoSugerido: 11,
    cuotaDesdePromo: '70,97',
    categoria: 'Herramientas',
  },
  {
    sku: 'HER002985',
    producto: 'AMOLADORA 4 1/2 PLG 115MM 750W COOFIX',
    precioRegular: 249,
    precioPromoSugerido: 199,
    descuentoSugerido: 20,
    cuotaDesdePromo: '24,18',
    categoria: 'Herramientas',
  },
  {
    sku: 'ILU000503',
    producto: 'PANEL LED CIRCULAR DE SOBREPONER 18W LUZ BLANCA SICA',
    precioRegular: 74.9,
    precioPromoSugerido: 64.9,
    descuentoSugerido: 13,
    cuotaDesdePromo: '7,88',
    categoria: 'Iluminación',
  },
  {
    sku: 'PIN001120',
    producto: 'IMPERMEABILIZANTE FRENTES RECUPLAST 18L SINTEPLAST',
    precioRegular: 899,
    precioPromoSugerido: 749,
    descuentoSugerido: 17,
    cuotaDesdePromo: '90,98',
    categoria: 'Pinturas',
  },
  {
    sku: 'HER004310',
    producto: 'HIDROLAVADORA ALTA PRESION 1800W 140 BAR C/ACCESORIOS KARCHER',
    precioRegular: 1850,
    precioPromoSugerido: 1390,
    descuentoSugerido: 25,
    cuotaDesdePromo: '168,85',
    categoria: 'Limpieza',
  },
];

export const DISCOUNT_PRESETS = [0, 10, 15, 20, 30, 40, 50];
