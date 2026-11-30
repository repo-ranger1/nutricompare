import { useMemo, useState } from 'react'
import type { Product } from './types'
import { analyze } from './lib/analyze'
import AddProduct from './components/AddProduct'
import ComparisonTable from './components/ComparisonTable'
import ProductDetail from './components/ProductDetail'
import { LeafIcon } from './components/icons'

export default function App() {
  const [products, setProducts] = useState<Product[]>([])
  const [inspectId, setInspectId] = useState<string | null>(null)

  const rows = useMemo(
    () => products.map((product) => ({ product, analysis: analyze(product) })),
    [products],
  )

  const inspected = inspectId
    ? rows.find((r) => r.product.id === inspectId)
    : undefined

  function addProduct(p: Product) {
    setProducts((prev) => [...prev, p])
  }
  function removeProduct(id: string) {
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary">
            <LeafIcon size={20} />
          </span>
          <div>
            <h1 className="text-lg font-bold leading-tight text-foreground">NutriCompare</h1>
            <p className="text-xs text-muted-foreground">
              Which one's better value? Compare price per unit — plus health flags for food
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {/* Add products + Compare */}
        <section className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div>
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              1 · Add any products to compare
            </h2>
            <AddProduct onAdd={addProduct} />
            <p className="mt-2 px-1 text-xs text-muted-foreground">
              Works for anything sold by size — detergent, oil, shampoo, snacks. Add nutrition only
              for food to see health flags.
            </p>
          </div>

          {/* Compare */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                2 · Compare
                {rows.length > 0 && (
                  <span className="ml-1 text-muted-foreground">({rows.length})</span>
                )}
              </h2>
            </div>
            {rows.length === 0 ? (
              <EmptyState />
            ) : (
              <ComparisonTable
                rows={rows}
                onRemove={removeProduct}
                onInspect={setInspectId}
              />
            )}
          </div>
        </section>

        {/* Flag legend */}
        <section className="rounded-2xl border border-border bg-card p-4 text-sm">
          <h3 className="mb-2 font-semibold text-foreground">How flags work</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <Legend color="bg-flag-green" title="Green — low">
              Within the UK FSA "low" band per 100 g/ml.
            </Legend>
            <Legend color="bg-flag-amber" title="Amber — medium">
              Moderate; fine occasionally, watch the quantity.
            </Legend>
            <Legend color="bg-flag-red" title="Red — high">
              Above the FSA "high" cutoff, a flagged additive, or unusually high
              for its category.
            </Legend>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Thresholds from UK FSA front-of-pack guidance &amp; WHO limits. The A–E
            grade is an estimated Nutri-Score. Educational tool — not medical or
            dietary advice.
          </p>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-4 pb-10 pt-2 text-center text-xs text-muted-foreground">
        Runs entirely in your browser · OCR on-device · no account, no tracking
      </footer>

      {inspected && (
        <ProductDetail
          product={inspected.product}
          analysis={inspected.analysis}
          onClose={() => setInspectId(null)}
        />
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex h-full min-h-[200px] flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-primary">
        <LeafIcon size={28} />
      </span>
      <p className="mt-3 font-medium text-foreground">Nothing to compare yet</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">
        Add two or more similar products — the same detergent in different sizes, or two breads —
        to see which is better value, and which is healthier.
      </p>
    </div>
  )
}

function Legend({
  color,
  title,
  children,
}: {
  color: string
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${color}`} />
      <div>
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{children}</p>
      </div>
    </div>
  )
}
