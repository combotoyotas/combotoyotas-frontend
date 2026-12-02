/**
 * Prueba local del borrador de ventas (paso completado + expiración diaria).
 * Ejecutar: node scripts/probar-ventas-draft-completado.mjs
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// Réplica mínima de ventasNuevaDraft.ts (misma clave y forma)
const STORAGE_KEY = 'ventas-nueva-draft-v1'
const storage = new Map()

function saveVentasNuevaDraft(draft) {
  storage.set(STORAGE_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }))
}

function loadVentasNuevaDraft() {
  const raw = storage.get(STORAGE_KEY)
  if (!raw) return null
  const parsed = JSON.parse(raw)
  if (!parsed?.pasoActual) return null
  return parsed
}

function clearVentasNuevaDraft() {
  storage.delete(STORAGE_KEY)
}

function isVentasDraftSavedToday(savedAt) {
  const d = new Date(savedAt)
  const now = new Date()
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  )
}

function filterBoletasCarritoVigentes(boletas) {
  const now = Date.now()
  return boletas.filter((b) => {
    if (!b.bloqueo_hasta) return true
    const hasta = new Date(b.bloqueo_hasta).getTime()
    return !Number.isNaN(hasta) && hasta > now
  })
}

// Verificar que el fuente TypeScript declare paso «completado»
const __dirname = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(__dirname, '../src/lib/ventasNuevaDraft.ts'), 'utf8')
assert.match(src, /'completado'/, 'ventasNuevaDraft.ts debe incluir paso completado')
assert.match(src, /carritoCompletada/, 'ventasNuevaDraft.ts debe persistir carritoCompletada')
assert.match(src, /isVentasDraftSavedToday/, 'ventasNuevaDraft.ts debe exportar isVentasDraftSavedToday')

const snapshot = {
  ventaResponse: { id: 'venta-test-1', boletas: [{ id: 'b1', numero: 100 }] },
  tipoVenta: 'COMPLETA',
  medioPagoId: 'mp-1',
  notas: '',
  abonosPorBoleta: {},
  precioBoleta: 50000,
}

storage.clear()
saveVentasNuevaDraft({
  pasoActual: 'completado',
  rifaId: 'rifa-1',
  boletasSeleccionadas: [],
  cliente: { nombre: 'Test', telefono: '300', email: '', direccion: '', identificacion: '1' },
  mostrarReservas: false,
  carritoCompletada: snapshot,
})

let draft = loadVentasNuevaDraft()
assert.equal(draft?.pasoActual, 'completado')
assert.equal(draft?.carritoCompletada?.ventaResponse?.id, 'venta-test-1')
assert.ok(isVentasDraftSavedToday(draft.savedAt))
assert.ok(!isVentasDraftSavedToday(Date.now() - 25 * 60 * 60 * 1000))

clearVentasNuevaDraft()
assert.equal(loadVentasNuevaDraft(), null)

saveVentasNuevaDraft({
  pasoActual: 'resumen',
  rifaId: 'rifa-1',
  boletasSeleccionadas: [
    { id: 'x', numero: 1, bloqueo_hasta: new Date(Date.now() - 60000).toISOString() },
  ],
  cliente: { nombre: 'A', telefono: '1', email: '', direccion: '', identificacion: '' },
  mostrarReservas: false,
})
const vigentes = filterBoletasCarritoVigentes(loadVentasNuevaDraft().boletasSeleccionadas)
assert.equal(vigentes.length, 0)

// Integración página: debe usar onVentaFinalizada y restaurar completado
const pageSrc = readFileSync(join(__dirname, '../src/app/ventas/nueva-venta/page.tsx'), 'utf8')
assert.match(pageSrc, /handleVentaFinalizada/, 'nueva-venta debe manejar venta finalizada')
assert.match(pageSrc, /pasoActual === 'completado'/, 'nueva-venta debe renderizar paso completado')
assert.match(pageSrc, /isVentasDraftSavedToday/, 'nueva-venta debe expirar borrador al día siguiente')

const carritoSrc = readFileSync(join(__dirname, '../src/components/ventas/CarritoVentas.tsx'), 'utf8')
assert.match(carritoSrc, /persistirCompletada/, 'CarritoVentas debe persistir completada')
assert.match(carritoSrc, /restaurarCompletada/, 'CarritoVentas debe restaurar completada')

console.log('OK: probar-ventas-draft-completado — todas las comprobaciones pasaron')