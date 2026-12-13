import React from 'react';

/**
 * Burbuja tipo gota/lágrima de "% Ahorro" fiel a la forma "Lágrima" del PPTX y la muestra impresa.
 * SVG vectorial puro para máxima nitidez en impresión.
 */
export function SavingsBadge({ percent, widthMm = 23, heightMm = 21 }) {
  const display = percent > 0 ? `${percent}%` : '0%';
  return (
    <svg
      viewBox="0 0 110 100"
      style={{
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
        display: 'block',
        flexShrink: 0,
      }}
      aria-label={`${display} Ahorro`}
    >
      {/* Forma de lágrima con punta inferior derecha */}
      <path
        d="M55,4 C85,4 106,25 106,54 L106,96 L55,96 C25,96 4,76 4,50 C4,24 25,4 55,4 Z"
        fill="#111111"
      />
      <text
        x="55"
        y="48"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Roboto, Arial, sans-serif"
        fontWeight="900"
        fontSize="31"
      >
        {display}
      </text>
      <text
        x="55"
        y="76"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Roboto, Arial, sans-serif"
        fontWeight="700"
        fontSize="19"
      >
        Ahorro
      </text>
    </svg>
  );
}
