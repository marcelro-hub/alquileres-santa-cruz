// Extracción de datos de alquileres de departamentos en Santa Cruz desde texto libre.
import type { Rental } from './types'
import { extractPriceFromDescription } from './normalize'

const norm = (t: string) => t.toLowerCase().trim()

// ── Zonas / barrios conocidos de Santa Cruz ──────────────────────────────────
const ZONES: [RegExp, string][] = [
  [/equipetrol\s*norte/, 'Equipetrol Norte'],
  [/equipetrol/, 'Equipetrol'],
  [/las\s*palmas/, 'Las Palmas'],
  [/urbar[íi]/, 'Urbarí'],
  [/sirari/, 'Sirari'],
  [/polanco/, 'Polanco'],
  [/hamacas/, 'Las Hamacas'],
  [/sara[ií]/, 'Saraí'],
  [/zona\s*norte|^norte\b|\bnorte\b/, 'Zona Norte'],
  [/zona\s*sur|^sur\b|\bsur\b/, 'Zona Sur'],
  [/zona\s*este|\beste\b/, 'Zona Este'],
  [/zona\s*oeste|\boeste\b/, 'Zona Oeste'],
  [/centro|casco\s*viejo/, 'Centro'],
  [/plan\s*(?:tres\s*mil|3000|3\.000)/, 'Plan 3000'],
  [/villa\s*1ro\s*de\s*mayo|villa primero/, 'Villa 1ro de Mayo'],
  [/pampa\s*de\s*la\s*isla/, 'Pampa de la Isla'],
  [/los\s*lotes/, 'Los Lotes'],
  [/av\.?\s*banzer|avenida\s*banzer/, 'Av. Banzer'],
  [/av\.?\s*beni|avenida\s*beni/, 'Av. Beni'],
  [/av\.?\s*roca\s*y?\s*coronado/, 'Av. Roca y Coronado'],
  [/av\.?\s*cristo\s*redentor/, 'Av. Cristo Redentor'],
  [/av\.?\s*alemana/, 'Av. Alemana'],
  [/av\.?\s*paragua/, 'Av. Paraguá'],
  [/av\.?\s*pirai|av\.?\s*piray/, 'Av. Piraí'],
  [/radial\s*\d+/, 'Radial'],
  [/doble\s*v[íi]a\s*la\s*guardia|doble\s*via/, 'Doble Vía La Guardia'],
  [/urubo/, 'Urubó'],
  [/villa\s*1ra|barrio\s*las?\s*\w+/, 'Otro barrio'],
]

export function detectZone(text: string): string | null {
  const t = norm(text)
  for (const [re, zone] of ZONES) if (re.test(t)) return zone
  return null
}

export function detectAnillo(text: string): number | null {
  const t = norm(text)
  // "4to anillo", "entre 2do y 3er anillo", "cuarto anillo"
  const m = t.match(/(\d{1,2})\s*(?:do|er|to|vo|mo|°|º)?\s*anillo/)
  if (m) { const n = parseInt(m[1], 10); if (n >= 1 && n <= 12) return n }
  const words: Record<string, number> = {
    'primer': 1, 'segundo': 2, 'tercer': 3, 'cuarto': 4, 'quinto': 5, 'sexto': 6,
    'septimo': 7, 'séptimo': 7, 'octavo': 8, 'noveno': 9, 'decimo': 10, 'décimo': 10,
  }
  for (const [w, n] of Object.entries(words)) {
    if (new RegExp(`${w}\\s*anillo`).test(t)) return n
  }
  return null
}

export function detectArea(text: string): number | null {
  const t = norm(text)
  const m = t.match(/(\d{2,4})\s*(?:m2|m²|mts2|mt2|metros\s*cuadrados|metros²|mts)/)
  if (m) { const n = parseInt(m[1], 10); if (n >= 10 && n <= 2000) return n }
  return null
}

export function detectBedrooms(text: string): number | null {
  const t = norm(text)
  if (/monoambiente|mono\s*ambiente|tipo\s*loft|loft\b/.test(t)) return 0
  const m = t.match(/(\d)\s*(?:dormitorios?|habitaci[oó]n(?:es)?|hab\b|dorm\b|cuartos?|recamaras?|rec[áa]maras?)/)
  if (m) { const n = parseInt(m[1], 10); if (n >= 0 && n <= 10) return n }
  return null
}

export function detectBathrooms(text: string): number | null {
  const t = norm(text)
  const m = t.match(/(\d)\s*(?:ba[ñn]os?|servicios?\s*higi[eé]nicos?)/)
  if (m) { const n = parseInt(m[1], 10); if (n >= 0 && n <= 10) return n }
  return null
}

const NEGATIONS = ['sin', 'no', 'nada', 'ningun', 'ninguna', 'ningún']
function negatedBefore(t: string, idx: number): boolean {
  const before = t.slice(Math.max(0, idx - 18), idx)
  return NEGATIONS.some(n => new RegExp(`\\b${n}\\b[^.]{0,12}$`).test(before))
}

export function detectFurnished(text: string): boolean | null {
  const t = norm(text)
  // negativos explícitos
  if (/sin\s*amoblar|no\s*amoblad|sin\s*muebles|sin\s*amueblar/.test(t)) return false
  const m = t.match(/amoblad[oa]|amueblad[oa]|equipad[oa]|con\s*muebles/)
  if (m && !negatedBefore(t, m.index ?? 0)) return true
  return null
}

