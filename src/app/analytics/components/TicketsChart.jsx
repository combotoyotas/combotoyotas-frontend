"use client";
import '@/lib/chartjs';
import React, { useEffect, useState } from 'react';
import { Doughnut } from 'react-chartjs-2';

export default function TicketsChart({ resumen, boletasPeriodo, hayFiltro, enfocarMovidas = false }) {
  const [legendBottom, setLegendBottom] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setLegendBottom(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (!resumen) return null;

  const usePeriodo = hayFiltro && boletasPeriodo;

  const boletasMovidasResumen =
    Number(resumen.pagadas) +
    Number(resumen.reservadas) +
    Number(resumen.abonadas);

  const useMovidasGlobal = !usePeriodo && enfocarMovidas;

  const data = usePeriodo
    ? [
        boletasPeriodo.pagadas,
        boletasPeriodo.reservadas,
        boletasPeriodo.abonadas,
      ]
    : useMovidasGlobal
      ? [resumen.pagadas, resumen.reservadas, resumen.abonadas]
      : [
          resumen.disponibles,
          resumen.reservadas,
          resumen.abonadas,
          resumen.pagadas,
        ];

  const labels = usePeriodo || useMovidasGlobal
    ? ['Pagadas', 'Reservadas', 'Abonadas']
    : ['Disponibles', 'Reservadas', 'Abonadas', 'Pagadas'];

  const colors = usePeriodo || useMovidasGlobal
    ? ['#34d399', '#fbbf24', '#818cf8']
    : ['#475569', '#fbbf24', '#818cf8', '#34d399'];

  const sumData = () => data.reduce((s, v) => s + Number(v || 0), 0);

  const totalMovidas = usePeriodo
    ? sumData()
    : useMovidasGlobal
      ? boletasMovidasResumen
      : null;

  const totalDistribucion =
    usePeriodo || useMovidasGlobal ? totalMovidas : sumData();

  const etiquetaTotal = usePeriodo || useMovidasGlobal ? 'movidas' : 'total';
  const mostrarTotal = totalDistribucion != null;
  const totalFormateado = Number(totalDistribucion || 0).toLocaleString('es-CO');

  const vacioSinMovimiento =
    (usePeriodo || useMovidasGlobal) && Number(totalMovidas) === 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 lg:p-8 min-w-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 sm:mb-6 min-w-0">
        <h2 className="text-base sm:text-xl font-semibold text-slate-900 break-words">
          {usePeriodo ? 'Boletas del Periodo' : 'Distribución de Boletas'}
        </h2>
        {mostrarTotal && (
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 font-medium self-start">
            {totalFormateado} {etiquetaTotal}
          </span>
        )}
      </div>
      {vacioSinMovimiento ? (
        <div className="flex flex-col items-center justify-center h-48 sm:h-64 text-slate-400 px-2 text-center">
          <svg className="w-10 h-10 sm:w-12 sm:h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <p className="text-sm">Sin movimiento de boletas en este periodo</p>
        </div>
      ) : (
        <div
          className={`relative w-full min-w-0 ${legendBottom ? 'min-h-[18rem]' : 'min-h-[14rem] sm:min-h-64'}`}
        >
          <div className={`relative w-full ${legendBottom ? 'h-56' : 'h-56 sm:h-64'}`}>
            <Doughnut
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                  legend: {
                    position: legendBottom ? 'bottom' : 'right',
                    labels: {
                      color: '#64748b',
                      font: { family: 'inherit', size: 11 },
                      usePointStyle: true,
                      boxWidth: 8,
                      padding: 12,
                      generateLabels: (chart) => {
                        const dataset = chart.data.datasets[0];
                        return chart.data.labels.map((label, i) => ({
                          text: `${label} (${Number(dataset.data[i] || 0).toLocaleString('es-CO')})`,
                          fillStyle: dataset.backgroundColor[i],
                          strokeStyle: dataset.backgroundColor[i],
                          lineWidth: 0,
                          hidden: !chart.getDataVisibility(i),
                          index: i,
                          pointStyle: 'circle',
                        }));
                      },
                    },
                  },
                },
              }}
              data={{
                labels,
                datasets: [{
                  data,
                  backgroundColor: colors,
                  borderWidth: 0,
                  hoverOffset: 4,
                }],
              }}
            />
            {mostrarTotal && (
              <div
                className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none ${
                  legendBottom ? '' : 'pr-[38%] sm:pr-[40%]'
                }`}
                aria-hidden
              >
                <p className="text-xl sm:text-2xl font-bold text-slate-900 leading-none">
                  {totalFormateado}
                </p>
                <p className="text-[10px] sm:text-xs text-slate-500 mt-1 uppercase tracking-wide">
                  {etiquetaTotal}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
