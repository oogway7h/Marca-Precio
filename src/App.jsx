import React, { useEffect, useMemo, useState } from 'react';
import { TEMPLATE_LIST, TEMPLATES } from './templates/config';
import {
  PRODUCTS_CATALOG,
  estimateInstallment12,
  formatNumberToInput,
} from './data/products';
import { FlyerCanvas } from './components/FlyerCanvas';

const CALIBRATION_STORAGE_KEY = 'ace_flyer_calibration_v1';

function loadCalibration() {
  try {
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {
    chico: { offsetX: 0, offsetY: 0 },
    grande: { offsetX: 0, offsetY: 0 },
  };
}

function formatCm(mm) {
  return Number((mm / 10).toFixed(1));
}

export default function App() {
  const [selectedId, setSelectedId] = useState('estandar-carta');
  const template = TEMPLATES[selectedId];

  // Búsqueda por SKU y producto seleccionado
  const [skuQuery, setSkuQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS_CATALOG[0]);

  // Opciones de visualización (burbuja y minicuotas)
  const [showBadge, setShowBadge] = useState(true);
  const [showInstallments, setShowInstallments] = useState(true);

  const [calibration, setCalibration] = useState(loadCalibration);
  const [showGuide, setShowGuide] = useState(true);
  const [previewZoom, setPreviewZoom] = useState(0.62);

  const currentCal = calibration[template.sizeGroup] || { offsetX: 0, offsetY: 0 };

  const formData = useMemo(() => {
    const hasPromo =
      Boolean(selectedProduct.precioPromoSugerido) &&
      selectedProduct.precioPromoSugerido < selectedProduct.precioRegular;
    const finalPrice = hasPromo
      ? selectedProduct.precioPromoSugerido
      : selectedProduct.precioRegular;

    return {
      producto: selectedProduct.producto,
      sku: selectedProduct.sku,
      precioAhora: formatNumberToInput(finalPrice),
      precioAntes: hasPromo ? formatNumberToInput(selectedProduct.precioRegular) : '',
      cuotaDesde:
        selectedProduct.cuotaDesdePromo || estimateInstallment12(finalPrice),
      porcentajeAhorroManual: '',
      showBadge,
      showInstallments,
      currency: template.defaults.currency || 'Bs',
    };
  }, [selectedProduct, showBadge, showInstallments, template]);

  // Guardar calibración en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(calibration));
    } catch {
      // ignore
    }
  }, [calibration]);

  // Ajustar zoom inicial cómodo según tamaño de hoja
  useEffect(() => {
    setPreviewZoom(template.sizeGroup === 'chico' ? 0.9 : 0.62);
  }, [template.sizeGroup]);

  // Inyectar regla @page dinámica siempre en VERTICAL (portrait)
  useEffect(() => {
    const styleId = 'dynamic-print-page-size';
    let styleEl = document.getElementById(styleId);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    const page = template.printPage || template.sheet;
    styleEl.textContent = `
      @media print {
        @page {
          size: ${page.widthMm}mm ${page.heightMm}mm portrait;
          margin: 0 !important;
        }
      }
    `;
  }, [template]);

  const filteredProducts = useMemo(() => {
    const q = skuQuery.trim().toLowerCase();
    if (!q) return PRODUCTS_CATALOG;
    return PRODUCTS_CATALOG.filter(
      (p) =>
        p.sku.toLowerCase().includes(q) ||
        p.producto.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q)
    );
  }, [skuQuery]);

  const handleSelectProduct = (product) => {
    setSkuQuery(product.sku);
    setShowDropdown(false);
    setSelectedProduct(product);
  };

  const updateCalibration = (axis, delta) => {
    const group = template.sizeGroup;
    setCalibration((prev) => ({
      ...prev,
      [group]: {
        ...prev[group],
        [axis]: Math.round(((prev[group]?.[axis] || 0) + delta) * 10) / 10,
      },
    }));
  };

  const resetCalibration = () => {
    const group = template.sizeGroup;
    setCalibration((prev) => ({
      ...prev,
      [group]: { offsetX: 0, offsetY: 0 },
    }));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="app-shell">
      {/* BARRA LATERAL / FORMULARIO (se oculta al imprimir) */}
      <aside className="editor-panel no-print">
        {/* 1. BUSCADOR POR SKU */}
        <section className="panel-section">
          <label className="section-label" htmlFor="sku-search">
            1. Buscar producto por SKU
          </label>

          <div className="sku-search-wrap">
            <input
              id="sku-search"
              type="text"
              className="sku-search-input"
              value={skuQuery}
              onFocus={() => setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 160)}
              onChange={(e) => {
                setSkuQuery(e.target.value);
                setShowDropdown(true);
              }}
              placeholder="Escribe SKU (ej: HER002979, ORG000846, ILU...)"
              autoComplete="off"
            />
            {skuQuery && (
              <button
                type="button"
                className="sku-clear-btn"
                onClick={() => {
                  setSkuQuery('');
                  setShowDropdown(true);
                }}
                aria-label="Limpiar búsqueda"
              >
                ×
              </button>
            )}

            {showDropdown && (
              <div className="sku-dropdown">
                {filteredProducts.length === 0 ? (
                  <div className="sku-empty">No se encontró ningún producto con ese SKU.</div>
                ) : (
                  filteredProducts.map((item) => (
                    <button
                      key={item.sku}
                      type="button"
                      className={`sku-option ${
                        selectedProduct?.sku === item.sku ? 'selected' : ''
                      }`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectProduct(item);
                      }}
                    >
                      <div className="sku-option-top">
                        <span className="sku-code">{item.sku}</span>
                        <span className="sku-price">
                          Bs {formatNumberToInput(item.precioRegular)}
                        </span>
                      </div>
                      <div className="sku-option-name">{item.producto}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Chips rápidos de SKU para probar en 1 clic */}
          <div className="sku-chips">
            {PRODUCTS_CATALOG.map((item) => (
              <button
                key={item.sku}
                type="button"
                className={`sku-chip ${selectedProduct?.sku === item.sku ? 'active' : ''}`}
                onClick={() => handleSelectProduct(item)}
                title={item.producto}
              >
                {item.sku}
              </button>
            ))}
          </div>
        </section>

        {/* 2. SELECTOR DE TAMAÑO DE HOJA */}
        <section className="panel-section">
          <label className="section-label">2. Tamaño de hoja</label>
          <div className="template-grid">
            {TEMPLATE_LIST.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className={`template-btn ${selectedId === tpl.id ? 'active' : ''}`}
                onClick={() => setSelectedId(tpl.id)}
              >
                <span className="tpl-title">{tpl.shortName}</span>
                <span className="tpl-meta">
                  Hoja {formatCm(tpl.sheet.widthMm)}×{formatCm(tpl.sheet.heightMm)} cm · Caja{' '}
                  {formatCm(tpl.safeBox.widthMm)}×{formatCm(tpl.safeBox.heightMm)} cm
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 3. OPCIONES DE VISUALIZACIÓN */}
        <section className="panel-section">
          <label className="section-label">3. Opciones</label>
          <div className="toggles-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showBadge}
                onChange={(e) => setShowBadge(e.target.checked)}
              />
              Mostrar burbuja % Ahorro
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showInstallments}
                onChange={(e) => setShowInstallments(e.target.checked)}
              />
              Mostrar 12 mini CUOTAS
            </label>
          </div>
        </section>

        {/* 4. CALIBRACIÓN FINA EN MILÍMETROS */}
        <section className="panel-section">
          <div className="section-header-row">
            <label className="section-label">
              4. Calibración de impresora ({template.shortName})
            </label>
            <button type="button" className="link-btn" onClick={resetCalibration}>
              Reset 0 mm
            </button>
          </div>
          <p className="hint-text">
            Ajusta el desplazamiento en milímetros si tu impresora corre el texto al imprimir.
          </p>

          <div className="cal-grid">
            <div className="cal-control">
              <span>
                Horizontal (X): <strong>{currentCal.offsetX} mm</strong>
              </span>
              <div className="cal-buttons">
                <button type="button" onClick={() => updateCalibration('offsetX', -1)}>
                  ← -1 mm
                </button>
                <button type="button" onClick={() => updateCalibration('offsetX', 1)}>
                  +1 mm →
                </button>
              </div>
            </div>

            <div className="cal-control">
              <span>
                Vertical (Y): <strong>{currentCal.offsetY} mm</strong>
              </span>
              <div className="cal-buttons">
                <button type="button" onClick={() => updateCalibration('offsetY', -1)}>
                  ↑ -1 mm
                </button>
                <button type="button" onClick={() => updateCalibration('offsetY', 1)}>
                  +1 mm ↓
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* BOTÓN DE IMPRESIÓN */}
        <section className="panel-section print-cta-section">
          <button type="button" className="print-btn" onClick={handlePrint}>
            Imprimir
          </button>
        </section>
      </aside>

      {/* ÁREA DE VISTA PREVIA E IMPRESIÓN */}
      <main className="preview-stage">
        <div className="preview-toolbar no-print">
          <div className="toolbar-info">
            <strong>{template.name}</strong>
            <span>
              Hoja: {formatCm(template.sheet.widthMm)} × {formatCm(template.sheet.heightMm)} cm ·
              Recuadro: {formatCm(template.safeBox.widthMm)} × {formatCm(template.safeBox.heightMm)}{' '}
              cm
            </span>
          </div>

          <div className="toolbar-controls">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showGuide}
                onChange={(e) => setShowGuide(e.target.checked)}
              />
              Folleto
            </label>

            <div className="zoom-control">
              <span>Zoom:</span>
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(0.35, +(z - 0.1).toFixed(2)))}
              >
                -
              </button>
              <span>{Math.round(previewZoom * 100)}%</span>
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(1.2, +(z + 0.1).toFixed(2)))}
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="preview-canvas-container">
          <FlyerCanvas
            template={template}
            data={formData}
            calibration={currentCal}
            showGuide={showGuide}
            grayscaleLogo={true}
            previewScale={previewZoom}
          />
        </div>
      </main>
    </div>
  );
}
