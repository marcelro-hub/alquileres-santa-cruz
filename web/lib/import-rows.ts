import { enrich } from './enrich'
import { extractPriceFromDescription, marketplaceItemId, cleanDescription } from './normalize'
import type { Rental } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */

function getField(row: Record<string, any>, names: string[]): string {
  const keys = Object.keys(row)
  for (const name of names) {
    const k = keys.find(key => key.toLowerCase().trim() === name)
    if (k != null) {
      const v = row[k]
      if (v != null && String(v).trim() !== '') return String(v).trim()
    }
  }
  return ''
}

function parsePrice(raw: string): { price: number | null; currency: string } {
  if (!raw) return { price: null, currency: 'BOB' }
  const lower = raw.toLowerCase()
  const currency = /\$|usd|d[oó]lar/.test(lower) ? 'USD' : 'BOB'
  let s = raw.replace(/[^\d.,]/g, '').replace(/[.,]\d{2}$/, '').replace(/[.,]/g, '')
  if (!s) return { price: null, currency }
  const n = parseInt(s, 10)
  return { price: isNaN(n) || n === 0 ? null : n, currency }
}

function hashRow(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

const TITLE_COLS = ['titulo', 'title', 'nombre', 'producto', 'item']
const DESC_COLS = ['descripcion', 'description', 'desc', 'detalle', 'detalles', 'body', 'texto']
const PRICE_COLS = ['precio', 'price', 'valor', 'monto', 'alquiler', 'importe', 'formatted price']
const URL_COLS = ['url', 'link', 'enlace', 'listing_url', 'listing url']
const LOC_COLS = ['location city', 'ciudad', 'city', 'location', 'ubicacion', 'ubicación', 'zona', 'direccion']

const RENT_RE = /alquil|renta|mensual|anticr[ée]tic|en\s*renta/i

export function parseDelimited(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim() !== '')
  if (!lines.length) return []
  const header = lines[0]
  const counts: [string, number][] = [
    [',', (header.match(/,/g) || []).length],
    [';', (header.match(/;/g) || []).length],
    ['\t', (header.match(/\t/g) || []).length],
  ]
  const delim = counts.sort((a, b) => b[1] - a[1])[0][0]
  const parseLine = (line: string): string[] => {
    const out: string[] = []; let cur = '', q = false
    for (let i = 0; i < line.length; i++) {
      const c = line[i]
      if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
      else { if (c === '"') q = true; else if (c === delim) { out.push(cur); cur = '' } else cur += c }
    }
    out.push(cur); return out
  }
  const headers = parseLine(header).map(h => h.trim())
  return lines.slice(1).map(line => {
    const cells = parseLine(line); const obj: Record<string, string> = {}
    headers.forEach((h, i) => { obj[h] = (cells[i] ?? '').trim() })
    return obj
  })
}

export interface ImportResult { total: number; imported: number; skipped: number; rentals: Rental[] }

export function rowsToRentals(rows: Record<string, any>[]): ImportResult {
  const rentals: Rental[] = []
  let skipped = 0
  const now = new Date().toISOString()

  for (const row of rows) {
    const title = getField(row, TITLE_COLS)
    const description = cleanDescription(getField(row, DESC_COLS))
    const priceRaw = getField(row, PRICE_COLS)
    const url = getField(row, URL_COLS)
    const loc = getField(row, LOC_COLS)

    if (!title && !description) { skipped++; continue }
    const combined = `${title} ${description}`
    // mantener solo alquileres (dejar pasar si menciona departamento/alquiler)
    if (!RENT_RE.test(combined) && !/departamento|depto|monoambiente|casa/i.test(combined)) { skipped++; continue }

    let { price, currency } = parsePrice(priceRaw)
    if (price === null && description) {
      const ext = extractPriceFromDescription(description)
      if (ext) { price = ext.amount; currency = ext.currency }
    }

    const itemId = marketplaceItemId(url)
    const source_id = itemId ?? `imp_${hashRow(`${title}|${priceRaw}|${description}`)}`

    const base: Partial<Rental> & { title: string; description: string } = {
      source_id, listing_url: url || '', data_source: 'import', title, description,
      price, currency, location: loc || 'Santa Cruz de la Sierra',
      zone: null, anillo: null, area_m2: null, bedrooms: null, bathrooms: null,
      furnished: null, parking: null, property_type: null,
      months_advance: null, months_guarantee: null, has_commission: null,
      image_urls: [], posted_at: now, is_active: true, scraped_at: now, parse_confidence: 0,
    }
    rentals.push(enrich(base))
  }
  return { total: rows.length, imported: rentals.length, skipped, rentals }
}