export function detectParking(text: string): boolean | null {
  const t = norm(text)
  if (/sin\s*(?:garaje|garage|parqueo|cochera|estacionamiento)/.test(t)) return false
  if (/garaje|garage|parqueo|cochera|estacionamiento|parqueadero/.test(t)) return true
  return null
}

export function detectPropertyType(text: string): Rental['property_type'] {
  const t = norm(text)
  if (/penthouse|pent\s*house/.test(t)) return 'penthouse'
  if (/monoambiente|mono\s*ambiente/.test(t)) return 'monoambiente'
  if (/oficina|consultorio|local\s*comercial/.test(t)) return 'oficina'
  if (/departamento|departamiento|depto|dpto|apartamento|flat\b/.test(t)) return 'departamento'
  if (/\bcasa\b|chalet|vivienda/.test(t)) return 'casa'
  return null
}

// ── Términos de alquiler ─────────────────────────────────────────────────────
const NUM_WORDS: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, medio: 0 }
function numToken(s: string): number | null {
  if (/^\d+$/.test(s)) return parseInt(s, 10)
  return NUM_WORDS[s] ?? null
}

export function detectMonthsAdvance(text: string): number | null {
  const t = norm(text)
  const m = t.match(/(\d+|un|una|dos|tres)\s*mes(?:es)?\s*(?:por\s*)?(?:adelantad|anticipad)/)
  if (m) return numToken(m[1])
  if (/mes\s*(?:por\s*)?adelantad|adelanto\s*de\s*un\s*mes/.test(t)) return 1
  return null
}

export function detectMonthsGuarantee(text: string): number | null {
  const t = norm(text)
  const m = t.match(/(\d+|un|una|dos|tres)\s*mes(?:es)?\s*(?:de\s*)?(?:garant[ií]a|dep[óo]sito)/)
  if (m) return numToken(m[1])
  if (/mes\s*(?:de\s*)?(?:garant[ií]a|dep[óo]sito)|garant[ií]a\s*de\s*un\s*mes/.test(t)) return 1
  return null
}

export function detectCommission(text: string): boolean | null {
  const t = norm(text)
  if (/sin\s*comisi[oó]n|no\s*(?:hay\s*)?comisi[oó]n|directo\s*(?:con\s*)?(?:el\s*)?due[ñn]o|sin\s*intermediarios/.test(t)) return false
  if (/comisi[oó]n|inmobiliaria|agencia|corretaje/.test(t)) return true
  return null
}

export function classifyPrice(price: number | null, currency = 'BOB', usdRate = 6.96): 'ok' | 'unknown' | 'suspicious' {
  if (price === null || price === 0) return 'unknown'
  const bob = currency === 'BOB' ? price : price * usdRate
  // Alquiler mensual realista de un depto en SCZ: ~800 a 50.000 Bs
  if (bob < 800) return 'suspicious'
  if (bob > 50000) return 'suspicious'
  const s = String(Math.trunc(price))
  if (s.length >= 4 && new Set(s).size === 1) return 'suspicious'
  if (/^9+$/.test(s) && s.length >= 4) return 'suspicious'
  return 'ok'
}

function confidence(r: Partial<Rental>): number {
  const weights: [keyof Rental, number][] = [
    ['price', 0.25], ['zone', 0.15], ['area_m2', 0.2], ['bedrooms', 0.15],
    ['furnished', 0.1], ['property_type', 0.15],
  ]
  let s = 0
  for (const [f, w] of weights) {
    const v = r[f]
    if (v !== null && v !== undefined) {
      if (f === 'price' && r.price_status !== 'ok') continue
      s += w
    }
  }
  return Math.round(s * 100) / 100
}

export function enrich(r: Partial<Rental> & { title?: string; description?: string | null }): Rental {
  const combined = `${r.title ?? ''} ${r.description ?? ''}`
  const l = r as Rental

  l.zone = l.zone || detectZone(combined)
  l.anillo = l.anillo ?? detectAnillo(combined)
  l.area_m2 = l.area_m2 ?? detectArea(combined)
  l.bedrooms = l.bedrooms ?? detectBedrooms(combined)
  l.bathrooms = l.bathrooms ?? detectBathrooms(combined)
  if (l.furnished === null || l.furnished === undefined) l.furnished = detectFurnished(combined)
  if (l.parking === null || l.parking === undefined) l.parking = detectParking(combined)
  l.property_type = l.property_type || detectPropertyType(combined)
  l.months_advance = l.months_advance ?? detectMonthsAdvance(combined)
  l.months_guarantee = l.months_guarantee ?? detectMonthsGuarantee(combined)
  if (l.has_commission === null || l.has_commission === undefined) l.has_commission = detectCommission(combined)

  // Si no vino precio, intentar extraerlo del texto ("Precio 3500 Bs", "$500")
  if (l.price == null) {
    const ext = extractPriceFromDescription(combined)
    if (ext) { l.price = ext.amount; l.currency = ext.currency }
  }

  l.price_status = classifyPrice(l.price ?? null, l.currency || 'BOB')
  if (l.price_status === 'suspicious') { l.price_original = l.price ?? null; l.price = null }
  else if (l.price_status === 'unknown') l.price = null

  l.parse_confidence = confidence(l)
  l.needs_review = l.price_status !== 'ok'
  return l
}
