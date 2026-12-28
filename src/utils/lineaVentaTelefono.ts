/** Extrae teléfono de contacto desde nombre/descripción de línea de venta (mismo criterio que backend). */
export function telefonoDesdeLineaVenta(
  nombre?: string | null,
  descripcion?: string | null
): string | null {
  for (const raw of [nombre, descripcion]) {
    const s = String(raw ?? '').trim()
    if (!s) continue
    const digits = s.replace(/\D/g, '')
    if (digits.length >= 7 && digits.length <= 15) return digits
  }
  return null
}

export function telefonoDesdeLineaItem(linea?: {
  nombre?: string | null
  descripcion?: string | null
} | null): string | null {
  if (!linea) return null
  return telefonoDesdeLineaVenta(linea.nombre, linea.descripcion)
}