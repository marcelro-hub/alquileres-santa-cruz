import { NextResponse } from 'next/server'
import { loadRentals } from '@/lib/data'

export async function GET() {
  const data = await loadRentals()
  return NextResponse.json(data)
}
