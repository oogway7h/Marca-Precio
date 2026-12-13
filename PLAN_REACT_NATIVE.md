# Guía de Implementación — Plantillas de Folletos en React Native

Esta guía detalla paso a paso cómo integrar las **4 plantillas de folletos** (Chico Regular, Chico Antes y Ahora, Grande Regular, Grande Antes y Ahora) en tu aplicación móvil de **React Native**, reutilizando directamente la lógica y medidas en milímetros validadas en este prototipo.

---

## 1. Estrategia recomendada (Por qué HTML → PDF 1:1)

Para imprimir sobre **folletos preimpresos en blanco** con precisión milimétrica desde Android e iOS, la arquitectura más estable es:

1. **Un único generador HTML/CSS en milímetros (`buildFlyerHtml.js`)** con:
   - `showGuide: true` → se muestra dentro de un `<WebView>` como vista previa en la pantalla del celular.
   - `showGuide: false` → se envía directamente al motor de impresión nativo (Android Print / iOS AirPrint) o a exportación PDF a escala **1:1**.
2. **Cero desfase entre pantalla e impresión:** lo que el usuario ve en el celular usa exactamente el mismo motor de layout y tipografía que sale por la impresora.
3. **100% offline:** el logo `12 CUminiTAS` se incrusta en **Base64** y la burbuja de `% Ahorro` es **SVG vectorial puro**.

---

## 2. Estructura de carpetas sugerida en tu app React Native

```text
src/features/flyers/
├── assets/
│   └── minicuotasBase64.ts       # Logo 12 CUminiTAS en Base64 (offline)
├── config/
│   └── templates.ts              # Copiado de src/templates/config.js (con tus medidas finales en mm)
├── utils/
│   ├── formatters.ts             # Copiado de src/templates/formatters.js
│   ├── buildFlyerHtml.ts         # Generador HTML/CSS 1:1 (vista previa + impresión)
│   └── calibrationStorage.ts     # Persistencia de offsetX/offsetY en AsyncStorage
├── services/
│   └── printFlyer.ts             # Wrapper de impresión nativa y exportación PDF
├── components/
│   ├── FlyerPreviewWebView.tsx   # Vista previa escalada al ancho del celular
│   ├── SkuSearchModal.tsx        # Buscador por SKU / escáner de código de barras
│   └── CalibrationSheet.tsx      # Controles ±1 mm por impresora
└── screens/
    └── FlyerGeneratorScreen.tsx  # Pantalla principal de carga rápida e impresión
```

---

## 3. Instalación de dependencias (con `pnpm`)

### Si usas **Expo** (recomendado)
```bash
pnpm add expo-print expo-sharing react-native-webview @react-native-async-storage/async-storage
```

### Si usas **React Native CLI (Bare)**
```bash
pnpm add react-native-print react-native-html-to-pdf react-native-webview @react-native-async-storage/async-storage
```
*(En iOS ejecuta `cd ios && pod install` después de instalar).*

---

## 4. Paso 1 — Copiar los archivos portables del prototipo

Copia sin cambios funcionales (solo agrega tipos TypeScript si tu app usa `.ts`):

1. `plantillas-folletos/src/templates/config.js` → `src/features/flyers/config/templates.ts`
   - **Importante:** antes de copiarlo, actualiza `safeBox` (`topMm`, `leftMm`, `paddingXMm`, `paddingYMm`) con cualquier ajuste que hayas descubierto durante tus pruebas físicas de impresión.
2. `plantillas-folletos/src/templates/formatters.js` → `src/features/flyers/utils/formatters.ts`

---

## 5. Paso 2 — Convertir el logo `12 CUminiTAS` a Base64 (offline)

Ejecuta este comando desde la carpeta `plantillas-folletos` para generar el archivo `minicuotasBase64.js` listo para importar en React Native:

```powershell
node -e "const fs=require('fs'); const b64=fs.readFileSync('public/assets/12-minicuotas.png').toString('base64'); fs.writeFileSync('minicuotasBase64.js', 'export const MINICUOTAS_DATA_URI = \"data:image/png;base64,' + b64 + '\";\n');"
```

