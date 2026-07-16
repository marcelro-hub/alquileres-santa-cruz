import ZoneChart from '@/components/ZoneChart'
import { computeStats } from '@/lib/stats'
import { loadRentals } from '@/lib/data'
import { getUsdRate } from '@/lib/supabase-server'
import { priceBob, pricePerM2 } from '@/lib/analytics'

function KPI({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

export default async function DashboardPage() {
  const { rentals, imported_at } = await loadRentals()
  const usdRate = await getUsdRate()
  const stats = computeStats(rentals, imported_at, usdRate)

  // Mejores ofertas: menor precio/m² (con datos completos)
  const deals = rentals
    .filter(r => r.price !== null && r.price_status === 'ok' && r.area_m2)
    .map(r => ({ r, ppm: pricePerM2(r, usdRate) as number, p: priceBob(r, usdRate) as number }))
    .filter(d => d.ppm)
    .sort((a, b) => a.ppm - b.ppm)
    .slice(0, 10)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Alquileres de departamentos · Santa Cruz de la Sierra
          {stats.importedAt && <> · Actualizado: {new Date(stats.importedAt).toLocaleDateString('es-BO')}</>}
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPI label="Total anuncios" value={stats.total.toString()} sub={`${stats.withPrice} con precio válido`} color="text-slate-800" />
        <KPI label="Alquiler promedio" value={stats.avgPrice ? `Bs ${stats.avgPrice.toLocaleString()}` : '—'} sub={`Mín: Bs ${stats.minPrice.toLocaleString()} · Máx: Bs ${stats.maxPrice.toLocaleString()}`} color="text-teal-600" />
        <KPI label="Precio por m²" value={stats.avgPricePerM2 ? `Bs ${stats.avgPricePerM2}` : '—'} sub={stats.avgArea ? `Área prom: ${stats.avgArea} m²` : ''} color="text-indigo-600" />
        <KPI label="Amoblados" value={stats.furnishedCount.toString()} sub={`${stats.needsReview} a revisar`} color="text-amber-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ZoneChart data={stats.byZone} dataKey="avgPrice" title="Alquiler promedio por zona (Bs)" unit="Bs" />
        <ZoneChart data={stats.byZone} dataKey="avgPricePerM2" title="Precio por m² por zona (Bs/m²)" unit="Bs" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-1">Mejores ofertas (menor precio por m²)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left py-2 px-3 text-xs font-medium text-slate-500">Título</th>
                <th className="text-left py-2 px-3 text-xs font-medium text-slate-500">Zona</th>
                <th className="text-right py-2 px-3 text-xs font-medium text-slate-500">Precio</th>
                <th className="text-right py-2 px-3 text-xs font-medium text-slate-500">m²</th>
                <th className="text-right py-2 px-3 text-xs font-medium text-slate-500">Bs/m²</th>
                <th className="py-2 px-3"></th>
              </tr>
            </thead>
            <tbody>
              {deals.map(({ r, ppm, p }) => (
                <tr key={r.source_id} className="border-b border-slate-50 hover:bg-slate-50">
                  <td className="py-2 px-3 text-slate-700 max-w-[240px] truncate">{r.title}</td>
                  <td className="py-2 px-3 text-slate-500 text-xs">{r.zone ?? '—'}</td>
                  <td className="py-2 px-3 text-right font-semibold text-teal-600">Bs {p.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right text-slate-500">{r.area_m2}</td>
                  <td className="py-2 px-3 text-right font-medium text-indigo-600">{ppm}</td>
                  <td className="py-2 px-3">
                    {r.listing_url && <a href={r.listing_url} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline text-xs">Ver →</a>}
                  </td>
                </tr>
              ))}
              {!deals.length && <tr><td colSpan={6} className="py-6 text-center text-slate-400">Sin datos todavía. Importá un archivo para empezar.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
