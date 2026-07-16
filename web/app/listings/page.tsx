'use client'
import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import type { Rental } from '@/lib/types'
import { PROPERTY_LABELS } from '@/lib/analytics'

const inp = 'border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500'

export default function ListingsPage() {
  const [rentals, setRentals] = useState<Rental[]>([])
  const [zone, setZone] = useState('')
  const [ptype, setPtype] = useState('')
  const [beds, setBeds] = useState('')
  const [furnished, setFurnished] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minArea, setMinArea] = useState('')
  const [search, setSearch] = useState('')

  function load() { fetch('/api/rentals').then(r => r.json()).then(d => setRentals(d.rentals ?? [])) }
  useEffect(() => { load() }, [])

  async function remove(id: string, title: string) {
    if (!confirm(`¿Eliminar "${title}"?\n\nSe excluirá de los cálculos y no volverá a importarse.`)) return
    const res = await fetch('/api/rentals/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ source_id: id }) })
    const d = await res.json()
    if (d.error) { alert(d.error); return }
    setRentals(rs => rs.filter(r => r.source_id !== id))
  }

  const zones = useMemo(() => Array.from(new Set(rentals.map(r => r.zone).filter(Boolean))).sort() as string[], [rentals])

  const filtered = rentals.filter(r => {
    if (zone && r.zone !== zone) return false
    if (ptype && r.property_type !== ptype) return false
    if (beds && String(r.bedrooms) !== beds) return false
    if (furnished === 'si' && r.furnished !== true) return false
    if (furnished === 'no' && r.furnished !== false) return false
    if (maxPrice && (r.price === null || r.price > Number(maxPrice))) return false
    if (minArea && (!r.area_m2 || r.area_m2 < Number(minArea))) return false
    if (search && !r.title.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Anuncios</h1>

      <div className="flex flex-wrap gap-2">
        <input className={`${inp} w-48`} placeholder="Buscar en título..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className={inp} value={zone} onChange={e => setZone(e.target.value)}>
          <option value="">Todas las zonas</option>
          {zones.map(z => <option key={z} value={z}>{z}</option>)}
        </select>
        <select className={inp} value={ptype} onChange={e => setPtype(e.target.value)}>
          <option value="">Tipo</option>
          {Object.entries(PROPERTY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className={inp} value={beds} onChange={e => setBeds(e.target.value)}>
          <option value="">Dormitorios</option>
          {['0', '1', '2', '3', '4'].map(b => <option key={b} value={b}>{b === '0' ? 'Monoambiente' : `${b} dorm.`}</option>)}
        </select>
        <select className={inp} value={furnished} onChange={e => setFurnished(e.target.value)}>
          <option value="">Amoblado</option>
          <option value="si">Amoblado</option>
          <option value="no">Sin amoblar</option>
        </select>
        <input className={`${inp} w-28`} type="number" placeholder="Máx Bs" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
        <input className={`${inp} w-24`} type="number" placeholder="Mín m²" value={minArea} onChange={e => setMinArea(e.target.value)} />
        <span className="text-sm text-slate-400 self-center">{filtered.length} anuncios</span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {['Título', 'Zona', 'Precio', 'm²', 'Dorm.', 'Baños', 'Amobl.', 'Términos', '', ''].map((h, i) =>
                  <th key={i} className="text-left py-3 px-3 text-xs font-medium text-slate-500 whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.source_id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="py-2.5 px-3 max-w-[220px]">
                    <div className="truncate text-slate-700">{r.title}</div>
                    {r.property_type && <span className="text-[10px] text-slate-400">{PROPERTY_LABELS[r.property_type]}</span>}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 text-xs whitespace-nowrap">{r.zone ?? '—'}{r.anillo ? ` · ${r.anillo}° anillo` : ''}</td>
                  <td className="py-2.5 px-3 font-semibold whitespace-nowrap">
                    {r.price !== null && r.price_status === 'ok'
                      ? <span className="text-teal-600">{r.currency === 'USD' ? '$' : 'Bs'} {r.price.toLocaleString()}</span>
                      : <span className="text-amber-500 text-xs">{r.price_status === 'suspicious' ? 'Revisar' : 'Sin precio'}</span>}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{r.area_m2 ?? '—'}</td>
                  <td className="py-2.5 px-3 text-slate-500">{r.bedrooms ?? '—'}</td>
                  <td className="py-2.5 px-3 text-slate-500">{r.bathrooms ?? '—'}</td>
                  <td className="py-2.5 px-3 text-xs">{r.furnished === true ? '✅' : r.furnished === false ? '❌' : '—'}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                    {r.months_advance ? `${r.months_advance} adel.` : ''}{r.months_guarantee ? ` · ${r.months_guarantee} gar.` : ''}
                    {r.has_commission === true ? ' · comisión' : ''}
                    {!r.months_advance && !r.months_guarantee && r.has_commission == null ? '—' : ''}
                  </td>
                  <td className="py-2.5 px-3">
                    {r.listing_url && <a href={r.listing_url} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline text-xs">Ver</a>}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex gap-1">
                      <Link href={`/agregar?id=${encodeURIComponent(r.source_id)}`} className="p-1.5 rounded text-slate-500 hover:bg-teal-50 hover:text-teal-600"><Pencil className="w-3.5 h-3.5" /></Link>
                      <button onClick={() => remove(r.source_id, r.title)} className="p-1.5 rounded text-slate-500 hover:bg-red-50 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
