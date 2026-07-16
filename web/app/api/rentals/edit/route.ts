import { NextRequest, NextResponse } from 'next/server'
import { updateRental, supabaseConfigured } from '@/lib/supabase-server'
import type { Rental } from '@/lib/types'

const num = (v: unknown) => (v !== '' && v != null ? Number(v) : null)
const bool = (v: unknown) => (v === '' || v == null ? null : v === true || v === 'true' || v === 'si')

export async function POST(req: NextRequest) {
  if (!supabaseConfigured()) return NextResponse.json({ error: 'Supabase no está configurado.' }, { status: 400 })
  try {
    const b = await req.json()
    if (!b.source_id) return NextResponse.json({ error: 'Falta source_id' }, { status: 400 })
    const fields: Partial<Rental> = {
      title: b.title?.trim() || undefined,
      description: b.description ?? undefined,
      price: num(b.price), currency: b.currency || 'BOB',
      zone: b.zone || null, anillo: num(b.anillo), area_m2: num(b.area_m2),
      bedrooms: num(b.bedrooms), bathrooms: num(b.bathrooms),
      furnished: bool(b.furnished), parking: bool(b.parking),
      property_type: b.property_type || null,
      months_advance: num(b.months_advance), months_guarantee: num(b.months_guarantee),
      has_commission: bool(b.has_commission),
      listing_url: b.listing_url?.trim() || undefined,
    }
    await updateRental(b.source_id, fields)
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
