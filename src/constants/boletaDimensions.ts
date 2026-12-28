/** Ancho total del ticket (vertical: arte arriba + datos abajo). */
export const BOLETA_WIDTH = 800

/** Franja inferior con reglas, abono/deuda, cliente, QR y número. */
export const BOLETA_FOOTER_HEIGHT = 268

/** Ancho máximo en pantalla (el ticket sigue renderizándose a 800px; el wrapper escala). */
export const BOLETA_PREVIEW_MAX_WIDTH = 360

/** Altura máxima visible en pantalla (misma escala proporcional que el ancho). */
export const BOLETA_PREVIEW_MAX_HEIGHT = 480

/**
 * Altura del arte según banner oficial (2504×1417) a ancho completo.
 */
export const BOLETA_ART_DEFAULT_HEIGHT = Math.round(BOLETA_WIDTH * (1417 / 2504))

/** Altura total por defecto del ticket vertical. */
export const BOLETA_DEFAULT_HEIGHT = BOLETA_ART_DEFAULT_HEIGHT + BOLETA_FOOTER_HEIGHT

/** @deprecated Layout horizontal — usar BOLETA_WIDTH */
export const BOLETA_RIGHT_WIDTH = BOLETA_WIDTH

/** @deprecated Layout horizontal */
export const BOLETA_LEFT_WIDTH = 210

/** Calcula altura solo del panel de arte (sin franja inferior). */
export function boletaArtHeightForImage(naturalWidth: number, naturalHeight: number): number {
  if (!naturalWidth || !naturalHeight) return BOLETA_ART_DEFAULT_HEIGHT
  return Math.round(BOLETA_WIDTH * (naturalHeight / naturalWidth))
}

/** @deprecated usar boletaArtHeightForImage */
export function boletaHeightForImage(naturalWidth: number, naturalHeight: number): number {
  return boletaArtHeightForImage(naturalWidth, naturalHeight)
}

export function boletaTicketTotalHeight(artHeight: number): number {
  return artHeight + BOLETA_FOOTER_HEIGHT
}

/**
 * Bono sobre arte (solo layout horizontal legacy en exports antiguos).
 */
export const BOLETA_ARTE_BONO = {
  right: '0.92%',
  bottom: '1.72%',
  height: '15%',
  numeroHeight: '8.65%',
  gap: '0.9%',
  numeroWidth: '6.75%',
  bonoWidth: '35.2%',
} as const

export function bonoFooterHeightPx(ticketHeight: number): number {
  const pct = parseFloat(BOLETA_ARTE_BONO.height) / 100
  return Math.round(ticketHeight * pct)
}

export function bonoNumeroHeightPx(ticketHeight: number): number {
  const pct = parseFloat(BOLETA_ARTE_BONO.numeroHeight) / 100
  return Math.round(ticketHeight * pct)
}