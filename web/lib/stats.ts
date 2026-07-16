import type { Rental, DashboardStats, ZoneStat } from './types'
import { priceBob, pricePerM2 } from './analytics'

export function computeStats(rentals: Rental[], importedAt: string | null, usdRate = 6.96): DashboardStats {
  const valid = rentals.filter(r => r.price !== null && r.price_status === 'ok')
  const prices = valid.map(r => priceBob(r, usdRate) as number)
  const areas = rentals.filter(r => r.area_m2).map(r => r.area_m2 as number)
  const ppm2All = valid.map(r => pricePerM2(r, usdRate)).filter((n): n is number => n != null)

  const zoneMap = new Map<string, Rental[]>()
  for (const r of rentals) {
    const key = r.zone ?? 'Sin zona'
    if (!zoneMap.has(key)) zoneMap.set(key, [])
    zoneMap.get(key)!.push(r)
  }

  const byZone: ZoneStat[] = Array.from(zoneMap.entries())
    .map(([zone, items]) => {
      const p = items.filter(i => i.price !== null && i.price_status === 'ok').map(i => priceBob(i, usdRate) as number)
      const ppm = items.map(i => pricePerM2(i, usdRate)).filter((n): n is number => n != null)
      return {
        zone,
        count: items.length,
        avgPrice: p.length ? Math.round(p.reduce((a, b) => a + b, 0) / p.length) : 0,
        minPrice: p.length ? Math.min(...p) : 0,
        maxPrice: p.length ? Math.max(...p) : 0,
        avgPricePerM2: ppm.length ? Math.round(ppm.reduce((a, b) => a + b, 0) / ppm.length) : null,
      }
    })
    .filter(z => z.zone !== 'Sin zona')
    .sort((a, b) => b.count - a.count)

  return {
    total: rentals.length,
    withPrice: valid.length,
    avgPrice: prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    avgArea: areas.length ? Math.round(areas.reduce((a, b) => a + b, 0) / areas.length) : null,
    avgPricePerM2: ppm2All.length ? Math.round(ppm2All.reduce((a, b) => a + b, 0) / ppm2All.length) : null,
    furnishedCount: rentals.filter(r => r.furnished === true).length,
    needsReview: rentals.filter(r => r.needs_review).length,
    byZone,
    importedAt,
  }
}
