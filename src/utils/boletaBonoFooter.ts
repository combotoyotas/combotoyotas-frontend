/** Datos mínimos de abono para el pie «BONO DE CANCELACION». */
export type AbonoBonoLine = {
  id?: string
  monto: number
  fecha: string
  estado?: string | null
}

export const BOLETA_BONO_MAX_ABONOS = 4

export type BonoFooterDetalle =
  | { kind: 'cancelado' }
  | { kind: 'abonos'; lineas: { monto: number; fechaLabel: string }[]; totalActivos: number }
  | { kind: 'pendiente' }
  | { kind: 'empty' }

export function formatFechaBono(fecha: string): string {
  try {
    const dt = new Date(fecha)
    if (isNaN(dt.getTime())) return fecha
    return dt.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch {
    return fecha
  }
}

export function formatMontoBono(monto: number): string {
  return `$${Number(monto).toLocaleString('es-CO')}`
}

export function getAbonosActivosOrdenados(abonos?: AbonoBonoLine[] | null): AbonoBonoLine[] {
  if (!abonos?.length) return []
  const activos = abonos.filter((a) => (a.estado ?? '').toString().trim().toUpperCase() !== 'ANULADO')
  return [...activos].sort((a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
}

/** Hasta 4 abonos en el bono (los más recientes si hay más en historial). */
export function abonosParaBonoFooter(abonos?: AbonoBonoLine[] | null): AbonoBonoLine[] {
  const all = getAbonosActivosOrdenados(abonos)
  if (all.length <= BOLETA_BONO_MAX_ABONOS) return all
  return all.slice(-BOLETA_BONO_MAX_ABONOS)
}

/** Tamaño de fuente por línea según cantidad (1–4) y alto del recuadro. */
export function bonoAbonoLineFontPx(bandBonoPx: number, lineCount: number): number {
  const n = Math.min(Math.max(lineCount, 1), BOLETA_BONO_MAX_ABONOS)
  const contentH = bandBonoPx * 0.56
  const gap = n > 1 ? 1.5 * (n - 1) : 0
  const lineBoxH = (contentH - gap) / n

  const bandScale: Record<number, number> = {
    1: 0.3,
    2: 0.24,
    3: 0.19,
    4: 0.15,
  }
  const fromBand = bandBonoPx * (bandScale[n] ?? 0.15)
  const fromHeight = lineBoxH * 0.82
  return Math.max(6, Math.round(Math.min(fromBand, fromHeight)))
}

export function bonoAbonoLinesGapPx(lineCount: number): number {
  const n = Math.min(Math.max(lineCount, 1), BOLETA_BONO_MAX_ABONOS)
  if (n <= 1) return 0
  if (n === 2) return 2
  if (n === 3) return 1.5
  return 1
}

/** Normaliza abonos de API (fecha / created_at) para el pie del bono. */
export function mapAbonosApiParaBono(
  raw?: Array<{
    monto: number
    fecha?: string
    created_at?: string
    estado?: string | null
  }> | null
): AbonoBonoLine[] {
  if (!raw?.length) return []
  return raw
    .map((a) => ({
      monto: Number(a.monto) || 0,
      fecha: String(a.fecha ?? a.created_at ?? new Date().toISOString()),
      estado: a.estado ?? 'CONFIRMADO',
    }))
    .filter((a) => a.monto > 0)
}

/** Si no hay líneas de abono, usa totalAbonado para mostrar al menos el abono actual. */
export function coalesceAbonosParaBono(opts: {
  abonos?: AbonoBonoLine[] | null
  totalAbonado?: number | null
  fechaFallback?: string
}): AbonoBonoLine[] | null {
  const activos = getAbonosActivosOrdenados(opts.abonos)
  if (activos.length) return activos
  const total = Number(opts.totalAbonado ?? 0)
  if (total > 0) {
    return [
      {
        monto: total,
        fecha: opts.fechaFallback || new Date().toISOString(),
        estado: 'CONFIRMADO',
      },
    ]
  }
  return null
}

/** Flags compartidos entre BoletaTicket y descarga masiva (HTML). */
export function computeBonoTicketFlags(opts: {
  estado: string
  tieneCliente: boolean
  deudaNum: number | null
}) {
  const estadoNorm = (opts.estado ?? '').toString().trim().toUpperCase()
  const esReservada = estadoNorm === 'RESERVADA'
  const esCancelada = estadoNorm === 'ANULADA' || estadoNorm === 'CANCELADA'
  const estadoPagadoWords = new Set(['CON_PAGO', 'PAGADA', 'PAGADO', 'VENDIDA'])
  const deudaNum = opts.deudaNum
  const tieneCliente = opts.tieneCliente

  const esAbonada =
    estadoNorm === 'ABONADA' ||
    (tieneCliente &&
      typeof deudaNum === 'number' &&
      deudaNum > 0 &&
      !estadoPagadoWords.has(estadoNorm))

  const esPagada =
    tieneCliente &&
    (estadoPagadoWords.has(estadoNorm) ||
      (typeof deudaNum === 'number' &&
        deudaNum <= 0 &&
        !esReservada &&
        estadoNorm !== 'ABONADA' &&
        !esCancelada))

  const bonoCancelado =
    tieneCliente &&
    (estadoPagadoWords.has(estadoNorm) ||
      (typeof deudaNum === 'number' &&
        deudaNum <= 0 &&
        !esReservada &&
        estadoNorm !== 'ABONADA' &&
        !esCancelada))

  return { estadoNorm, esReservada, esCancelada, esPagada, esAbonada, bonoCancelado }
}

export function resolveBonoFooterDetalle(opts: {
  bonoCancelado: boolean
  /** Muestra líneas de abono (ABONADA o saldo pendiente con cliente). */
  mostrarAbonos: boolean
  abonos?: AbonoBonoLine[] | null
  totalAbonado?: number | null
  fechaFallback?: string
}): BonoFooterDetalle {
  if (opts.bonoCancelado) return { kind: 'cancelado' }
  if (!opts.mostrarAbonos) return { kind: 'empty' }

  const coalesced = coalesceAbonosParaBono({
    abonos: opts.abonos,
    totalAbonado: opts.totalAbonado,
    fechaFallback: opts.fechaFallback,
  })
  const activos = getAbonosActivosOrdenados(coalesced)
  const visibles = abonosParaBonoFooter(coalesced)
  const lineas = visibles.map((a) => ({
    monto: Number(a.monto),
    fechaLabel: formatFechaBono(a.fecha),
  }))
  if (lineas.length === 0) return { kind: 'pendiente' }
  return { kind: 'abonos', lineas, totalActivos: activos.length }
}

const BONO_PANEL_BAND_PX = 64

/** HTML del panel «Bono de cancelación» (pie vertical, entre cláusulas y abono/deuda). */
export function bonoCancelacionPanelHtml(detalle: BonoFooterDetalle): string {
  if (detalle.kind === 'empty') {
    return '<div class="boleta-ticket__bono boleta-ticket__bono--empty" aria-hidden="true"></div>'
  }
  const title =
    '<p class="boleta-ticket__bono-title" style="margin:0;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;line-height:1.15;color:#111;">Bono de cancelación</p>'
  if (detalle.kind === 'cancelado') {
    return `<div class="boleta-ticket__bono"><div>${title}</div><p class="boleta-ticket__bono-cancelado" style="margin:2px 0 0;font-size:18px;font-weight:800;color:#15803d;letter-spacing:0.05em;line-height:1;">CANCELADO</p></div>`
  }
  if (detalle.kind === 'pendiente') {
    return `<div class="boleta-ticket__bono"><div>${title}</div><p class="boleta-ticket__bono-pendiente" style="margin:3px 0 0;font-size:11px;font-weight:700;color:#555;line-height:1.2;">Sin abonos</p></div>`
  }
  const n = detalle.lineas.length
  const linePx = bonoAbonoLineFontPx(BONO_PANEL_BAND_PX, n)
  const gapPx = bonoAbonoLinesGapPx(n)
  const lines = detalle.lineas
    .map(
      (l) =>
        `<p class="boleta-ticket__bono-line" style="margin:0;font-size:${linePx}px;font-weight:800;line-height:1.12;color:#111;white-space:nowrap;"><span>${formatMontoBono(l.monto)}</span><span style="opacity:0.65;"> · </span><span>${l.fechaLabel}</span></p>`
    )
    .join('')
  return `<div class="boleta-ticket__bono"><div>${title}</div><div class="boleta-ticket__bono-lines" style="margin-top:2px;display:flex;flex-direction:column;gap:${gapPx}px;">${lines}</div></div>`
}