/**
 * Configuración compartida de plantillas en milímetros (mm).
 * Este archivo NO depende del DOM y puede reutilizarse directamente en React Native.
 */

export const TEMPLATES = {
  'estandar-carta': {
    id: 'estandar-carta',
    name: 'Estándar Carta',
    shortName: 'Estándar Carta',
    sizeGroup: 'grande',
    variant: 'antes-ahora',
    description: 'Folleto Estándar Carta (21 × 27,94 cm).',
    sheet: {
      widthMm: 210,
      heightMm: 279.4,
      orientation: 'portrait',
    },
    /** Recuadro blanco medido en antes-ahora-grande.jpg: 21 cm × 15,2 cm */
    safeBox: {
      widthMm: 210,
      heightMm: 152,
      topMm: 68,
      leftMm: 0,
      paddingXMm: 10, // Margen lateral de 1 cm
      paddingYMm: 4,
    },
    features: {
      hasDiscount: true,
      defaultShowBadge: true,
      hasInstallments: true,
    },
    defaults: {
      producto:
        'SET TALADRO INALAMBRICO 20V + AMOLADORA 750W 115mm C/3 DISCOS +1 BAT, CARGADOR Y BROCA COOFIX',
      sku: 'HER002979',
      precioAhora: '579',
      precioAntes: '649',
      cuotaDesde: '70,97',
      porcentajeAhorroManual: '',
      showBadge: true,
      showInstallments: true,
      currency: 'Bs.',
    },
  },

  'media-carta': {
    id: 'media-carta',
    name: 'Media Carta',
    shortName: 'Media Carta',
    sizeGroup: 'chico',
    variant: 'antes-ahora',
    description: 'Folleto Media Carta (21 × 14 cm).',
    sheet: {
      widthMm: 210,
      heightMm: 140,
      orientation: 'portrait',
    },
    /** La impresora siempre recibe la hoja en VERTICAL (21 cm de ancho × alto Carta) */
    printPage: {
      widthMm: 210,
      heightMm: 279.4,
      orientation: 'portrait',
    },
    /** Recuadro blanco medido físicamente: X = 2,4 cm a 18,2 cm (15,8 cm), Y = 4,0 cm a 11,7 cm (7,7 cm) */
    safeBox: {
      widthMm: 158,
      heightMm: 77,
      topMm: 40,
      leftMm: 24,
      paddingXMm: 4,
      paddingYMm: 2.5,
    },
    features: {
      hasDiscount: true,
      defaultShowBadge: true,
      hasInstallments: true,
    },
    defaults: {
      producto: 'SOPORTE TV FIJO SLIM 32IN A 55IN CAPACIDAD DE PESO 50KG ACE',
      sku: 'ORG000846',
      precioAhora: '3999,00',
      precioAntes: '7599',
      cuotaDesde: '485,74',
      porcentajeAhorroManual: '',
      showBadge: true,
      showInstallments: true,
      currency: 'Bs',
    },
  },
};

export const TEMPLATE_LIST = Object.values(TEMPLATES);
