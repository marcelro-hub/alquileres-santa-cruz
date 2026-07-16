import { NextRequest, NextResponse } from 'next/server'
import * as XLSX from 'xlsx'
import { rowsToRentals, parseDelimited } from '@/lib/import-rows'
import { upsertRentals, supabaseConfigured } from '@/lib/supabase-server'

export const maxDuration = 60

export async function POST(req: NextRequest) {
  if (!supabaseConfigured()) return NextResponse.json({ error: 'Supabase no está configurado.' }, { status: 400 })
  try {
    const form = await req.formData()
    const file = form.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No se recibió archivo' }, { status: 400 })

    const buf = Buffer.from(await file.arrayBuffer())
    const name = (file.name || '').toLowerCase()
    let rows: Record<string, unknown>[]
    if (name.endsWith('.json')) {
      const parsed = JSON.parse(buf.toString('utf-8'))
      rows = Array.isArray(parsed) ? parsed : (parsed.rentals ?? parsed.listings ?? parsed.items ?? parsed.data ?? [])
    } else if (name.endsWith('.csv') || name.endsWith('.txt')) {
      rows = parseDelimited(buf.toString('utf-8'))
    } else {
      const wb = XLSX.read(buf, { type: 'buffer' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      if (!sheet) return NextResponse.json({ error: 'El archivo no tiene hojas' }, { status: 400 })
      rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    }
    if (!rows.length) return NextResponse.json({ error: 'El archivo está vacío' }, { status: 400 })

    const result = rowsToRentals(rows)
    const saved = await upsertRentals(result.rentals)
    return NextResponse.json({
      ok: true,
      filas: result.total,
      importados: saved,
      omitidos: result.skipped,
      conZona: result.rentals.filter(r => r.zone).length,
      conArea: result.rentals.filter(r => r.area_m2).length,
      conPrecio: result.rentals.filter(r => r.price !== null && r.price_status === 'ok').length,
      aRevisar: result.rentals.filter(r => r.needs_review).length,
    })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 })
  }
}
