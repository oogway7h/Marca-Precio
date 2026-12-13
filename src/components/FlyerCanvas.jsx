import React from 'react';
import { SavingsBadge } from './SavingsBadge';
import {
  calcSavingsPercent,
  fitMainPricePt,
  fitTitlePt,
  formatPriceParts,
} from '../templates/formatters';

/**
 * Renderiza el folleto a escala física exacta en milímetros (mm).
 * - En pantalla puede mostrar la guía visual del folleto preimpreso (.guide-overlay).
 * - Al imprimir (@media print), .no-print se oculta y solo salen los datos en negro
 *   posicionados exactamente dentro del recuadro blanco + offset de calibración.
 */
export function FlyerCanvas({
  template,
  data,
  calibration,
  showGuide,
  grayscaleLogo,
  previewScale = 1,
}) {
  const { sheet, safeBox, sizeGroup, features } = template;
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
  const currency = data.currency || 'Bs';

  // Posición exacta de la caja imprimible en mm + calibración de impresora
  const boxLeftMm = safeBox.leftMm + (calibration.offsetX || 0);
  const boxTopMm = safeBox.topMm + (calibration.offsetY || 0);

  return (
    <div
      className="flyer-scale-wrapper"
      style={{
        width: `${sheet.widthMm * previewScale}mm`,
        height: `${sheet.heightMm * previewScale}mm`,
      }}
    >
      <div
        className="flyer-sheet"
        style={{
          width: `${sheet.widthMm}mm`,
          height: `${sheet.heightMm}mm`,
          transform: `scale(${previewScale})`,
          transformOrigin: 'top left',
        }}
      >
        {/* GUÍA VISUAL DEL FOLLETO PREIMPRESO (solo en pantalla, NUNCA se imprime) */}
        {showGuide && (
          <div className="no-print flyer-guide-layer" aria-hidden="true">
            {isChico ? (
              <div className="guide-chico-bg">
                <div className="guide-chico-header">
                  <span className="guide-star">★</span>
                  <div className="guide-chico-titles">
                    <div className="guide-chico-sub">PRODUCTO</div>
                    <div className="guide-chico-main">ESTRELLA</div>
                  </div>
                  <span className="guide-star">★</span>
                </div>
                <div
                  className="guide-white-window"
                  style={{
                    left: `${safeBox.leftMm}mm`,
                    top: `${safeBox.topMm}mm`,
                    width: `${safeBox.widthMm}mm`,
                    height: `${safeBox.heightMm}mm`,
                  }}
                >
                  <span className="guide-dim-badge">
                    Área blanca: {safeBox.widthMm / 10} × {safeBox.heightMm / 10} cm
                  </span>
                </div>
                <div className="guide-chico-footer">
                  <span className="guide-ace-pill">ACE Hardware | MEGA FERRETERÍA</span>
                </div>
              </div>
            ) : (
              <div className="guide-grande-bg">
                <div className="guide-grande-header">
                  <div className="guide-grande-sub">LO QUE BUSCÁS</div>
                  <div className="guide-grande-main">AL MEJOR PRECIO</div>
                </div>
                <div
                  className="guide-white-window guide-white-window-grande"
                  style={{
                    left: `${safeBox.leftMm}mm`,
                    top: `${safeBox.topMm}mm`,
                    width: `${safeBox.widthMm}mm`,
                    height: `${safeBox.heightMm}mm`,
                  }}
                >
                  <span className="guide-dim-badge">
                    Área útil: {safeBox.widthMm / 10} × {safeBox.heightMm / 10} cm
                  </span>
                </div>
                <div className="guide-grande-footer">
                  <div className="guide-ace-red">ACE Hardware | MEGA FERRETERÍA</div>
                  <div className="guide-cuota-zero">Ø CUOTA INICIAL · EN BOLIVIANOS!</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CAPA IMPRIMIBLE REAL — COORDENADAS EXACTAS EN MM */}
        <div
          className={`printable-box ${isChico ? 'layout-chico' : 'layout-grande'} ${
            isDiscount ? 'variant-discount' : 'variant-regular'
          }`}
          style={{
            left: `${boxLeftMm}mm`,
            top: `${boxTopMm}mm`,
            width: `${safeBox.widthMm}mm`,
            height: `${safeBox.heightMm}mm`,
            padding: `${safeBox.paddingYMm}mm ${safeBox.paddingXMm}mm`,
          }}
        >
          {/* FILA SUPERIOR: PRECIO PRINCIPAL + BLOQUE 12 CUminiTAS */}
          <div className="flyer-top-section">
            {/* Columna izquierda: Burbuja + Ahora + Precio + Antes */}
            <div className="flyer-price-col">
              {showBadge && (
                <div className="flyer-badge-wrap">
                  <SavingsBadge
                    percent={savingsPercent}
                    widthMm={isChico ? 22 : 30}
                    heightMm={isChico ? 19.5 : 27}
                  />
                </div>
              )}

              <div className="flyer-ahora-block">
                <div className="flyer-ahora-label">Ahora</div>
                <div
                  className="flyer-main-price"
                  style={{ fontSize: `${mainPricePt}pt` }}
                >
                  <span className="flyer-currency">{currency}</span>
                  <span className="flyer-int">{ahoraParts.integer}</span>
                  {ahoraParts.decimals && (
                    <span className="flyer-dec">,{ahoraParts.decimals}</span>
                  )}
                </div>
              </div>

              {isDiscount && data.precioAntes && (
                <div className="flyer-antes-row">
                  <span className="flyer-antes-label">Antes{isChico ? '' : ':'}</span>
                  <span className="flyer-antes-price">
                    {currency} {antesParts.integer}
                    {antesParts.decimals ? `,${antesParts.decimals}` : ''}
                  </span>
                </div>
              )}
            </div>

            {/* Columna derecha: 12 CUminiTAS + Desde + Cuota */}
            {showInstallments && (
              <div className="flyer-installments-col">
                <img
                  src="/assets/12-minicuotas.png"
                  alt="12 CUminiTAS"
                  className={`minicuotas-logo ${grayscaleLogo ? 'logo-bw' : ''}`}
                />
                <div className="installment-price-row">
                  <div className="installment-prefix">
                    <span className="installment-desde">Desde</span>
                    <span className="installment-bs">Bs</span>
                  </div>
                  <div className="installment-amount">
                    <span className="installment-int">{cuotaParts.integer}</span>
                    {cuotaParts.decimals && (
                      <span className="installment-dec">,{cuotaParts.decimals}</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* FILA INFERIOR: DESCRIPCIÓN DEL PRODUCTO + SKU */}
          <div className="flyer-bottom-section">
            <div
              className="flyer-product-title"
              style={{ fontSize: `${titlePt}pt` }}
            >
              {(data.producto || '').toUpperCase()}
            </div>
            {data.sku && (
              <div className="flyer-sku">
                SKU:{isChico ? '' : ' '}
                {data.sku.toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
