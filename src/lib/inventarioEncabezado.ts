/** Textos del encabezado del PDF de inventario (inventarioVendedorPdf.js). */

export const MARCA_RIFAS = 'RIFAS COMBOTOYOTAS'
export const PREFIJO_PREMIO_MAYOR = 'PREMIO MAYOR '
export const PREFIJO_PREMIO_ANTICIPADO = 'PREMIO ANTICIPADO '

/** Proyecto Combo Toyotas vigente (encabezado inventario / cuadrícula boletas). */
export const CUERPO_PREMIO_MAYOR_COMBO =
  '13 DE FEBRERO: LAND CRUISER ESTACAS + LAND CRUISER PRADO DIESEL + XTZ 150 0KM + 10 MILLONES.'
export const CUERPO_PREMIO_ANTICIPADO_COMBO = '16 DE ENERO : 10 MILLONES .'

function esRifaComboToyotas(nombre: string): boolean {
  return /COMBOTOYOTAS|LAND CRUISER|SEGUNDO PROYECTO/i.test(nombre)
}

export function cuerpoPremioMayor(rifaNombre: string): string {
  const n = String(rifaNombre || '').trim()
  if (!n || esRifaComboToyotas(n)) return CUERPO_PREMIO_MAYOR_COMBO
  return `13 DE FEBRERO: ${n}`
}

export function cuerpoPremioAnticipado(): string {
  return CUERPO_PREMIO_ANTICIPADO_COMBO
}

export function lineaVendedor(nombreVendedor: string | null | undefined): string {
  const nombre = String(nombreVendedor || '—').toUpperCase()
  return `VENDEDOR: ${nombre}`
}