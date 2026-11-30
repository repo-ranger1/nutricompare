import { useEffect } from 'react'
import type { Analysis, Product } from '../types'
import { getCategory } from '../data/categories'
import { WHO } from '../data/rules'
import { money } from '../lib/util'
import { FlagChip, GradeBadge } from './Chips'
import { AlertIcon, CategoryIcon, XIcon } from './icons'

interface Props {
  product: Product
  analysis: Analysis
  onClose: () => void
}

export default function ProductDetail({ product, analysis, onClose }: Props) {
  const cat = getCategory(product.category)
  const per = cat?.basis === 'liquid' ? 'per 100 ml' : 'per 100 g'

  // Dismiss on Escape (a11y: keyboard users can close the dialog).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${product.name}`}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-card p-5 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{product.name}</h2>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CategoryIcon id={product.category} size={15} className="text-primary" />
              {cat?.label}
              {product.netWeight ? ` · ${product.netWeight} ${cat?.basis === 'liquid' ? 'ml' : 'g'}` : ''}
              {product.price !== undefined ? ` · ${money(product.price, product.currency)}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close details"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Value + grade summary */}
        <div className="mb-5 grid grid-cols-3 gap-3 rounded-xl bg-muted p-3 text-center">
          <Stat label="Value" value={analysis.pricePerKg !== undefined ? money(analysis.pricePerKg, product.currency) + (cat?.basis === 'liquid' ? '/L' : '/kg') : '—'} />
          <div>
            <p className="text-xs text-muted-foreground">Grade</p>
            <div className="mt-1 flex justify-center">
              <GradeBadge grade={analysis.grade} size="lg" />
            </div>
          </div>
          <Stat label="Health" value={analysis.healthScore !== undefined ? `${analysis.healthScore}/100` : '—'} />
        </div>

        {/* Nutrient flags */}
        <Section title={`Nutrition ${per}`}>
          {analysis.nutrientFlags.length === 0 && <Empty>No nutrition entered.</Empty>}
          <ul className="space-y-2">
            {analysis.nutrientFlags.map((f) => (
              <li key={f.key} className="flex items-start gap-2">
                <FlagChip level={f.level}>
                  {f.label}: {f.value}{f.unit}
                </FlagChip>
                <span className="mt-0.5 text-xs text-muted-foreground">{f.note}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Ingredient flags */}
        <Section title="Flagged ingredients & additives">
          {analysis.ingredientFlags.length === 0 ? (
            <Empty>
              {product.ingredientsText
                ? 'No flagged additives detected.'
                : 'Add an ingredient list to check for additives.'}
            </Empty>
          ) : (
            <ul className="space-y-2">
              {analysis.ingredientFlags.map((f) => (
                <li key={f.name} className="flex items-start gap-2">
                  <FlagChip level={f.level}>{f.name}</FlagChip>
                  <span className="mt-0.5 text-xs text-muted-foreground">{f.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {/* Allergens */}
        {analysis.allergens.length > 0 && (
          <Section title="Allergens detected">
            <div className="flex flex-wrap gap-1.5">
              {analysis.allergens.map((a) => (
                <span
                  key={a.name}
                  className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent ring-1 ring-inset ring-accent/20"
                >
                  <AlertIcon size={12} /> {a.name}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Detected from the ingredient text — always verify on the pack if you have an allergy.
            </p>
          </Section>
        )}

        {/* Daily context */}
        {product.nutrition.sugars !== undefined && product.netWeight && (
          <Section title="In context">
            <p className="text-sm text-foreground">
              This whole pack has about{' '}
              <strong>
                {Math.round((product.nutrition.sugars * product.netWeight) / 100)} g sugar
              </strong>{' '}
              — roughly{' '}
              <strong>
                {Math.round(
                  ((product.nutrition.sugars * product.netWeight) / 100 / WHO.sugarGramsPerDay) * 100,
                )}
                %
              </strong>{' '}
              of the WHO ~{WHO.sugarGramsPerDay} g daily free-sugar guideline.
            </p>
          </Section>
        )}

        {product.ingredientsText && (
          <Section title="Ingredients (as entered)">
            <p className="text-xs leading-relaxed text-muted-foreground">{product.ingredientsText}</p>
          </Section>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold text-foreground">{value}</p>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </div>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>
}