Mueve `minicuotasBase64.js` a `src/features/flyers/assets/minicuotasBase64.ts`.

---

## 6. Paso 3 — Generador HTML 1:1 (`buildFlyerHtml.ts`)

Este archivo reproduce exactamente las medidas, tipografías y ajustes de `FlyerCanvas.jsx` + `styles.css`.

```ts
import { MINICUOTAS_DATA_URI } from '../assets/minicuotasBase64';
import {
  calcSavingsPercent,
  fitMainPricePt,
  fitTitlePt,
  formatPriceParts,
} from './formatters';

function buildSavingsBadgeSvg(percent: number, widthMm: number, heightMm: number) {
  const display = percent > 0 ? `${percent}%` : '0%';
  return `
    <svg viewBox="0 0 110 100" style="width:${widthMm}mm;height:${heightMm}mm;display:block;">
      <path d="M55,4 C85,4 106,25 106,54 L106,96 L55,96 C25,96 4,76 4,50 C4,24 25,4 55,4 Z" fill="#111111" />
      <text x="55" y="48" text-anchor="middle" fill="#FFFFFF" font-family="Roboto, Arial, sans-serif" font-weight="900" font-size="31">${display}</text>
      <text x="55" y="76" text-anchor="middle" fill="#FFFFFF" font-family="Roboto, Arial, sans-serif" font-weight="700" font-size="19">Ahorro</text>
    </svg>
  `;
}

function escapeHtml(str: string) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildFlyerHtml({
  template,
  data,
  calibration = { offsetX: 0, offsetY: 0 },
  grayscaleLogo = true,
  showGuide = false,
}: {
  template: any;
  data: any;
  calibration?: { offsetX: number; offsetY: number };
  grayscaleLogo?: boolean;
  showGuide?: boolean;
}) {
  const { sheet, safeBox, sizeGroup, features } = template;
  const printPage = template.printPage || sheet;
  const isChico = sizeGroup === 'chico';
  const isDiscount = features.hasDiscount;

  const ahoraParts = formatPriceParts(data.precioAhora);
  const antesParts = formatPriceParts(data.precioAntes);
  const cuotaParts = formatPriceParts(data.cuotaDesde);

  const autoPercent = calcSavingsPercent(data.precioAntes, data.precioAhora);
  const savingsPercent =
    data.porcentajeAhorroManual !== '' && !Number.isNaN(Number(data.porcentajeAhorroManual))
      ? Number(data.porcentajeAhorroManual)
      : autoPercent;

  const mainPricePt = fitMainPricePt(
    ahoraParts.integer,
    Boolean(ahoraParts.decimals),
    sizeGroup,
    isDiscount
  );
  const titlePt = fitTitlePt(data.producto, sizeGroup);

  const showBadge = isDiscount && data.showBadge;
  const showInstallments = features.hasInstallments && data.showInstallments;
  const currency = escapeHtml(data.currency || 'Bs');

  const boxLeftMm = safeBox.leftMm + (calibration.offsetX || 0);
  const boxTopMm = safeBox.topMm + (calibration.offsetY || 0);

  const guideHtml = !showGuide
    ? ''
    : isChico
      ? `<div style="position:absolute;inset:0;background:#c8102e;z-index:1;">
           <div style="position:absolute;left:${safeBox.leftMm}mm;top:${safeBox.topMm}mm;width:${safeBox.widthMm}mm;height:${safeBox.heightMm}mm;background:#fff;border-radius:3mm;outline:1.5px dashed #3b82f6;"></div>
         </div>`
      : `<div style="position:absolute;inset:0;background:#fff;z-index:1;">
           <div style="position:absolute;top:0;left:0;right:0;height:58mm;background:#c8102e;border-bottom:1.5mm solid #fde047;"></div>
           <div style="position:absolute;left:${safeBox.leftMm}mm;top:${safeBox.topMm}mm;width:${safeBox.widthMm}mm;height:${safeBox.heightMm}mm;outline:1.5px dashed #3b82f6;"></div>
         </div>`;

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <style>
    @page {
      size: ${printPage.widthMm}mm ${printPage.heightMm}mm portrait;
      margin: 0;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: ${showGuide ? sheet.widthMm : printPage.widthMm}mm;
      height: ${showGuide ? sheet.heightMm : printPage.heightMm}mm;
      font-family: Roboto, Arial, Helvetica, sans-serif;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet {
      position: relative;
      width: ${sheet.widthMm}mm;
      height: ${sheet.heightMm}mm;
      overflow: hidden;
    }
    .printable-box {
      position: absolute;
      z-index: 2;
      left: ${boxLeftMm}mm;
      top: ${boxTopMm}mm;
      width: ${safeBox.widthMm}mm;
      height: ${safeBox.heightMm}mm;
      padding: ${safeBox.paddingYMm}mm ${safeBox.paddingXMm}mm;
      color: #111111;
      display: flex;
      flex-direction: column;
      justify-content: ${isChico ? 'center' : 'space-between'};
      gap: ${isChico ? (isDiscount ? '3mm' : '10mm') : '0'};
      overflow: hidden;
    }
    .top-section {
      position: relative;
      display: ${isChico ? 'flex' : 'block'};
      ${isChico ? 'justify-content:space-between;align-items:center;padding-inline:9mm;gap:6mm;' : 'width:100%;flex:1;'}
    }
    .price-col {
      display: flex;
      flex-direction: column;
      ${isChico ? 'align-items:flex-start;flex:0 1 auto;' : `width:100%;align-items:center;margin-top:${isDiscount ? '34mm' : '32mm'};`}
    }
    .badge-wrap {
      ${isChico ? 'margin-bottom:1mm;margin-left:3mm;' : 'position:absolute;top:0mm;left:0;'}
    }
    .ahora-block { display:flex; flex-direction:column; align-items:flex-start; line-height:0.92; }
    .ahora-label { font-size:${isChico ? '10pt' : '15pt'}; font-weight:400; margin-bottom:${isChico ? '0.6mm' : '1.5mm'}; }
    .main-price { font-size:${mainPricePt}pt; font-weight:900; letter-spacing:-0.02em; display:inline-flex; align-items:baseline; white-space:nowrap; line-height:0.88; }
    .currency { font-size:0.72em; margin-right:0.14em; font-weight:900; }
    .dec { font-size:0.52em; font-weight:900; align-self:flex-start; margin-top:0.08em; }
    .antes-row { display:flex; align-items:baseline; gap:${isChico ? '2.2mm' : '3mm'}; margin-top:${isChico ? '1.5mm' : '3mm'}; }
    .antes-label { font-size:${isChico ? '10.5pt' : '15pt'}; font-weight:400; }
    .antes-price { font-size:${isChico ? '15.5pt' : '28pt'}; font-weight:900; }
    .installments-col {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      ${isChico ? `align-items:flex-start;${isDiscount ? 'margin-top:2mm;' : ''}` : 'position:absolute;top:3mm;right:0;align-items:flex-end;'}
    }
    .minicuotas-logo {
      width: ${isChico ? '34mm' : '50mm'};
      height: auto;
      display: block;
      margin-bottom: ${isChico ? '1mm' : '1.5mm'};
      ${grayscaleLogo ? 'filter:grayscale(100%) contrast(160%);' : ''}
    }
    .installment-row { display:flex; align-items:flex-end; gap:1.2mm; line-height:0.9; }
    .installment-prefix { display:flex; flex-direction:column; align-items:flex-start; line-height:1.05; gap:4mm; }
    .installment-desde { font-size:${isChico ? '9.5pt' : '12pt'}; font-weight:400; }
    .installment-bs { font-size:${isChico ? '19pt' : '20pt'}; font-weight:900; }
    .installment-amount { display:inline-flex; align-items:flex-start; font-size:${isChico ? '33pt' : '40pt'}; font-weight:900; letter-spacing:-0.02em; line-height:0.85; }
    .installment-dec { font-size:0.54em; margin-top:0.05em; }
    .bottom-section { display:flex; flex-direction:column; gap:0.8mm; width:100%; ${isChico ? 'padding-inline:4mm;' : ''} }
    .product-title { font-size:${titlePt}pt; font-weight:900; line-height:1.08; letter-spacing:-0.01em; word-break:break-word; }
    .sku { font-size:${isChico ? '11pt' : '12pt'}; font-weight:400; margin-top:${isChico ? '0' : '1mm'}; }
  </style>
</head>
<body>
  <div class="sheet">
    ${guideHtml}
    <div class="printable-box">
      <div class="top-section">
        <div class="price-col">
          ${showBadge ? `<div class="badge-wrap">${buildSavingsBadgeSvg(savingsPercent, isChico ? 22 : 30, isChico ? 19.5 : 27)}</div>` : ''}
          <div class="ahora-block">
            <div class="ahora-label">Ahora</div>
            <div class="main-price">
              <span class="currency">${currency}</span>
              <span>${escapeHtml(ahoraParts.integer)}</span>
              ${ahoraParts.decimals ? `<span class="dec">,${escapeHtml(ahoraParts.decimals)}</span>` : ''}
            </div>
          </div>
          ${
            isDiscount && data.precioAntes
              ? `<div class="antes-row">
                   <span class="antes-label">Antes${isChico ? '' : ':'}</span>
                   <span class="antes-price">${currency} ${escapeHtml(antesParts.integer)}${antesParts.decimals ? `,${escapeHtml(antesParts.decimals)}` : ''}</span>
                 </div>`
              : ''
          }
        </div>
        ${
          showInstallments
            ? `<div class="installments-col">
                 <img src="${MINICUOTAS_DATA_URI}" class="minicuotas-logo" />
                 <div class="installment-row">
                   <div class="installment-prefix">
                     <span class="installment-desde">Desde</span>
                     <span class="installment-bs">Bs</span>
                   </div>
                   <div class="installment-amount">
                     <span>${escapeHtml(cuotaParts.integer)}</span>
                     ${cuotaParts.decimals ? `<span class="installment-dec">,${escapeHtml(cuotaParts.decimals)}</span>` : ''}
                   </div>
                 </div>
               </div>`
            : ''
        }
      </div>
      <div class="bottom-section">
        <div class="product-title">${escapeHtml((data.producto || '').toUpperCase())}</div>
        ${data.sku ? `<div class="sku">SKU:${isChico ? '' : ' '}${escapeHtml(data.sku.toUpperCase())}</div>` : ''}
      </div>
    </div>
  </div>
</body>
</html>`;
}
```

---

## 7. Paso 4 — Servicio de impresión nativa 1:1 (`printFlyer.ts`)

### Equivalencia exacta en puntos PostScript (`1 mm = 2.83465 pt`)
Ambos formatos se envían a la impresora en **hoja VERTICAL (`portrait`, 210 × 279,4 mm)** para que la impresora no rote el folleto chico al alimentarlo por su borde de 21 cm:

| Formato | Folleto físico | Página de impresión (`@page`) | Ancho (`pt`) | Alto (`pt`) | Orientación |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Chico** | `210 × 140 mm` | `210 × 279,4 mm` (contenido en los primeros `140 mm` superiores) | `595` | `792` | `portrait` |
| **Grande** | `210 × 279,4 mm` | `210 × 279,4 mm` | `595` | `792` | `portrait` |

### Implementación con **Expo (`expo-print` + `expo-sharing`)**
```ts
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildFlyerHtml } from '../utils/buildFlyerHtml';

