import type { VendedorInfo } from '@/types/boleta'

type VendedorSources = {
  venta_vendedor_info?: (VendedorInfo & { rol?: string }) | null
  vendedor_info?: VendedorInfo | null
  vendedor_nombre?: string | null
  vendedor_telefono?: string | null
}

/** Vendedor que debe figurar en la boleta impresa (prioriza quien registró la venta). */
export function resolveBoletaVendedorDisplay(sources: VendedorSources): VendedorInfo | null {
  const raw =
    sources.venta_vendedor_info ??
    sources.vendedor_info ??
    (sources.vendedor_nombre?.trim()
      ? {
          id: '',
          nombre: sources.vendedor_nombre.trim(),
          telefono: sources.vendedor_telefono ?? null,
        }
      : null)

  if (!raw?.nombre?.trim()) return null
  return {
    id: raw.id ?? '',
    nombre: raw.nombre.trim(),
    email: raw.email,
    telefono: raw.telefono ?? sources.vendedor_telefono ?? null,
  }
}