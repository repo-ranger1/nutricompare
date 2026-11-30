import type { Analysis, Product } from '../types'
import { getCategory } from '../data/categories'
import { money } from '../lib/util'
import { FlagChip, GradeBadge } from './Chips'

interface Row {
  product: Product
  analysis: Analysis
}

interface Props {
  rows: Row[]
  onRemove: (id: string) => void
  onInspect: (id: string) => void
}

export default function ComparisonTable({ rows, onRemove, onInspect }: Props) {
  if (!rows.length) return null
  const basis = getCategory(rows[0].product.category)?.basis ?? 'solid'
  const unitBig = basis === 'liquid' ? 'L' : 'kg'
  const per = basis === 'liquid' ? '/100ml' : '/100g'

  // Best value = lowest price per 100 (only among those with a price).
  const priced = rows.filter((r) => r.analysis.pricePer100 !== undefined)
  const bestValueId = priced.length
    ? priced.reduce((a, b) => (a.analysis.pricePer100! <= b.analysis.pricePer100! ? a : b)).product.id
    : null
  // Healthiest = highest health score.
  const scored = rows.filter((r) => r.analysis.healthScore !== undefined)
  const healthiestId = scored.length
    ? scored.reduce((a, b) => (a.analysis.healthScore! >= b.analysis.healthScore! ? a : b)).product.id
    : null

  return (
    <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-slate-200 bg-white shadow-card">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <th className="px-4 py-3 font-semibold">Product</th>
            <th className="px-4 py-3 font-semibold">Grade</th>
            <th className="px-4 py-3 font-semibold">Price</th>
            <th className="px-4 py-3 font-semibold">
              Value <span className="normal-case text-slate-400">({unitBig})</span>
            </th>
            <th className="px-4 py-3 font-semibold">Sugars{per}</th>
            <th className="px-4 py-3 font-semibold">Sat fat{per}</th>
            <th className="px-4 py-3 font-semibold">Salt{per}</th>
            <th className="px-4 py-3 font-semibold">Flags</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.map(({ product, analysis }) => {
            const isValue = product.id === bestValueId
            const isHealth = product.id === healthiestId
            const nf = (key: string) => analysis.nutrientFlags.find((f) => f.key === key)
            const redCount = [...analysis.nutrientFlags, ...analysis.ingredientFlags].filter(
              (f) => f.level === 'red',
            ).length
            const amberCount = [...analysis.nutrientFlags, ...analysis.ingredientFlags].filter(
              (f) => f.level === 'amber',
            ).length
            return (
              <tr
                key={product.id}
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
              >
                <td className="px-4 py-3">
                  <button
                    onClick={() => onInspect(product.id)}
                    className="text-left font-medium text-slate-800 hover:text-green-700"
                  >
                    {product.name}
                  </button>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {isValue && (
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-semibold text-green-700">
                        BEST VALUE
                      </span>
                    )}
                    {isHealth && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        HEALTHIEST
                      </span>
                    )}
                    {product.netWeight && (
                      <span className="text-[11px] text-slate-400">
                        {product.netWeight} {basis === 'liquid' ? 'ml' : 'g'} pack
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <GradeBadge grade={analysis.grade} />
                </td>
                <td className="px-4 py-3 text-slate-700">{money(product.price, product.currency)}</td>
                <td className={`px-4 py-3 font-medium ${isValue ? 'text-green-700' : 'text-slate-700'}`}>
                  {analysis.pricePerKg !== undefined
                    ? `${money(analysis.pricePerKg, product.currency)}/${unitBig}`
                    : '—'}
                </td>
                <NutCell flag={nf('sugars')} />
                <NutCell flag={nf('satFat')} />
                <NutCell flag={nf('salt')} />
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    {redCount > 0 && (
                      <FlagChip level="red">{redCount} red</FlagChip>
                    )}
                    {amberCount > 0 && (
                      <FlagChip level="amber">{amberCount}</FlagChip>
                    )}
                    {redCount === 0 && amberCount === 0 && (
                      <FlagChip level="green">clean</FlagChip>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onRemove(product.id)}
                    className="text-slate-300 transition hover:text-red-500"
                    title="Remove"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function NutCell({ flag }: { flag?: { value: number; unit: string; level: 'green' | 'amber' | 'red'; note: string } }) {
  if (!flag) return <td className="px-4 py-3 text-slate-300">—</td>
  const color =
    flag.level === 'red' ? 'text-red-600' : flag.level === 'amber' ? 'text-amber-600' : 'text-green-700'
  return (
    <td className="px-4 py-3" title={flag.note}>
      <span className={`font-medium ${color}`}>
        {flag.value}
        {flag.unit}
      </span>
    </td>
  )
}
