import type { Analysis, Product } from '../types'
import { getCategory } from '../data/categories'
import { money } from '../lib/util'
import { FlagChip, GradeBadge } from './Chips'
import { HeartIcon, TrashIcon, TrophyIcon } from './icons'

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
    <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-border bg-card">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-border bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th scope="col" className="px-4 py-3 font-semibold">Product</th>
            <th scope="col" className="px-4 py-3 font-semibold">Grade</th>
            <th scope="col" className="px-4 py-3 font-semibold">Price</th>
            <th scope="col" className="px-4 py-3 font-semibold">
              Value <span className="normal-case text-muted-foreground">({unitBig})</span>
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">Sugars{per}</th>
            <th scope="col" className="px-4 py-3 font-semibold">Sat fat{per}</th>
            <th scope="col" className="px-4 py-3 font-semibold">Salt{per}</th>
            <th scope="col" className="px-4 py-3 font-semibold">Flags</th>
            <th scope="col" className="px-4 py-3"><span className="sr-only">Remove</span></th>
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
                className="border-b border-border last:border-0 hover:bg-muted/50"
              >
                <td className="px-4 py-3">
                  <button
                    onClick={() => onInspect(product.id)}
                    className="cursor-pointer text-left font-medium text-foreground transition hover:text-primary"
                  >
                    {product.name}
                  </button>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {isValue && (
                      <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                        <TrophyIcon size={11} /> BEST VALUE
                      </span>
                    )}
                    {isHealth && (
                      <span className="inline-flex items-center gap-1 rounded bg-flag-green-bg px-1.5 py-0.5 text-[10px] font-semibold text-flag-green">
                        <HeartIcon size={11} /> HEALTHIEST
                      </span>
                    )}
                    {product.netWeight && (
                      <span className="text-[11px] text-muted-foreground">
                        {product.netWeight} {basis === 'liquid' ? 'ml' : 'g'} pack
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <GradeBadge grade={analysis.grade} />
                </td>
                <td className="px-4 py-3 text-foreground">{money(product.price, product.currency)}</td>
                <td className={`px-4 py-3 font-medium ${isValue ? 'text-primary' : 'text-foreground'}`}>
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
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-flag-red-bg hover:text-flag-red"
                    aria-label={`Remove ${product.name}`}
                    title="Remove"
                  >
                    <TrashIcon size={16} />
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
  if (!flag) return <td className="px-4 py-3 text-muted-foreground">—</td>
  const color =
    flag.level === 'red' ? 'text-flag-red' : flag.level === 'amber' ? 'text-flag-amber' : 'text-flag-green'
  // A small coloured dot + value, so the level reads without relying on hue alone.
  const dot = flag.level === 'red' ? 'bg-flag-red' : flag.level === 'amber' ? 'bg-flag-amber' : 'bg-flag-green'
  return (
    <td className="px-4 py-3" title={flag.note}>
      <span className={`inline-flex items-center gap-1.5 font-medium ${color}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        {flag.value}
        {flag.unit}
      </span>
    </td>
  )
}
