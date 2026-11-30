import { useRef, useState } from 'react'
import type { Nutrition, Product, Unit } from '../types'
import { imageToText } from '../lib/ocr'
import { parseLabel } from '../lib/parse'
import { lookupByBarcode, searchByName, type OffResult } from '../lib/off'
import { uid } from '../lib/util'
import { UNITS, UNIT_OPTIONS } from '../lib/units'
import { CameraIcon, EditIcon, LeafIcon, SearchIcon, SpinnerIcon } from './icons'

type Mode = 'scan' | 'manual' | 'lookup'

interface Props {
  onAdd: (p: Product) => void
}

const EMPTY_NUTRITION: Nutrition = {}

export default function AddProduct({ onAdd }: Props) {
  const [mode, setMode] = useState<Mode>('manual')

  // --- shared draft state (populated by OCR / lookup, editable before adding) ---
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState('₹')
  const [size, setSize] = useState('')
  const [unit, setUnit] = useState<Unit>('ml')
  const [nutrition, setNutrition] = useState<Nutrition>(EMPTY_NUTRITION)
  const [ingredients, setIngredients] = useState('')
  const [showHealth, setShowHealth] = useState(false)
  const [source, setSource] = useState<Product['source']>('manual')

  // --- OCR state ---
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrMsg, setOcrMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  // --- lookup state ---
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<OffResult[]>([])
  const [lookupBusy, setLookupBusy] = useState(false)
  const [lookupErr, setLookupErr] = useState('')

  function setNut(key: keyof Nutrition, raw: string) {
    const v = raw === '' ? undefined : parseFloat(raw)
    setNutrition((n) => ({ ...n, [key]: Number.isFinite(v!) ? v : undefined }))
  }

  function hasNutrition(n: Nutrition) {
    return Object.values(n).some((v) => v !== undefined)
  }

  function resetDraft() {
    setName('')
    setPrice('')
    setSize('')
    setNutrition(EMPTY_NUTRITION)
    setIngredients('')
    setShowHealth(false)
    setResults([])
    setQuery('')
    setSource('manual')
  }

  function applyParsed(parsed: ReturnType<typeof parseLabel>) {
    if (parsed.name) setName(parsed.name)
    if (parsed.price !== undefined) setPrice(String(parsed.price))
    if (parsed.currency) setCurrency(parsed.currency)
    if (parsed.size !== undefined) setSize(String(parsed.size))
    if (parsed.unit) setUnit(parsed.unit)
    setNutrition((n) => ({ ...n, ...parsed.nutrition }))
    if (parsed.ingredientsText) setIngredients(parsed.ingredientsText)
    if (hasNutrition(parsed.nutrition) || parsed.ingredientsText) setShowHealth(true)
  }

  async function handleFile(file: File) {
    setOcrBusy(true)
    setOcrMsg('Loading OCR engine…')
    setMode('manual') // show the editable form as results fill in
    try {
      const text = await imageToText(file, (status, p) => {
        const pct = Math.round(p * 100)
        setOcrMsg(status === 'recognizing text' ? `Reading label… ${pct}%` : `${status}…`)
      })
      applyParsed(parseLabel(text))
      setSource('ocr')
      setOcrMsg('Scanned — review the fields below and adjust anything OCR missed.')
    } catch {
      setOcrMsg('Could not read the image. Try a sharper photo of the label, or enter details manually.')
    } finally {
      setOcrBusy(false)
    }
  }

  async function runLookup() {
    setLookupBusy(true)
    setLookupErr('')
    setResults([])
    try {
      const digits = query.replace(/\D/g, '')
      if (digits.length >= 8 && digits.length === query.trim().length) {
        const r = await lookupByBarcode(digits)
        setResults(r ? [r] : [])
        if (!r) setLookupErr('No match for that barcode. Try a name, or enter details manually.')
      } else {
        const r = await searchByName(query)
        setResults(r)
        if (!r.length) setLookupErr('No matches found. Enter details manually.')
      }
    } catch {
      setLookupErr('Lookup failed (offline?). You can still enter details manually.')
    } finally {
      setLookupBusy(false)
    }
  }

  function pickResult(r: OffResult) {
    setName([r.brand, r.name].filter(Boolean).join(' '))
    if (r.netWeight !== undefined) setSize(String(r.netWeight))
    setUnit('g') // Open Food Facts normalises content to grams/ml; default to g
    setNutrition(r.nutrition)
    if (r.ingredientsText) setIngredients(r.ingredientsText)
    if (hasNutrition(r.nutrition) || r.ingredientsText) setShowHealth(true)
    setSource('openfoodfacts')
    setMode('manual')
  }

  function submit() {
    const product: Product = {
      id: uid(),
      name: name.trim() || 'Unnamed product',
      unit,
      currency,
      size: size ? parseFloat(size) : undefined,
      price: price ? parseFloat(price) : undefined,
      nutrition,
      ingredientsText: ingredients.trim() || undefined,
      source,
    }
    onAdd(product)
    resetDraft()
    setMode('manual')
    setOcrMsg('')
  }

  const canSubmit = (name.trim() || price || size) && !ocrBusy
  const per = UNITS[unit].basis === 'liquid' ? 'per 100 ml' : 'per 100 g'

  const MODE_TABS: [Mode, string, typeof CameraIcon][] = [
    ['manual', 'Enter', EditIcon],
    ['scan', 'Scan', CameraIcon],
    ['lookup', 'Lookup', SearchIcon],
  ]

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      {/* Mode tabs */}
      <div className="mb-4 inline-flex rounded-lg bg-muted p-1 text-sm font-medium">
        {MODE_TABS.map(([m, label, Icon]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            aria-pressed={mode === m}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 transition ${
              mode === m
                ? 'bg-card text-foreground ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* SCAN */}
      {mode === 'scan' && (
        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              e.target.value = ''
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={ocrBusy}
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted py-10 text-muted-foreground transition hover:border-primary/50 hover:bg-primary/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CameraIcon size={30} />
            <span className="font-medium">Take a photo / upload the label</span>
            <span className="text-xs">Price, size &amp; (for food) the nutrition panel, read on your device</span>
          </button>
          {ocrMsg && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
              {ocrBusy && <SpinnerIcon size={15} />}
              {ocrMsg}
            </p>
          )}
          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">…or paste label text</label>
            <textarea
              rows={3}
              placeholder="Paste price, size and (if food) the nutrition + ingredients text here"
              onChange={(e) => applyParsed(parseLabel(e.target.value))}
              className="w-full rounded-lg border border-border bg-card p-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <p className="mt-2 text-xs text-muted-foreground">We'll auto-fill the fields — then switch to Enter to review.</p>
          </div>
        </div>
      )}

      {/* LOOKUP */}
      {mode === 'lookup' && (
        <div>
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runLookup()}
              aria-label="Barcode or product name"
              placeholder="Barcode or product name (e.g. 8901063010123 or 'britannia bread')"
              className="min-h-[44px] flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={runLookup}
              disabled={lookupBusy || !query.trim()}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {lookupBusy ? <SpinnerIcon size={16} /> : <SearchIcon size={16} />}
              Search
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Powered by Open Food Facts — food &amp; drink only. For detergent etc., use Enter or Scan.
          </p>
          {lookupErr && <p className="mt-2 text-sm text-flag-amber">{lookupErr}</p>}
          <div className="mt-3 space-y-2">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => pickResult(r)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border p-2 text-left transition hover:border-primary/50 hover:bg-primary/5"
              >
                {r.imageUrl ? (
                  <img src={r.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded bg-muted text-primary">
                    <LeafIcon size={20} />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {[r.brand, r.name].filter(Boolean).join(' — ')}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {r.netWeight ? `${r.netWeight} g · ` : ''}
                    {r.nutrition.sugars !== undefined ? `${r.nutrition.sugars}g sugar /100g` : 'tap to use'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ENTER (manual — also the review form after scan/lookup) */}
      {mode === 'manual' && (
        <div className="space-y-4">
          {ocrMsg && <p className="rounded-lg bg-muted p-2 text-sm text-muted-foreground">{ocrMsg}</p>}

          <Field label="Product name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Surf Excel detergent, or Britannia bread"
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1.4fr]">
            <Field label="Price">
              <div className="flex">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  aria-label="Currency"
                  className="cursor-pointer rounded-l-lg border border-r-0 border-border bg-muted px-2 text-sm"
                >
                  {['₹', '$', '£', '€'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  inputMode="decimal"
                  placeholder="0"
                  className={`${inputCls} rounded-l-none`}
                />
              </div>
            </Field>
            <Field label="Size / content">
              <div className="flex">
                <input
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  inputMode="decimal"
                  placeholder="420"
                  className={`${inputCls} rounded-r-none`}
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as Unit)}
                  aria-label="Unit"
                  className="cursor-pointer rounded-r-lg border border-l-0 border-border bg-muted px-2 text-sm"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {UNITS[u].label}
                    </option>
                  ))}
                </select>
              </div>
            </Field>
          </div>
          <p className="-mt-2 text-xs text-muted-foreground">
            We work out the best value per {UNITS[unit].baseLabel.replace('/', '')} automatically.
          </p>

          {/* Optional health section — only relevant for food */}
          <div className="rounded-xl border border-border">
            <button
              onClick={() => setShowHealth((s) => !s)}
              aria-expanded={showHealth}
              className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-medium text-foreground"
            >
              <span className="flex items-center gap-2">
                <LeafIcon size={16} className="text-primary" />
                Add nutrition &amp; ingredients
                <span className="font-normal text-muted-foreground">(food only — enables health flags)</span>
              </span>
              <span className="text-muted-foreground">{showHealth ? '–' : '+'}</span>
            </button>

            {showHealth && (
              <div className="space-y-4 border-t border-border p-3">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Nutrition {per}
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <NutField label="Energy (kcal)" value={nutrition.energyKcal} onChange={(v) => setNut('energyKcal', v)} />
                    <NutField label="Sugars (g)" value={nutrition.sugars} onChange={(v) => setNut('sugars', v)} />
                    <NutField label="Sat fat (g)" value={nutrition.satFat} onChange={(v) => setNut('satFat', v)} />
                    <NutField label="Salt (g)" value={nutrition.salt} onChange={(v) => setNut('salt', v)} />
                    <NutField label="Fibre (g)" value={nutrition.fiber} onChange={(v) => setNut('fiber', v)} />
                    <NutField label="Protein (g)" value={nutrition.protein} onChange={(v) => setNut('protein', v)} />
                  </div>
                </div>
                <Field label="Ingredients (enables additive & allergen flags)">
                  <textarea
                    rows={2}
                    value={ingredients}
                    onChange={(e) => setIngredients(e.target.value)}
                    placeholder="Wheat flour, sugar, palm oil, salt, emulsifier (E322)…"
                    className={inputCls}
                  />
                </Field>
              </div>
            )}
          </div>

          <button
            onClick={submit}
            disabled={!canSubmit}
            className="min-h-[44px] w-full cursor-pointer rounded-lg bg-primary py-2.5 font-medium text-on-primary transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add to comparison
          </button>
        </div>
      )}
    </div>
  )
}

const inputCls =
  'w-full min-h-[44px] rounded-lg border border-border bg-card px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

function NutField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number | undefined
  onChange: (v: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted-foreground">{label}</span>
      <input
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        placeholder="—"
        className={inputCls}
      />
    </label>
  )
}
