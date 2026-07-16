import type { Rental } from './types'

export const PROPERTY_LABELS: Record<string, string> = {
  departamento: 'Departamento', casa: 'Casa', monoambiente: 'Monoambiente',
  oficina: 'Oficina', penthouse: 'Penthouse',
}

export function priceBob(r: Rental, usdRate: number): number | null {
  if (r.price == null) return null
  return r.currency === 'USD' ? Math.round(r.price * usdRate) : r.price
}

/** Precio por m² de un alquiler (Bs/m²). */
export function pricePerM2(r: Rental, usdRate: number): number | null {
  const p = priceBob(r, usdRate)
  if (p == null || !r.area_m2 || r.area_m2 < 10) return null
  return Math.round(p / r.area_m2)
}

/** Score de "mejor opción": menor precio/m² es mejor (solo informativo). */
export function dealScore(r: Rental, usdRate: number, medianPerM2: number): number | null {
  const ppm = pricePerM2(r, usdRate)
  if (ppm == null || !medianPerM2) return null
  return Math.round((1 - ppm / medianPerM2) * 100) // % más barato que la mediana
}
