export interface Rental {
  source_id: string
  listing_url: string
  data_source: string
  title: string
  description: string | null
  price: number | null
  price_original: number | null
  price_status: 'ok' | 'unknown' | 'suspicious'
  currency: string
  location: string
  zone: string | null
  anillo: number | null
  area_m2: number | null
  bedrooms: number | null
  bathrooms: number | null
  furnished: boolean | null
  parking: boolean | null
  property_type: 'departamento' | 'casa' | 'monoambiente' | 'oficina' | 'penthouse' | null
  months_advance: number | null
  months_guarantee: number | null
  has_commission: boolean | null
  image_urls: string[]
  posted_at: string | null
  is_active: boolean
  scraped_at: string
  parse_confidence: number
  needs_review: boolean
}

export interface ZoneStat {
  zone: string
  count: number
  avgPrice: number
  minPrice: number
  maxPrice: number
  avgPricePerM2: number | null
}

export interface DashboardStats {
  total: number
  withPrice: number
  avgPrice: number
  minPrice: number
  maxPrice: number
  avgArea: number | null
  avgPricePerM2: number | null
  furnishedCount: number
  needsReview: number
  byZone: ZoneStat[]
  importedAt: string | null
}
