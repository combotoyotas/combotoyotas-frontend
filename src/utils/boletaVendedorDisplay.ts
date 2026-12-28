import type { InventarioInfo, VendedorInfo } from '@/types/boleta'
import { telefonoDesdeLineaVenta } from '@/utils/lineaVentaTelefono'

type VendedorSources = {
  venta_vendedor_info?: (VendedorInfo & { rol?: string }) | null
  vendedor_info?: VendedorInfo | null
  inventario_info?: InventarioInfo | null
  vendedor_nombre?: string | null
  vendedor_telefono?: string | null
  /** Línea elegida en la reserva/venta inicial (no abonos posteriores). */
  linea_venta_nombre?: string | null
  linea_venta_telefono?: string | null
}

function telLimpio(value?: string | null): string | null {
  const t = String(value ?? '').trim()
  return t || null
}

/** Vendedor en boleta: quien registró la venta; si no tiene celular, inventario asignado. */
export function resolveBoletaVendedorDisplay(sources: VendedorSources): VendedorInfo | null {
  const sale =
    sources.venta_vendedor_info ??
    sources.vendedor_info ??
    (sources.vendedor_nombre?.trim()
      ? {
          id: '',
          nombre: sources.vendedor_nombre.trim(),
          telefono: sources.vendedor_telefono ?? null,
        }
      : null)

  const inv = sources.inventario_info
  const lineaTel = telLimpio(
    sources.linea_venta_telefono ??
      telefonoDesdeLineaVenta(sources.linea_venta_nombre, null)
  )
  const saleTel = telLimpio(lineaTel ?? sale?.telefono ?? sources.vendedor_telefono)
  const invTel = telLimpio(inv?.telefono)
  const invNombre = inv?.nombre?.trim()

  if (sale?.nombre?.trim() && saleTel) {
    return {
      id: sale.id ?? '',
      nombre: sale.nombre.trim(),
      email: sale.email,
      telefono: saleTel,
    }
  }

  if (inv && invNombre && invTel) {
    return {
      id: inv.id ?? '',
      nombre: invNombre,
      telefono: invTel,
    }
  }

  if (sale?.nombre?.trim()) {
    return {
      id: sale.id ?? '',
      nombre: sale.nombre.trim(),
      email: sale.email,
      telefono: saleTel,
    }
  }

  if (inv && invNombre) {
    return {
      id: inv.id ?? '',
      nombre: invNombre,
      telefono: invTel,
    }
  }

  return null
}