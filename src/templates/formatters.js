/**
 * Utilidades puras de formateo de precios, cálculo de descuento y auto-ajuste tipográfico.
 * 100% reutilizable en React Native.
 */

/**
 * Convierte un string de precio (ej. "3.999,00", "3999.50", "579") a número JS.
 */
export function parsePrice(raw) {
  if (raw === null || raw === undefined) return NaN;
  const cleaned = String(raw).trim().replace(/\s+/g, '');
  if (!cleaned) return NaN;

  // Si tiene coma y punto, asumimos punto=miles y coma=decimales (formato Bolivia/ES)
  if (cleaned.includes(',') && cleaned.includes('.')) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  // Si solo tiene coma, es decimal
  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'));
  }
  // Si solo tiene punto, verificar si son miles (exactamente 3 dígitos después del punto)
  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts.length === 2 && parts[1].length === 3) {
      return Number(cleaned.replace(/\./g, ''));
    }
    return Number(cleaned);
  }
  return Number(cleaned);
}

/**
 * Formatea un precio en partes { integer, decimals } estilo "3.999" y "00".
 * Conserva decimales solo si el usuario los escribió (ej. ",00" o ",74").
 */
export function formatPriceParts(raw) {
  const str = String(raw ?? '').trim();
  if (!str) return { integer: '0', decimals: '' };

  const hasExplicitDecimals = /[,.]\d{1,2}$/.test(str);
  const num = parsePrice(str);
  if (Number.isNaN(num)) {
    return { integer: str, decimals: '' };
  }

  const abs = Math.abs(num);
  const intPart = Math.floor(abs);
  const formattedInt = intPart.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (hasExplicitDecimals) {
    const decMatch = str.match(/[,.](\d{1,2})$/);
    const decRaw = decMatch ? decMatch[1].padEnd(2, '0') : '00';
    return { integer: formattedInt, decimals: decRaw };
  }

  const frac = Math.round((abs - intPart) * 100);
  if (frac > 0) {
    return { integer: formattedInt, decimals: String(frac).padStart(2, '0') };
  }

  return { integer: formattedInt, decimals: '' };
}

/**
 * Calcula el porcentaje de ahorro redondeado entre precio Antes y Ahora.
 */
export function calcSavingsPercent(antesRaw, ahoraRaw) {
  const antes = parsePrice(antesRaw);
  const ahora = parsePrice(ahoraRaw);
  if (Number.isNaN(antes) || Number.isNaN(ahora) || antes <= 0 || ahora >= antes) {
    return 0;
  }
  return Math.round(((antes - ahora) / antes) * 100);
}

/**
 * Calcula un tamaño de fuente en pt seguro según la cantidad de caracteres,
 * evitando que precios largos o títulos largos se desborden del recuadro blanco.
 */
export function fitMainPricePt(integerStr, hasDecimals, sizeGroup, isDiscount) {
  const len = integerStr.length + (hasDecimals ? 2.2 : 0);

  if (sizeGroup === 'chico') {
    if (isDiscount) {
      if (len <= 4) return 50;
      if (len <= 6) return 42;
      if (len <= 7.5) return 36;
      return 30;
    } else {
      if (len <= 4) return 60;
      if (len <= 6) return 50;
      if (len <= 7.5) return 42;
      return 36;
    }
  }

  // Grande
  if (isDiscount) {
    if (len <= 3) return 108;
    if (len <= 5) return 86;
    if (len <= 7) return 68;
    return 54;
  } else {
    if (len <= 3) return 116;
    if (len <= 5) return 94;
    if (len <= 7) return 74;
    return 60;
  }
}

export function fitTitlePt(text, sizeGroup) {
  const len = (text || '').trim().length;
  if (sizeGroup === 'chico') {
    if (len <= 38) return 17.5;
    if (len <= 65) return 15.5;
    if (len <= 95) return 14;
    return 12;
  }
  // Grande
  if (len <= 35) return 26;
  if (len <= 65) return 22;
  if (len <= 105) return 19;
  return 16.5;
}
