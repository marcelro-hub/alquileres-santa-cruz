import { NextRequest, NextResponse } from 'next/server'
import { enrich } from '@/lib/enrich'
import { marketplaceItemId } from '@/lib/normalize'
import { upsertRentals, supabaseConfigured } from '@/lib/supabase-server'
import type { Rental } from '@/lib/types'

const num = (v: unknown) => (v !== '' && v != null ? Number(v) : null)
const bool = (v: unknown) => (v === '' || v == null ? null : v === true || v === 'true' || v === 'si')

export async function POST(req: NextRequest) {
  if (!supabaseConfigured()) return NextResponse.json({ error: 'Supabase no está configurado.' }, { status: 400 })
  try {
    const b = await req.json()
    if (!b.title && !b.zone) return NextResponse.json({ error: 'Indicá al menos un título o zona' }, { status: 400 })
    const now = new Date().toISOString()
    const url = b.listing_url?.trim() || ''

    const base: Partial<Rental> & { title: string; description: string } = {
      source_id: marketplaceItemId(url) ?? `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      listing_url: url, data_source: 'manual',
      title: b.title?.trim() || `Departamento ${b.zone ?? ''}`.trim(),
      description: b.description?.trim() || '',
      price: num(b.price), currency: b.currency || 'BOB',
      location: b.location?.trim() || 'Santa Cruz de la Sierra',
      zone: b.zone || null, anillo: num(b.anillo), area_m2: num(b.area_m2),
      bedrooms: num(b.bedrooms), bathrooms: num(b.bathrooms),
      furnished: bool(b.furnished), parking: bool(b.parking),
      property_type: b.property_type || null,
      months_advance: num(b.months_advance), months_guarantee: num(b.months_guarantee),
      has_commission: bool(b.has_commission),
      image_urls: [], posted_at: now, is_active: true, scraped_at: now, parse_confidence: 0,
    }
    const enriched = enrich(base)
    await upsertRentals([enriched])
    return NextResponse.json({ ok: true, zone: enriched.zone, price_status: enriched.price_status })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
