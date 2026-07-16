import { createClient } from '@supabase/supabase-js'
import type { Rental } from './types'
import { classifyPrice } from './enrich'

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_KEY
  if (!url || !key) throw new Error('Faltan credenciales de Supabase')
  return createClient(url, key, { auth: { persistSession: false } })
}

export function supabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY)
}

const COLUMNS = [
  'source_id', 'listing_url', 'data_source', 'title', 'description', 'price', 'price_original',
  'price_status', 'currency', 'location', 'zone', 'anillo', 'area_m2', 'bedrooms', 'bathrooms',
  'furnished', 'parking', 'property_type', 'months_advance', 'months_guarantee', 'has_commission',
  'image_urls', 'posted_at', 'is_active', 'scraped_at', 'parse_confidence', 'needs_review',
] as const

function toRow(r: Rental): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  for (const c of COLUMNS) row[c] = (r as unknown as Record<string, unknown>)[c] ?? null
  return row
}

async function excludedIds(): Promise<Set<string>> {
  try {
    const { data } = await admin().from('excluded_listings').select('source_id')
    return new Set((data ?? []).map((e: { source_id: string }) => String(e.source_id)))
  } catch { return new Set() }
}

export async function upsertRentals(rentals: Rental[]): Promise<number> {
  if (!rentals.length) return 0
  const db = admin()
  const ex = await excludedIds()
  const rows = rentals.filter(r => r.source_id && !ex.has(String(r.source_id))).map(toRow)
  let saved = 0
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500)
    const { error } = await db.from('rentals').upsert(chunk, { onConflict: 'source_id' })
    if (error) throw new Error(`Supabase upsert: ${error.message}`)
    saved += chunk.length
  }
  return saved
}

export async function updateRental(sourceId: string, fields: Partial<Rental>): Promise<void> {
  const db = admin()
  const update: Record<string, unknown> = {}
  for (const c of COLUMNS) if (c in fields) update[c] = (fields as Record<string, unknown>)[c]
  if ('price' in fields) {
    const status = classifyPrice(fields.price ?? null, fields.currency || 'BOB')
    update.price_status = status
    update.needs_review = status !== 'ok'
  }
  const { error } = await db.from('rentals').update(update).eq('source_id', sourceId)
  if (error) throw new Error(`Supabase update: ${error.message}`)
}

export async function deleteRental(sourceId: string): Promise<void> {
  const db = admin()
  const { data } = await db.from('rentals').select('listing_url').eq('source_id', sourceId).single()
  await db.from('excluded_listings').upsert(
    { source_id: sourceId, listing_url: data?.listing_url ?? null, reason: 'manual' },
    { onConflict: 'source_id' }
  )
  const { error } = await db.from('rentals').delete().eq('source_id', sourceId)
  if (error) throw new Error(`Supabase delete: ${error.message}`)
}

export async function getUsdRate(): Promise<number> {
  try {
    const { data } = await admin().from('settings').select('value').eq('key', 'usd_rate').single()
    const n = data?.value ? parseFloat(data.value) : NaN
    return isNaN(n) || n <= 0 ? 6.96 : n
  } catch { return 6.96 }
}

export async function setSetting(key: string, value: string): Promise<void> {
  const { error } = await admin().from('settings').upsert({ key, value }, { onConflict: 'key' })
  if (error) throw new Error(error.message)
}

export async function fetchRentalsFromDb(): Promise<{ rentals: Rental[]; imported_at: string | null }> {
  const { data, error } = await admin().from('rentals').select('*').order('scraped_at', { ascending: false })
  if (error) throw new Error(`Supabase fetch: ${error.message}`)
  const rentals = (data ?? []) as unknown as Rental[]
  return { rentals, imported_at: rentals.length ? (rentals[0].scraped_at ?? null) : null }
}
