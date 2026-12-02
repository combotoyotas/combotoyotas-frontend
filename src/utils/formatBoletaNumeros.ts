/** Formatea uno o varios números de boleta: `#2809 · #7633` */
export function formatBoletaNumeros(
  numeros: number[] | null | undefined,
  fallback?: number | null
): string {
  const list =
    Array.isArray(numeros) && numeros.length > 0
      ? numeros
      : fallback != null
        ? [fallback]
        : []
  if (list.length === 0) return '—'
  return list.map((n) => `#${String(n).padStart(4, '0')}`).join(' · ')
}

/** Solo cifras del número de boleta (quita #, espacios y letras). */
export function sanitizeBoletaSearchDigits(term: string, maxDigits = 4): string {
  return String(term || '')
    .replace(/\D/g, '')
    .slice(0, maxDigits)
}

/**
 * Calidad del match para ordenar resultados (menor = mejor).
 * 0 = exacto, 1 = prefijo (1–3 cifras), Infinity = no coincide.
 *
 * Con 4 cifras (ej. 0001) solo hay match exacto sobre el número de boleta,
 * nunca por subcadena suelta (evita que "0001" → "1" coincida con #8119).
 */
export function scoreBoletaSearchMatch(
  numeros: number[] | null | undefined,
  term: string,
  fallbackNumero?: number | null
): number {
  const raw = sanitizeBoletaSearchDigits(term)
  if (!raw) return 0
  const list = normalizeNumeros(numeros, fallbackNumero)
  if (list.length === 0) return Infinity

  const termNum = Number(raw.replace(/^0+/, '') || '0')

  let best = Infinity
  for (const n of list) {
    const num = Number(n)
    const padded = String(num).padStart(4, '0')

    if (raw.length === 4) {
      if (padded === raw || num === termNum) {
        best = Math.min(best, 0)
      }
      continue
    }

    if (num === termNum || String(num) === raw || padded === raw.padStart(4, '0')) {
      best = Math.min(best, 0)
    } else if (padded.startsWith(raw)) {
      best = Math.min(best, 1)
    }
  }
  return best
}

/** True si el término de búsqueda coincide con alguno de los números (con o sin ceros). */
export function searchMatchesNumeros(
  numeros: number[] | null | undefined,
  term: string,
  fallbackNumero?: number | null
): boolean {
  const raw = sanitizeBoletaSearchDigits(term)
  // Sin cifras no hay match de número (evita que búsquedas por nombre marquen todo)
  if (!raw) return false
  return scoreBoletaSearchMatch(numeros, raw, fallbackNumero) < Infinity
}

/** True si algún número del par es exactamente el buscado. */
export function isExactBoletaNumberMatch(
  numeros: number[] | null | undefined,
  term: string,
  fallbackNumero?: number | null
): boolean {
  return scoreBoletaSearchMatch(numeros, term, fallbackNumero) === 0
}

/** Distancia mínima numérica al término (para ordenar parecidos). */
export function scoreBoletaSimilaridad(
  numeros: number[] | null | undefined,
  term: string,
  fallbackNumero?: number | null
): number {
  const raw = sanitizeBoletaSearchDigits(term)
  if (!raw) return Infinity
  const termNum = Number(raw.replace(/^0+/, '') || '0')
  const list = normalizeNumeros(numeros, fallbackNumero)
  if (list.length === 0) return Infinity

  let best = Infinity
  for (const n of list) {
    const num = Number(n)
    const diff = Math.abs(num - termNum)
    const padded = String(num).padStart(4, '0')
    const padTerm = raw.padStart(4, '0')
    let hamming = 0
    for (let i = 0; i < 4; i++) {
      if (padded[i] !== padTerm[i]) hamming += 1
    }
    const score = diff <= 25 ? diff : hamming <= 1 ? 50 + hamming : Infinity
    best = Math.min(best, score)
  }
  return best
}

/**
 * Boleta disponible “parecida” al número buscado (cuando el exacto no está libre).
 * Usa proximidad numérica (±25) o un dígito distinto en el mismo formato 4 cifras.
 */
export function isSimilarBoletaNumberMatch(
  numeros: number[] | null | undefined,
  term: string,
  fallbackNumero?: number | null,
  maxDiff = 25
): boolean {
  const raw = sanitizeBoletaSearchDigits(term)
  if (!raw || raw.length < 3) return false
  if (isExactBoletaNumberMatch(numeros, term, fallbackNumero)) return false

  if (raw.length < 4) {
    return searchMatchesNumeros(numeros, term, fallbackNumero)
  }

  return scoreBoletaSimilaridad(numeros, term, fallbackNumero) < Infinity
}

export function normalizeNumeros(
  numeros: number[] | null | undefined,
  fallback?: number | null
): number[] {
  if (Array.isArray(numeros) && numeros.length > 0) {
    return numeros.map(Number)
  }
  if (fallback != null) return [Number(fallback)]
  return []
}

export function resolveNumeroPrincipal(
  numeros: number[] | null | undefined,
  fallbackNumero?: number | null,
  numeroPrincipal?: number | null
): number | null {
  const list = normalizeNumeros(numeros, fallbackNumero)
  if (numeroPrincipal != null && list.includes(Number(numeroPrincipal))) {
    return Number(numeroPrincipal)
  }
  if (fallbackNumero != null) return Number(fallbackNumero)
  return list[0] ?? null
}

export function orderNumerosByPrincipal(
  numeros: number[] | null | undefined,
  fallbackNumero?: number | null,
  numeroPrincipal?: number | null
): number[] {
  const list = normalizeNumeros(numeros, fallbackNumero)
  const principal = resolveNumeroPrincipal(list, fallbackNumero, numeroPrincipal)
  if (principal == null || !list.includes(principal)) return list
  return [principal, ...list.filter((n) => n !== principal)]
}

export function getPrincipalGift(
  numeros: number[] | null | undefined,
  fallbackNumero?: number | null,
  numeroPrincipal?: number | null
): { principal: number | null; gift: number | null; ordered: number[] } {
  const ordered = orderNumerosByPrincipal(numeros, fallbackNumero, numeroPrincipal)
  return {
    principal: ordered[0] ?? null,
    gift: ordered[1] ?? null,
    ordered,
  }
}