const MM_TO_PT = 2.83465;

export async function printFlyerDirect(params: {
  template: any;
  data: any;
  calibration: { offsetX: number; offsetY: number };
  grayscaleLogo?: boolean;
}) {
  const html = buildFlyerHtml({ ...params, showGuide: false });
  const page = params.template.printPage || params.template.sheet;
  const widthPt = Math.round(page.widthMm * MM_TO_PT);
  const heightPt = Math.round(page.heightMm * MM_TO_PT);

  await Print.printAsync({
    html,
    width: widthPt,
    height: heightPt,
    orientation: Print.Orientation.portrait,
  });
}

export async function exportAndShareFlyerPdf(params: {
  template: any;
  data: any;
  calibration: { offsetX: number; offsetY: number };
  grayscaleLogo?: boolean;
}) {
  const html = buildFlyerHtml({ ...params, showGuide: false });
  const page = params.template.printPage || params.template.sheet;
  const widthPt = Math.round(page.widthMm * MM_TO_PT);
  const heightPt = Math.round(page.heightMm * MM_TO_PT);

  const { uri } = await Print.printToFileAsync({
    html,
    width: widthPt,
    height: heightPt,
  });

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: `Folleto ${params.data.sku || ''}`,
    });
  }
  return uri;
}
```

### Implementación con **React Native CLI (`react-native-print`)**
```ts
import RNPrint from 'react-native-print';
import { buildFlyerHtml } from '../utils/buildFlyerHtml';

