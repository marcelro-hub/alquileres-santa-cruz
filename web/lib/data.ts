import type { Rental } from './types'

export async function loadRentals(): Promise<{ rentals: Rental[]; imported_at: string | null }> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
    try {
      const { fetchRentalsFromDb } = await import('./supabase-server')
      return await fetchRentalsFromDb()
    } catch (e) {
      console.error('Supabase falló:', e)
    }
  }
  return { rentals: [], imported_at: null }
}
