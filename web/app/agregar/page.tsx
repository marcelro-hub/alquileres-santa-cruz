'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { PROPERTY_LABELS } from '@/lib/analytics'
import type { Rental } from '@/lib/types'

const inp = 'w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500'
const EMPTY = {
  title: '', description: '', price: '', currency: 'BOB', zone: '', anillo: '', area_m2: '',
  bedrooms: '', bathrooms: '', furnished: '', parking: '', property_type: '',
  months_advance: '', months_guarantee: '', has_commission: '', listing_url: '',
}
type Form = typeof EMPTY

function triState(v: string) { return v === '' ? '' : v }

function AddOrEdit() {
  const router = useRouter()
  const editId = useSearchParams().get('id')
  const isEdit = Boolean(editId)
  const [form, setForm] = useState<Form>({ ...EMPTY })
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'e'; x: string } | null>(null)

  useEffect(() => {
    if (!editId) return
    fetch('/api/rentals').then(r => r.json()).then(d => {
      const r: Rental | undefined = (d.rentals ?? []).find((x: Rental) => x.source_id === editId)
      if (r) setForm({
        title: r.title ?? '', description: r.description ?? '', price: r.price != null ? String(r.price) : '',
        currency: r.currency || 'BOB', zone: r.zone ?? '', anillo: r.anillo != null ? String(r.anillo) : '',
        area_m2: r.area_m2 != null ? String(r.area_m2) : '', bedrooms: r.bedrooms != null ? String(r.bedrooms) : '',
        bathrooms: r.bathrooms != null ? String(r.bathrooms) : '',
        furnished: r.furnished == null ? '' : r.furnished ? 'si' : 'no',
        parking: r.parking == null ? '' : r.parking ? 'si' : 'no',
        property_type: r.property_type ?? '',
        months_advance: r.months_advance != null ? String(r.months_advance) : '',
        months_guarantee: r.months_guarantee != null ? String(r.months_guarantee) : '',
        has_commission: r.has_commission == null ? '' : r.has_commission ? 'si' : 'no',
        listing_url: r.listing_url ?? '',
      })
      setLoading(false)
    })
  }, [editId])

  const set = (k: keyof Form, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setMsg(null)
    try {
      const url = isEdit ? '/api/rentals/edit' : '/api/rentals/manual'
      const body = isEdit ? { ...form, source_id: editId } : form
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const d = await res.json()
      if (d.error) { setMsg({ t: 'e', x: d.error }); setSaving(false); return }
      if (isEdit) { setMsg({ t: 'ok', x: 'Cambios guardados.' }); setTimeout(() => router.push('/listings'), 700) }
      else { setMsg({ t: 'ok', x: 'Anuncio agregado.' }); setForm({ ...EMPTY }) }
      router.refresh()
    } catch { setMsg({ t: 'e', x: 'Error de conexión' }) } finally { setSaving(false) }
  }

  if (loading) return <div className="py-12 text-center text-slate-400">Cargando…</div>

  const Field = ({ label, k, type = 'text' }: { label: string; k: keyof Form; type?: string }) => (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input type={type} className={inp} value={form[k]} onChange={e => set(k, e.target.value)} />
    </div>
  )
  const Tri = ({ label, k }: { label: string; k: keyof Form }) => (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <select className={inp} value={triState(form[k])} onChange={e => set(k, e.target.value)}>
        <option value="">—</option><option value="si">Sí</option><option value="no">No</option>
      </select>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-slate-800">{isEdit ? 'Editar anuncio' : 'Agregar anuncio'}</h1>
      <form onSubmit={submit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <Field label="Título" k="title" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Precio (mensual)</label>
            <div className="flex gap-2">
              <input type="number" className={inp} value={form.price} onChange={e => set('price', e.target.value)} />
              <select className="border border-slate-200 rounded-lg px-2 text-sm" value={form.currency} onChange={e => set('currency', e.target.value)}>
                <option value="BOB">Bs</option><option value="USD">USD</option>
              </select>
            </div>
          </div>
          <Field label="Zona / barrio" k="zone" />
          <Field label="Anillo" k="anillo" type="number" />
          <Field label="Metros² (m²)" k="area_m2" type="number" />
          <Field label="Dormitorios" k="bedrooms" type="number" />
          <Field label="Baños" k="bathrooms" type="number" />
          <Tri label="Amoblado" k="furnished" />
          <Tri label="Garaje/parqueo" k="parking" />
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tipo</label>
            <select className={inp} value={form.property_type} onChange={e => set('property_type', e.target.value)}>
              <option value="">—</option>
              {Object.entries(PROPERTY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <Field label="Meses adelantado" k="months_advance" type="number" />
          <Field label="Meses garantía" k="months_guarantee" type="number" />
          <Tri label="Comisión inmobiliaria" k="has_commission" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Descripción</label>
          <textarea className={inp} rows={3} value={form.description} onChange={e => set('description', e.target.value)} />
        </div>
        <Field label="Link del anuncio" k="listing_url" type="url" />

        {msg && <div className={`text-sm rounded-lg px-3 py-2 ${msg.t === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.x}</div>}
        <div className="flex gap-2">
          <button type="submit" disabled={saving} className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-medium px-5 py-2 rounded-lg">
            {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Agregar'}
          </button>
          {isEdit && <button type="button" onClick={() => router.push('/listings')} className="text-slate-500 text-sm px-4 py-2 rounded-lg hover:bg-slate-100">Cancelar</button>}
        </div>
      </form>
    </div>
  )
}

export default function Page() {
  return <Suspense fallback={<div className="py-12 text-center text-slate-400">Cargando…</div>}><AddOrEdit /></Suspense>
}
