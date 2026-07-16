'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import type { ZoneStat } from '@/lib/types'

export default function ZoneChart({ data, dataKey, title, unit }: { data: ZoneStat[]; dataKey: 'avgPrice' | 'avgPricePerM2'; title: string; unit: string }) {
  const chartData = data.filter(z => (z[dataKey] ?? 0) > 0).slice(0, 12)
  if (!chartData.length) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-center h-[260px]">
        <p className="text-slate-400 text-sm">Sin datos suficientes</p>
      </div>
    )
  }
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={Math.max(240, chartData.length * 26)}>
        <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 30 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
          <YAxis type="category" dataKey="zone" tick={{ fontSize: 10 }} width={120} />
          <Tooltip formatter={v => [`${unit} ${Number(v).toLocaleString()}`, '']} />
          <Bar dataKey={dataKey} fill="#14b8a6" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
