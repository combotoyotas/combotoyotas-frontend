'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { setModuleLastPath } from '@/lib/moduleLastPath'
import { readUserRolFromStorage, shouldPersistModulePath } from '@/lib/moduleSessionCache'
import { useRouter, useSearchParams } from 'next/navigation'
import ClienteSearch from '@/components/ventas/ClienteSearch'
import { Cliente } from '@/types/ventas'
import { ventasApi } from '@/lib/ventasApi'
import ListaVentasPendientes from '@/components/ventas/ListaVentasPendientes'
import { formatBoletaNumeros, sanitizeBoletaSearchDigits } from '@/utils/formatBoletaNumeros'
import BoletaConsultaExternaPanel from '@/components/boletas/BoletaConsultaExternaPanel'
import type { BoletaBusquedaExterna } from '@/lib/boletaConsultaBusqueda'
import { rifaApi } from '@/lib/rifaApi'

interface ResultadoBusquedaBoleta {
  boleta_buscada: number
  boleta_buscada_numeros?: number[]
  rifa_nombre: string
  doble_oportunidad?: boolean
  venta_id: string
  estado_venta: string
  created_at: string
  cliente: {
    id: string
    nombre: string
    telefono: string
    email?: string
    identificacion?: string
    direccion?: string
  }
  monto_total: number
  total_pagado: number
  saldo_pendiente: number
  boletas: any[]
}

function GestionarAbonosPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const autoBusquedaEjecutada = useRef(false)

  useEffect(() => {
    const rol = readUserRolFromStorage()
    if (shouldPersistModulePath('ventas', rol)) {
      setModuleLastPath('ventas', '/ventas/gestionar')
    }
  }, [])

  const [modoBusqueda, setModoBusqueda] = useState<'boleta' | 'cliente'>('boleta')
  const [numeroBoleta, setNumeroBoleta] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null)
  const [resultadosBoleta, setResultadosBoleta] = useState<ResultadoBusquedaBoleta[] | null>(null)
  const [clienteDeBoleta, setClienteDeBoleta] = useState<Cliente | null>(null)
  const [boletaBuscadaNum, setBoletaBuscadaNum] = useState<number | null>(null)
  const [boletaBuscadaNumeros, setBoletaBuscadaNumeros] = useState<number[] | null>(null)
  const [ventaConBoletaId, setVentaConBoletaId] = useState<string | null>(null)

  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null)
  const [esAdminOficina, setEsAdminOficina] = useState(false)
  const [consultaInformativa, setConsultaInformativa] = useState<BoletaBusquedaExterna | null>(null)
  const [consultaInformativaLoading, setConsultaInformativaLoading] = useState(false)
  const [consultaInformativaNotFound, setConsultaInformativaNotFound] = useState(false)
  const [consultaNumero, setConsultaNumero] = useState<number | null>(null)

  const clienteActivo = clienteSeleccionado || clienteDeBoleta

  useEffect(() => {
    const rol = String(readUserRolFromStorage() || '').toUpperCase()
    setEsAdminOficina(rol === 'ADMIN')
  }, [])

  const volverVentas = () => router.push('/ventas')
  const volverDashboard = () => router.push('/mis-reportes')

  const aplicarClienteYVentaDesdeResultado = useCallback(
    (resultado: ResultadoBusquedaBoleta) => {
      setClienteDeBoleta({
        id: resultado.cliente.id,
        nombre: resultado.cliente.nombre,
        telefono: resultado.cliente.telefono,
        email: resultado.cliente.email,
        identificacion: resultado.cliente.identificacion,
        direccion: resultado.cliente.direccion,
      })
      setVentaConBoletaId(resultado.venta_id)
    },
    []
  )

  const buscarPorNumeroBoleta = useCallback(
    async (
      num: number,
      options?: { rifaId?: string; ventaIdPreferida?: string | null }
    ) => {
      setBuscando(true)
      setErrorBusqueda(null)
      setResultadosBoleta(null)
      setClienteDeBoleta(null)
      setBoletaBuscadaNum(null)
      setBoletaBuscadaNumeros(null)
      setVentaConBoletaId(null)
      setConsultaInformativa(null)
      setConsultaInformativaNotFound(false)
      setConsultaInformativaLoading(false)
      setConsultaNumero(null)

      const esAdmin = String(readUserRolFromStorage() || '').toUpperCase() === 'ADMIN'

      try {
        const response = await ventasApi.buscarBoletaParaAbono(num, options?.rifaId)
        const data = response.data

        if (!data.encontrada) {
          setErrorBusqueda(data.mensaje || 'Boleta no encontrada o sin saldo pendiente')
          if (esAdmin) {
            setConsultaNumero(num)
            setConsultaInformativaLoading(true)
            try {
              let rifaIdConsulta = options?.rifaId
              if (!rifaIdConsulta) {
                const rifasRes = await rifaApi.getRifasOperativas()
                const rifaActiva =
                  rifasRes.data.find((r) => r.estado === 'ACTIVA') || rifasRes.data[0]
                rifaIdConsulta = rifaActiva?.id
              }
              if (rifaIdConsulta) {
                const consulta = await ventasApi.buscarBoletaPorNumero(rifaIdConsulta, num)
                if (consulta.data) {
                  setConsultaInformativa(consulta.data as BoletaBusquedaExterna)
                } else {
                  setConsultaInformativaNotFound(true)
                }
              }
            } catch {
              setConsultaInformativaNotFound(true)
            } finally {
              setConsultaInformativaLoading(false)
            }
          }
          return
        }

        setResultadosBoleta(data.resultados)
        setBoletaBuscadaNum(num)
        const primero = data.resultados?.[0]
        setBoletaBuscadaNumeros(
          Array.isArray(primero?.boleta_buscada_numeros) && primero.boleta_buscada_numeros.length > 0
            ? primero.boleta_buscada_numeros.map(Number)
            : [num]
        )

        const ventaIdPref = options?.ventaIdPreferida?.trim()
        if (ventaIdPref) {
          const match = data.resultados.find(
            (r: ResultadoBusquedaBoleta) => String(r.venta_id) === ventaIdPref
          )
          if (match) {
            aplicarClienteYVentaDesdeResultado(match)
            return
          }
        }

        const clientesUnicos = new Map<string, ResultadoBusquedaBoleta>()
        for (const r of data.resultados) {
          if (r.cliente?.id) clientesUnicos.set(r.cliente.id, r)
        }

        if (clientesUnicos.size === 1) {
          aplicarClienteYVentaDesdeResultado(data.resultados[0])
        }
      } catch (err: any) {
        setErrorBusqueda(err.message || 'Error buscando boleta')
      } finally {
        setBuscando(false)
      }
    },
    [aplicarClienteYVentaDesdeResultado]
  )

  const buscarPorBoleta = async () => {
    const digits = sanitizeBoletaSearchDigits(numeroBoleta.trim())
    const num = parseInt(digits.replace(/^0+/, '') || digits, 10)
    if (!digits || isNaN(num) || num <= 0) {
      setErrorBusqueda('Ingresa un número de boleta válido (cualquiera de los dos del par)')
      return
    }
    await buscarPorNumeroBoleta(num)
  }

  useEffect(() => {
    if (autoBusquedaEjecutada.current) return
    if (searchParams.get('auto') !== '1') return
    const numeroParam = searchParams.get('numero')
    if (!numeroParam) return

    const num = parseInt(sanitizeBoletaSearchDigits(numeroParam).replace(/^0+/, '') || numeroParam, 10)
    if (isNaN(num) || num <= 0) return

    autoBusquedaEjecutada.current = true
    setModoBusqueda('boleta')
    setNumeroBoleta(String(num))
    const rifaId = searchParams.get('rifa_id') || undefined
    const ventaId = searchParams.get('venta_id')
    void buscarPorNumeroBoleta(num, { rifaId, ventaIdPreferida: ventaId })
  }, [searchParams, buscarPorNumeroBoleta])

  const resetBusqueda = () => {
    setNumeroBoleta('')
    setResultadosBoleta(null)
    setClienteDeBoleta(null)
    setBoletaBuscadaNum(null)
    setBoletaBuscadaNumeros(null)
    setVentaConBoletaId(null)
    setErrorBusqueda(null)
    setClienteSeleccionado(null)
    setConsultaInformativa(null)
    setConsultaInformativaNotFound(false)
    setConsultaInformativaLoading(false)
    setConsultaNumero(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const seleccionarClienteDeBoleta = (resultado: ResultadoBusquedaBoleta) => {
    setClienteDeBoleta({
      id: resultado.cliente.id,
      nombre: resultado.cliente.nombre,
      telefono: resultado.cliente.telefono,
      email: resultado.cliente.email,
      identificacion: resultado.cliente.identificacion,
      direccion: resultado.cliente.direccion,
    })
    setVentaConBoletaId(resultado.venta_id)
    if (Array.isArray(resultado.boleta_buscada_numeros) && resultado.boleta_buscada_numeros.length > 0) {
      setBoletaBuscadaNumeros(resultado.boleta_buscada_numeros.map(Number))
    }
  }

  return (
    <div className="px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
      <header className="mb-6 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={volverVentas}
            className="border border-slate-200 bg-white px-3 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-50 min-h-[40px]"
          >
            ← Ventas
          </button>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cobranza</p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Gestionar abonos
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl space-y-6">
        {esAdminOficina && (
          <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
            Puedes cobrar ventas hechas por <strong>cualquier admin</strong> (oficina). No puedes abonar
            boletas vendidas o en inventario de un <strong>vendedor</strong>; esas las cobra el vendedor.
          </p>
        )}

        {/* Selector de modo de búsqueda */}
        {!clienteActivo && (
          <div className="space-y-4">
            {/* Tabs de búsqueda */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="flex border-b border-slate-200">
                <button
                  onClick={() => { setModoBusqueda('boleta'); resetBusqueda() }}
                  className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 text-sm font-medium transition-colors min-h-[48px] ${
                    modoBusqueda === 'boleta'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  Buscar por # del par
                </button>
                <button
                  onClick={() => { setModoBusqueda('cliente'); resetBusqueda() }}
                  className={`flex-1 px-3 sm:px-6 py-3 sm:py-4 text-sm font-medium transition-colors border-l border-slate-200 min-h-[48px] ${
                    modoBusqueda === 'cliente'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  Buscar por cliente
                </button>
              </div>

              <div className="p-4 sm:p-6">
                {modoBusqueda === 'boleta' && (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-600">
                      Ingresa cualquier número de la boleta (en doble oportunidad, cualquiera de los dos del par).
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <div className="relative flex-1 w-full">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">#</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={numeroBoleta}
                          onChange={(e) => setNumeroBoleta(sanitizeBoletaSearchDigits(e.target.value))}
                          onKeyDown={(e) => e.key === 'Enter' && buscarPorBoleta()}
                          placeholder="Ej: 2738 o 5545"
                          maxLength={4}
                          className="w-full pl-8 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-blue-600 bg-white text-black text-lg font-semibold min-h-[48px]"
                        />
                      </div>
                      <button
                        onClick={buscarPorBoleta}
                        disabled={buscando || !numeroBoleta.trim()}
                        className="w-full sm:w-auto px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium whitespace-nowrap min-h-[48px]"
                      >
                        {buscando ? 'Buscando...' : '🔍 Buscar'}
                      </button>
                    </div>

                    {errorBusqueda && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-start gap-3">
                        <span className="text-amber-600 text-lg">⚠️</span>
                        <div>
                          <p className="text-amber-800 font-medium text-sm">{errorBusqueda}</p>
                          <p className="text-amber-700 text-xs mt-1">Solo boletas reservadas o con saldo pendiente aparecen aquí.</p>
                        </div>
                      </div>
                    )}

                    {esAdminOficina && errorBusqueda && boletaBuscadaNum == null && consultaNumero != null && (
                      <BoletaConsultaExternaPanel
                        loading={consultaInformativaLoading}
                        notFound={consultaInformativaNotFound}
                        numeroBuscado={consultaNumero}
                        data={consultaInformativa}
                      />
                    )}

                    {/* Varios clientes con la misma boleta (distintas rifas) */}
                    {resultadosBoleta && resultadosBoleta.length > 0 && !clienteDeBoleta && (
                      <div className="space-y-3">
                        <p className="text-sm text-slate-600 font-medium">
                          La boleta {formatBoletaNumeros(
                            resultadosBoleta[0]?.boleta_buscada_numeros,
                            boletaBuscadaNum
                          )} aparece en más de un cliente. Selecciona cuál gestionar:
                        </p>
                        {resultadosBoleta.map((r) => (
                          <button
                            key={`${r.venta_id}-${r.cliente.id}`}
                            onClick={() => seleccionarClienteDeBoleta(r)}
                            className="w-full text-left border border-slate-200 rounded-lg p-4 hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-semibold text-slate-900">{r.cliente.nombre}</p>
                                <p className="text-sm text-slate-600">{r.cliente.telefono}</p>
                                <p className="text-sm text-slate-500 mt-1">
                                  {r.rifa_nombre} · {r.boletas.length} boleta{r.boletas.length !== 1 ? 's' : ''}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-red-600 font-semibold">
                                  Saldo: ${r.saldo_pendiente.toLocaleString('es-CO')}
                                </p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {modoBusqueda === 'cliente' && (
                  <ClienteSearch
                    permitirCrear={false}
                    onClienteSelected={(cliente) => setClienteSeleccionado(cliente)}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Resultado: ventas del cliente (búsqueda por boleta o por cliente) */}
        {clienteActivo && (
          <div className="space-y-6">
            {boletaBuscadaNum != null && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span className="text-2xl shrink-0">🎫</span>
                  <div className="min-w-0">
                    <p className="text-sm text-blue-700">
                      Boleta {formatBoletaNumeros(boletaBuscadaNumeros, boletaBuscadaNum)} encontrada
                      {resultadosBoleta?.[0]?.rifa_nombre && (
                        <> en <strong>{resultadosBoleta.find(r => r.venta_id === ventaConBoletaId)?.rifa_nombre || resultadosBoleta[0].rifa_nombre}</strong></>
                      )}
                    </p>
                    <p className="text-xs text-blue-600 mt-0.5">
                      Se muestran todas las ventas pendientes de este cliente. El par buscado aparece resaltado.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetBusqueda}
                  className="w-full sm:w-auto shrink-0 px-3 py-2 text-sm border border-blue-300 text-blue-700 rounded-lg hover:bg-blue-100 min-h-[44px]"
                >
                  Nueva búsqueda
                </button>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-4 sm:p-6 overflow-hidden">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                    <span className="text-xl">{clienteDeBoleta ? '🎫' : '👤'}</span>
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-slate-900">{clienteActivo.nombre}</h2>
                    <p className="text-sm text-slate-600">{clienteActivo.telefono}</p>
                    {clienteActivo.identificacion && (
                      <p className="text-xs text-slate-500">CC: {clienteActivo.identificacion}</p>
                    )}
                    {clienteActivo.email && (
                      <p className="text-xs text-slate-500">{clienteActivo.email}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetBusqueda}
                  className="w-full sm:w-auto shrink-0 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 min-h-[44px]"
                >
                  Cambiar
                </button>
              </div>
            </div>

            <ListaVentasPendientes
              clienteId={clienteActivo.id}
              ventaIdDirecta={
                clienteDeBoleta && ventaConBoletaId ? ventaConBoletaId : undefined
              }
              boletaDestacada={boletaBuscadaNum ?? undefined}
              ventaDestacadaId={ventaConBoletaId ?? undefined}
              onVentaDirectaConsumida={() => setVentaConBoletaId(null)}
              onTodasVentasCompletadas={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        )}
      </main>
    </div>
  )
}

export default function GestionarAbonosPageRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600">
          Cargando gestión de abonos…
        </div>
      }
    >
      <GestionarAbonosPage />
    </Suspense>
  )
}