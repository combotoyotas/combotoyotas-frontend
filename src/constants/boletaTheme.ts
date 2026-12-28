import { BOLETA_FOOTER_HEIGHT } from '@/constants/boletaDimensions'

/** Estilos inline para descarga masiva (ticket vertical). */
export const BOLETA_TICKET_STYLE =
  'display:flex;flex-direction:column;overflow:hidden;background:#fff;color:#111;border:1px solid #111;font-family:Helvetica,Arial,sans-serif;box-sizing:border-box;'

export const BOLETA_FOOTER_STYLE = `flex-shrink:0;display:flex;flex-direction:column;width:100%;min-height:${BOLETA_FOOTER_HEIGHT}px;box-sizing:border-box;border-top:1px solid #111;background:#fff;`

export const BOLETA_LEFT_STYLE =
  'flex-shrink:0;background:#fff;display:flex;flex-direction:column;align-items:center;text-align:center;border-right:1px solid #111;box-sizing:border-box;padding:8px 6px 10px;'

export const BOLETA_BODY_TEXT =
  'font-size:9px;color:#111;line-height:1.35;text-align:center;width:100%;'

/** Nombre y ciudad en el panel izquierdo (legibilidad en impresión). */
export const BOLETA_CLIENTE_NOMBRE_FONT_PX = 23
export const BOLETA_CLIENTE_CIUDAD_FONT_PX = 14
export const BOLETA_NUMERO_GRANDE_FONT_PX = 60

export const BOLETA_CLIENTE_NOMBRE_STYLE = `margin:0;font-weight:800;font-size:${BOLETA_CLIENTE_NOMBRE_FONT_PX}px;line-height:1.08;color:#111;text-transform:uppercase;`
export const BOLETA_CLIENTE_CIUDAD_STYLE = `margin:0;font-weight:600;font-size:${BOLETA_CLIENTE_CIUDAD_FONT_PX}px;line-height:1.3;color:#111;`

export function boletaClienteTelHtml(telefono?: string | null): string {
  const tel = String(telefono || '').trim() || '—'
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return `<p class="boleta-ticket__cliente-tel">Tel. ${esc(tel)}</p>`
}

export function boletaVendedorFooterHtml(nombre: string, telefono?: string | null): string {
  const n = String(nombre || '').trim()
  if (!n) return ''
  const tel = String(telefono || '').trim() || '—'
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  return `<div class="boleta-ticket__vendedor"><p class="boleta-ticket__vendedor-name">Vendedor: <span>${esc(n)}</span></p><p class="boleta-ticket__vendedor-tel">Tel. ${esc(tel)}</p></div>`
}

export const BOLETA_RULES_HTML = `
  <div class="boleta-ticket__rules" style="font-size:10px;font-weight:700;line-height:1.32;text-align:left;">
    <p style="margin:0">• boleta sin pagar no juega</p>
    <p style="margin:0">• valida hasta el dia del sorteo</p>
    <p style="margin:0">• juega hasta quedar en poder del publico</p>
  </div>`

export const BOLETA_BADGE_STYLES: Record<string, string> = {
  pagada:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#fff;margin-bottom:6px;background:#15803d;',
  reservada:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#fff;margin-bottom:6px;background:#2563eb;',
  bloqueada:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#111;margin-bottom:6px;background:#fde047;',
  abonada:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#111;margin-bottom:6px;background:#fb923c;',
  disponible:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#111;margin-bottom:6px;background:#6ee7b7;',
  cancelada:
    'width:100%;padding:4px 2px;font-size:9px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#fff;margin-bottom:6px;background:#dc2626;',
}

export const BOLETA_NUMERO_STYLE = `font-size:${BOLETA_NUMERO_GRANDE_FONT_PX}px;font-weight:900;line-height:0.92;margin:0;color:#111;text-align:right;letter-spacing:-0.03em;`

export const BOLETA_PRECIO_STYLE =
  'font-size:12px;font-weight:700;margin-top:4px;color:#111;text-align:center;'

export { BOLETA_BONO_FOOTER_HTML as BOLETA_BONO_HTML } from '@/constants/boletaBonoOverlay'