export async function printFlyerDirect(params: any) {
  const html = buildFlyerHtml({ ...params, showGuide: false });
  await RNPrint.print({ html });
}
```

---

## 8. Paso 5 — Calibración persistente por dispositivo (`calibrationStorage.ts`)

Cada impresora en tienda puede desplazar el papel 1–3 mm. Guarda la calibración localmente en el dispositivo:

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'ace_flyer_calibration_v1';

export type CalibrationMap = {
  chico: { offsetX: number; offsetY: number };
  grande: { offsetX: number; offsetY: number };
};

const DEFAULT_CAL: CalibrationMap = {
  chico: { offsetX: 0, offsetY: 0 },
  grande: { offsetX: 0, offsetY: 0 },
};

export async function loadCalibration(): Promise<CalibrationMap> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_CAL, ...JSON.parse(raw) } : DEFAULT_CAL;
  } catch {
    return DEFAULT_CAL;
  }
}

export async function saveCalibration(cal: CalibrationMap): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(cal));
}
```

---

## 9. Paso 6 — Conexión con tu catálogo real y flujo de pantalla

En `FlyerGeneratorScreen.tsx`, reemplaza `PRODUCTS_CATALOG` por una consulta a tu API o base local:

1. **Búsqueda por SKU / Escáner:**
   - Un campo de búsqueda por SKU + botón opcional de cámara (`expo-camera` / `react-native-vision-camera`) para escanear el código de barras del producto.
   - Al encontrar el producto, rellena automáticamente `producto`, `sku`, `precioRegular` y la cuota `12 CUminiTAS`.
