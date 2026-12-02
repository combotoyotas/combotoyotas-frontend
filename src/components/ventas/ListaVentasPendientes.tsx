'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import RegistrarAbono from './RegistrarAbono'
import { ventasApi } from '@/lib/ventasApi'
import { formatBoletaNumeros } from '@/utils/formatBoletaNumeros'

interface BoletaInfo {
  id: string
  numero: number
  numeros?: number[]
  estado: string
  rifa_nombre: string
}

interface VentaPendiente {
  id: number
  monto_total: number
  total_pagado: number
  saldo_pendiente: number
  estado_venta: string
  created_at: string
  boletas?: BoletaInfo[]
}

interface Props {
  clienteId?: string
  ventaIdDirecta?: string  // Si se pasa, ir directamente a RegistrarAbono sin listar
  boletaDestacada?: number   // Resaltar esta boleta en la lista (búsqueda por #)
  ventaDestacadaId?: string  // Resaltar la venta que contiene la boleta buscada
  /** Cuando el cliente ya no tiene compras con saldo (tras abonar). */
  onTodasVentasCompletadas?: () => void
  /** Tras abrir la venta que venía de búsqueda por boleta (una sola vez). */
  onVentaDirectaConsumida?: () => void
}

export default function ListaVentasPendientes({
  clienteId,
  ventaIdDirecta,
  boletaDestacada,
  ventaDestacadaId,
  onTodasVentasCompletadas,
  onVentaDirectaConsumida,
}: Props) {
  const [ventas, setVentas] = useState<VentaPendiente[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ventaSeleccionada, setVentaSeleccionada] =
    useState<VentaPendiente | null>(null)
  const [registrarAbonoKey, setRegistrarAbonoKey] = useState(0)
  const [avisoTrasAbono, setAvisoTrasAbono] = useState<string | null>(null)

  const [ventaDirecta, setVentaDirecta] = useState<string | null>(null)
  const ventaDirectaConsumidaRef = useRef(false)

  const ventasConSaldo = ventas.filter((v) => (v.saldo_pendiente ?? 0) > 0)

  const fetchVentas = useCallback(async (): Promise<VentaPendiente[]> => {
    if (!clienteId) return []

    try {
      setLoading(true)
      setError(null)

      const response = await ventasApi.getVentasPorCliente(clienteId)

      if (!response.success) {
        throw new Error(response.message)
      }

      const data = response.data ?? []
      setVentas(data)
      return data
    } catch (err: any) {
      setError(err.message || 'Error cargando ventas')
      return []
    } finally {
      setLoading(false)
    }
  }, [clienteId])

  useEffect(() => {
    if (ventaIdDirecta && !ventaDirectaConsumidaRef.current) {
      ventaDirectaConsumidaRef.current = true
      setVentaDirecta(ventaIdDirecta)
      onVentaDirectaConsumida?.()
      void fetchVentas()
      return
    }
    if (!ventaDirecta) {
      void fetchVentas()
    }
  }, [clienteId, ventaIdDirecta, ventaDirecta, fetchVentas, onVentaDirectaConsumida])

  const continuarTrasAbono = useCallback(
    async (ventaIdActual: string) => {
      setAvisoTrasAbono(null)
      const lista = await fetchVentas()
      const pendientes = lista.filter((v) => (v.saldo_pendiente ?? 0) > 0)

      if (pendientes.length === 0) {
        setVentaSeleccionada(null)
        setVentaDirecta(null)
        onTodasVentasCompletadas?.()
        return
      }

      const misma = pendientes.find((v) => String(v.id) === String(ventaIdActual))
      if (misma) {
        setVentaDirecta(null)
        setVentaSeleccionada(misma)
        setRegistrarAbonoKey((k) => k + 1)
        setAvisoTrasAbono('Esta compra aún tiene saldo. Puedes registrar otro abono.')
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      const destacada =
        ventaDestacadaId != null
          ? pendientes.find((v) => String(v.id) === String(ventaDestacadaId))
          : undefined
      const siguiente = destacada ?? pendientes[0]

      setVentaDirecta(null)
      setVentaSeleccionada(siguiente)
      setRegistrarAbonoKey((k) => k + 1)
      const etiqueta =
        siguiente.boletas?.[0]?.rifa_nombre ||
        `compra del ${new Date(siguiente.created_at).toLocaleDateString('es-CO')}`
      setAvisoTrasAbono(
        pendientes.length > 1
          ? `Siguiente compra: ${etiqueta} (${pendientes.length} con saldo).`
          : `Otra compra con saldo: ${etiqueta}.`
      )
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [fetchVentas, onTodasVentasCompletadas, ventaDestacadaId]
  )

  // Si hay ventaDirecta, ir directo al componente RegistrarAbono
  if (ventaDirecta) {
    return (
      <>
        {avisoTrasAbono && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            {avisoTrasAbono}
          </div>
        )}
        <RegistrarAbono
          key={`${ventaDirecta}-${registrarAbonoKey}`}
          ventaId={ventaDirecta}
          comprasPendientesCount={ventasConSaldo.length}
          onBack={() => {
            setVentaDirecta(null)
            void fetchVentas()
          }}
          onAbonoRegistrado={() => void continuarTrasAbono(ventaDirecta)}
          onVerTodasCompras={() => {
            setVentaDirecta(null)
            setVentaSeleccionada(null)
            void fetchVentas()
          }}
        />
      </>
    )
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <p className="text-slate-600">Cargando ventas pendientes...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
        <p className="text-red-600 font-medium">Error:</p>
        <p className="text-slate-700 mt-1">{error}</p>
      </div>
    )
  }

  if (!ventasConSaldo.length && !ventaSeleccionada) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-2">
          Ventas Pendientes
        </h2>
        <p className="text-slate-600">
          Este cliente no tiene compras con saldo pendiente.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {avisoTrasAbono && !ventaSeleccionada && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          {avisoTrasAbono}
        </div>
      )}
      {!ventaSeleccionada && (
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-1">
            Compras con saldo ({ventasConSaldo.length})
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Elige una compra para abonar. Al terminar un abono pasarás a la siguiente sin volver a
            buscar al cliente.
          </p>

          <div className="space-y-4">
            {ventasConSaldo.map((venta) => {
              const esVentaDestacada = ventaDestacadaId != null && String(venta.id) === ventaDestacadaId
              return (
              <div
                key={venta.id}
                className={`border rounded-lg p-4 ${
                  esVentaDestacada
                    ? 'border-blue-400 bg-blue-50/40 ring-1 ring-blue-200'
                    : 'border-slate-200'
                }`}
              >
                {esVentaDestacada && (
                  <p className="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">
                    ⭐ Venta con la boleta buscada
                  </p>
                )}
                <div className="flex justify-between items-start">
                  <div className="space-y-1 flex-1">
                    {/* Proyecto si está disponible */}
                    {venta.boletas && venta.boletas.length > 0 && venta.boletas[0].rifa_nombre && (
                      <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">
                        {venta.boletas[0].rifa_nombre}
                      </p>
                    )}

                    {/* Boletas */}
                    {venta.boletas && venta.boletas.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 my-1.5">
                        {venta.boletas.map((b) => {
                          const nums = Array.isArray(b.numeros) && b.numeros.length > 0
                            ? b.numeros
                            : [b.numero]
                          const esBoletaBuscada =
                            boletaDestacada != null && nums.includes(boletaDestacada)
                          return (
                          <span
                            key={b.id}
                            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                              esBoletaBuscada
                                ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                                : b.estado === 'PAGADA' ? 'bg-green-100 text-green-700' :
                                b.estado === 'ABONADA' ? 'bg-yellow-100 text-yellow-700' :
                                b.estado === 'RESERVADA' ? 'bg-blue-100 text-blue-700' :
                                'bg-slate-100 text-slate-600'
                            }`}
                          >
                            🎫 {formatBoletaNumeros(b.numeros, b.numero)}
                            {esBoletaBuscada && <span>← buscada</span>}
                            <span className="opacity-70">
                              {b.estado === 'PAGADA' ? '✅' :
                               b.estado === 'ABONADA' ? '💰' :
                               b.estado === 'RESERVADA' ? '🔒' : ''}
                            </span>
                          </span>
                        )})}
                      </div>
                    )}

                    <p className="text-xs text-slate-400">
                      {new Date(venta.created_at).toLocaleDateString()}
                    </p>

                    <div className="flex gap-4 text-sm mt-1">
                      <span className="text-slate-700">
                        Total: <strong>${venta.monto_total.toLocaleString('es-CO')}</strong>
                      </span>
                      <span className="text-green-600">
                        Pagado: ${venta.total_pagado.toLocaleString('es-CO')}
                      </span>
                      <span className="text-red-600 font-semibold">
                        Saldo: ${venta.saldo_pendiente.toLocaleString('es-CO')}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setVentaSeleccionada(venta)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm ml-3 flex-shrink-0"
                  >
                    Gestionar
                  </button>
                </div>
              </div>
            )})}
          </div>
        </div>
      )}

      {ventaSeleccionada && (
        <>
          {avisoTrasAbono && (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {avisoTrasAbono}
            </div>
          )}
          <RegistrarAbono
            key={`${ventaSeleccionada.id}-${registrarAbonoKey}`}
            ventaId={ventaSeleccionada.id.toString()}
            comprasPendientesCount={ventasConSaldo.length}
            onBack={() => {
              setVentaSeleccionada(null)
              setAvisoTrasAbono(null)
              void fetchVentas()
            }}
            onAbonoRegistrado={() =>
              void continuarTrasAbono(String(ventaSeleccionada.id))
            }
            onVerTodasCompras={() => {
              setVentaSeleccionada(null)
              setAvisoTrasAbono(null)
              void fetchVentas()
            }}
          />
        </>
      )}
    </div>
  )
}