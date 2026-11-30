import type { Analysis, Product, UnitFamily } from '../types'
import { money } from '../lib/util'
import { FAMILY_LABEL } from '../lib/units'
import { FlagChip, GradeBadge } from './Chips'
import { AlertIcon, HeartIcon, TrashIcon, TrophyIcon } from './icons'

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

  // Only show the nutrition columns + grade when at least one product is a food
  // with nutrition entered — otherwise it's a pure value (e.g. detergent) compare.
  const showHealth = rows.some((r) => r.analysis.hasNutrition)

  // Best value is only meaningful within one unit family (can't rank ₹/L vs ₹/piece).
  const families = new Set(rows.map((r) => r.analysis.family))
  const mixedUnits = families.size > 1
  const bestValueByFamily = new Map<UnitFamily, string>()
  for (const fam of families) {
    const priced = rows.filter((r) => r.analysis.family === fam && r.analysis.pricePerBase !== undefined)
    if (priced.length > 1) {
      const best = priced.reduce((a, b) => (a.analysis.pricePerBase! <= b.analysis.pricePerBase! ? a : b))
      bestValueByFamily.set(fam, best.product.id)
    }
  }

  const scored = rows.filter((r) => r.analysis.healthScore !== undefined)
  const healthiestId =
    scored.length > 1
      ? scored.reduce((a, b) => (a.analysis.healthScore! >= b.analysis.healthScore! ? a : b)).product.id
      : null

  return (
    <div className="space-y-2">
      {mixedUnits && (
        <p className="flex items-start gap-1.5 rounded-lg bg-flag-amber-bg px-3 py-2 text-xs text-flag-amber">
          <AlertIcon size={14} />
          <span>
            These products use different units ({[...families].map((f) => FAMILY_LABEL[f]).join(', ')}), so
            "best value" is picked within each unit type, not across them.
          </span>
        </p>
      )}
      <div className="overflow-x-auto scrollbar-thin rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-semibold">Product</th>
              {showHealth && <th scope="col" className="px-4 py-3 font-semibold">Grade</th>}
              <th scope="col" className="px-4 py-3 font-semibold">Price</th>
              <th scope="col" className="px-4 py-3 font-semibold">Value</th>
              {showHealth && <th scope="col" className="px-4 py-3 font-semibold">Sugars</th>}
              {showHealth && <th scope="col" className="px-4 py-3 font-semibold">Sat fat</th>}
              {showHealth && <th scope="col" className="px-4 py-3 font-semibold">Salt</th>}
              {showHealth && <th scope="col" className="px-4 py-3 font-semibold">Flags</th>}
              <th scope="col" className="px-4 py-3"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product, analysis }) => {
              const isValue = bestValueByFamily.get(analysis.family) === product.id
              const isHealth = product.id === healthiestId
              const nf = (key: string) => analysis.nutrientFlags.find((f) => f.key === key)
              const redCount = [...analysis.nutrientFlags, ...analysis.ingredientFlags].filter((f) => f.level === 'red').length
              const amberCount = [...analysis.nutrientFlags, ...analysis.ingredientFlags].filter((f) => f.level === 'amber').length
              return (
                <tr key={product.id} className="border-b border-border last:border-0 hover:bg-muted/50">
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
                      {product.size !== undefined && (
                        <span className="text-[11px] text-muted-foreground">
                          {product.size} {product.unit} pack
                        </span>
                      )}
                    </div>
                  </td>
                  {showHealth && (
                    <td className="px-4 py-3">
                      {analysis.hasNutrition ? <GradeBadge grade={analysis.grade} /> : <span className="text-muted-foreground">—</span>}
                    </td>
                  )}
                  <td className="px-4 py-3 text-foreground num">{money(product.price, product.currency)}</td>
                  <td className={`px-4 py-3 font-medium num ${isValue ? 'text-primary' : 'text-foreground'}`}>
                    {analysis.pricePerBase !== undefined
                      ? `${money(analysis.pricePerBase, product.currency)}${analysis.baseRateLabel}`
                      : '—'}
                  </td>
                  {showHealth && <NutCell flag={nf('sugars')} />}
                  {showHealth && <NutCell flag={nf('satFat')} />}
                  {showHealth && <NutCell flag={nf('salt')} />}
                  {showHealth && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {!analysis.hasNutrition ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : redCount === 0 && amberCount === 0 ? (
                          <FlagChip level="green">clean</FlagChip>
                        ) : (
                          <>
                            {redCount > 0 && <FlagChip level="red">{redCount} red</FlagChip>}
                            {amberCount > 0 && <FlagChip level="amber">{amberCount}</FlagChip>}
                          </>
                        )}
                      </div>
                    </td>
                  )}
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
    </div>
  )
}

function NutCell({ flag }: { flag?: { value: number; unit: string; level: 'green' | 'amber' | 'red'; note: string } }) {
  if (!flag) return <td className="px-4 py-3 text-muted-foreground">—</td>
  const color = flag.level === 'red' ? 'text-flag-red' : flag.level === 'amber' ? 'text-flag-amber' : 'text-flag-green'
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
