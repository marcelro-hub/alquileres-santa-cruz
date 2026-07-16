export function extractPriceFromDescription(text: string): { amount: number; currency: string } | null {
  if (!text) return null
  const t = text.toLowerCase()
  const patterns: [RegExp, string | null][] = [
    [/bs\.?\s*([\d.,]+)/, 'BOB'],
    [/([\d.,]+)\s*bs\.?(?!\w)/, 'BOB'],
    [/([\d.,]+)\s*bolivianos?/, 'BOB'],
    [/\$\s*us?\s*([\d.,]+)/, 'USD'],
    [/\$\s*([\d.,]+)/, 'USD'],
    [/usd\s*([\d.,]+)/, 'USD'],
    [/([\d.,]+)\s*(?:usd|d[oó]lares?)/, 'USD'],
    [/precio[:\s]+([\d.,]+)/, null],
    [/alquiler[:\s]+([\d.,]+)/, null],
  ]
  for (const [pattern, cur] of patterns) {
    const m = t.match(pattern)
    if (m) {
      let s = m[1].replace(/[.,]\d{2}$/, '').replace(/[.,]/g, '')
      const amount = parseInt(s, 10)
      if (isNaN(amount) || amount < 50 || amount > 1_000_000) continue
      const currency = cur ?? (amount > 800 ? 'BOB' : 'USD')
      return { amount, currency }
    }
  }
  return null
}

export function marketplaceItemId(url: string): string | null {
  const m = (url || '').match(/\/marketplace\/item\/(\d+)/)
  return m ? m[1] : null
}

/** Limpia el ruido de "recomendados" que pega Facebook al final. */
export function cleanDescription(d: string): string {
  if (!d) return ''
  const markers = [
    /see less/i,
    /\s*\|\s*BOB\s?\d/i,
    /\s*\|\s*Bs\.?\s?\d{1,3}[.,]\d{3}/i,
    /\s*\|\s*FREE\s*\|/i,
    /\s*\|[^|]*,\s[CS]\s*\|/,
  ]
  let cut = d.length
  for (const m of markers) {
    const idx = d.search(m)
    if (idx >= 0 && idx < cut) cut = idx
  }
  return d.slice(0, cut).trim()
}