2. **Descuento rápido en 1 toque:**
   - Chips `-10%`, `-15%`, `-20%`, `-30%`, `-40%`, `-50%`, `Sin desc.` y campo `%` manual.
   - Al elegir un `% > 0`, cambia automáticamente a la plantilla **`Antes y Ahora`** manteniendo el tamaño (**Chico** o **Grande**) y recalcula `precioAhora` + cuota mensual.
3. **Vista previa en pantalla (`FlyerPreviewWebView.tsx`):**
   - Renderiza `buildFlyerHtml({ ..., showGuide: true })` dentro de `<WebView originWhitelist={['*']} source={{ html }} scalesPageToFit />` respetando la relación de aspecto de la hoja (`210/140` para Chico, `210/279.4` para Grande).
4. **Acciones finales:**
   - Botón principal **"Imprimir"** (`printFlyerDirect`).
   - Botón secundario **"Compartir PDF"** (`exportAndShareFlyerPdf`) útil si en tienda imprimen desde una PC compartida.

---

## 10. Checklist antes de salir a tienda

- [ ] Pasar tus ajustes finales de `styles.css` y `config.js` (obtenidos en las pruebas físicas con el prototipo React) a `buildFlyerHtml.ts` y `templates.ts`.
- [ ] Verificar impresión en papel real para los **4 formatos** desde un celular Android y/o iOS conectado a la impresora de tienda.
- [ ] Confirmar en el driver de la impresora que el tamaño de papel del **Folleto Chico (`21 × 14 cm`)** se alimenta centrado o por la bandeja multipropósito y guardar el `offsetX / offsetY` inicial si hace falta.
- [ ] Probar con **precios cortos** (`Bs 64,90`, `Bs 249`), **precios largos** (`Bs 12.999,00`) y **descripciones de 3 líneas** para confirmar que el auto-ajuste no desborda ni solapa.
- [ ] Verificar que **sin conexión a internet** el logo `12 CUminiTAS` y la burbuja `% Ahorro` se imprimen nítidos.
