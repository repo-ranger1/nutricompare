import { useRef, useState } from 'react'
import type { CategoryId, Nutrition, Product } from '../types'
import { getCategory } from '../data/categories'
import { imageToText } from '../lib/ocr'
import { parseLabel } from '../lib/parse'
import { lookupByBarcode, searchByName, type OffResult } from '../lib/off'
import { uid } from '../lib/util'

type Mode = 'scan' | 'manual' | 'lookup'

interface Props {
  category: CategoryId
  onAdd: (p: Product) => void
}

const EMPTY_NUTRITION: Nutrition = {}

export default function AddProduct({ category, onAdd }: Props) {
  const [mode, setMode] = useState<Mode>('scan')
  const cat = getCategory(category)!
  const per = cat.basis === 'liquid' ? 'per 100 ml' : 'per 100 g'
  const unit = cat.basis === 'liquid' ? 'ml' : 'g'

  // --- shared draft state (populated by OCR / lookup, editable before adding) ---
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [currency, setCurrency] = useState('₹')
  const [netWeight, setNetWeight] = useState('')
  const [nutrition, setNutrition] = useState<Nutrition>(EMPTY_NUTRITION)
  const [ingredients, setIngredients] = useState('')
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

  function resetDraft() {
    setName('')
    setPrice('')
    setNetWeight('')
    setNutrition(EMPTY_NUTRITION)
    setIngredients('')
    setResults([])
    setQuery('')
    setSource('manual')
  }

  async function handleFile(file: File) {
    setOcrBusy(true)
    setOcrMsg('Loading OCR engine…')
    setMode('manual') // show the editable form as results fill in
    try {
      const text = await imageToText(file, (status, p) => {
        const pct = Math.round(p * 100)
        setOcrMsg(
          status === 'recognizing text'
            ? `Reading label… ${pct}%`
            : `${status}…`,
        )
      })
      const parsed = parseLabel(text)
      if (parsed.name) setName(parsed.name)
      if (parsed.price !== undefined) setPrice(String(parsed.price))
      if (parsed.currency) setCurrency(parsed.currency)
      if (parsed.netWeight !== undefined) setNetWeight(String(parsed.netWeight))
      setNutrition(parsed.nutrition)
      if (parsed.ingredientsText) setIngredients(parsed.ingredientsText)
      setSource('ocr')
      setOcrMsg('Scanned — review the fields below and adjust anything OCR missed.')
    } catch {
      setOcrMsg('Could not read the image. Try a sharper photo of the label, or enter details manually.')
    } finally {
      setOcrBusy(false)
    }
  }

  function applyPaste(text: string) {
    const parsed = parseLabel(text)
    if (parsed.name) setName(parsed.name)
    if (parsed.price !== undefined) setPrice(String(parsed.price))
    if (parsed.currency) setCurrency(parsed.currency)
    if (parsed.netWeight !== undefined) setNetWeight(String(parsed.netWeight))
    setNutrition((n) => ({ ...n, ...parsed.nutrition }))
    if (parsed.ingredientsText) setIngredients(parsed.ingredientsText)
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
    if (r.netWeight !== undefined) setNetWeight(String(r.netWeight))
    setNutrition(r.nutrition)
    if (r.ingredientsText) setIngredients(r.ingredientsText)
    setSource('openfoodfacts')
    setMode('manual')
  }

  function submit() {
    const product: Product = {
      id: uid(),
      name: name.trim() || 'Unnamed product',
      category,
      currency,
      netWeight: netWeight ? parseFloat(netWeight) : undefined,
      price: price ? parseFloat(price) : undefined,
      nutrition,
      ingredientsText: ingredients.trim() || undefined,
      source,
    }
    onAdd(product)
    resetDraft()
    setMode('scan')
    setOcrMsg('')
  }

  const canSubmit = (name.trim() || price || netWeight) && !ocrBusy

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
      {/* Mode tabs */}
      <div className="mb-4 inline-flex rounded-lg bg-slate-100 p-1 text-sm font-medium">
        {([
          ['scan', '📷 Scan'],
          ['manual', '✏️ Manual'],
          ['lookup', '🔍 Lookup'],
        ] as [Mode, string][]).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-md px-3 py-1.5 transition ${
              mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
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
            className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 py-10 text-slate-500 transition hover:border-green-400 hover:bg-green-50 hover:text-green-700 disabled:opacity-60"
          >
            <span className="text-3xl">📷</span>
            <span className="font-medium">Take a photo / upload the label</span>
            <span className="text-xs">Nutrition panel + ingredients, read on your device</span>
          </button>
          {ocrMsg && (
            <p className="mt-3 text-center text-sm text-slate-600">
              {ocrBusy && <span className="mr-1 inline-block animate-spin">⏳</span>}
              {ocrMsg}
            </p>
          )}
          <div className="mt-4">
            <label className="mb-1 block text-xs font-medium text-slate-500">
              …or paste label text
            </label>
            <textarea
              rows={3}
              placeholder="Paste the nutrition + ingredients text here"
              onChange={(e) => applyPaste(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2 text-sm focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400"
            />
            <p className="mt-2 text-xs text-slate-400">
              We'll auto-fill the fields — then switch to Manual to review.
            </p>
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
              placeholder="Barcode or product name (e.g. 8901063010123 or 'britannia bread')"
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400"
            />
            <button
              onClick={runLookup}
              disabled={lookupBusy || !query.trim()}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              {lookupBusy ? '…' : 'Search'}
            </button>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Powered by Open Food Facts (open database). Coverage varies by region.
          </p>
          {lookupErr && <p className="mt-2 text-sm text-amber-600">{lookupErr}</p>}
          <div className="mt-3 space-y-2">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => pickResult(r)}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 p-2 text-left hover:border-green-400 hover:bg-green-50"
              >
                {r.imageUrl ? (
                  <img src={r.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded bg-slate-100 text-lg">
                    {cat.emoji}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-800">
                    {[r.brand, r.name].filter(Boolean).join(' — ')}
                  </span>
                  <span className="block truncate text-xs text-slate-400">
                    {r.netWeight ? `${r.netWeight} ${unit} · ` : ''}
                    {r.nutrition.sugars !== undefined ? `${r.nutrition.sugars}g sugar ${per}` : 'tap to use'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* MANUAL (also the review form after scan/lookup) */}
      {mode === 'manual' && (
        <div className="space-y-4">
          {ocrMsg && <p className="rounded-lg bg-slate-50 p-2 text-sm text-slate-600">{ocrMsg}</p>}

          <Field label="Product name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. ${cat.label} — Brand`}
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Price">
              <div className="flex">
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="rounded-l-lg border border-r-0 border-slate-200 bg-slate-50 px-2 text-sm"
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
            <Field label={`Net ${cat.basis === 'liquid' ? 'volume' : 'weight'} (${unit})`}>
              <input
                value={netWeight}
                onChange={(e) => setNetWeight(e.target.value)}
                inputMode="decimal"
                placeholder={cat.basis === 'liquid' ? '500' : '400'}
                className={inputCls}
              />
            </Field>
            <Field label="Source">
              <div className="flex h-[38px] items-center text-xs text-slate-400">
                {source === 'ocr' ? '📷 scanned' : source === 'openfoodfacts' ? '🔍 database' : '✏️ manual'}
              </div>
            </Field>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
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

          <Field label="Ingredients (optional — enables additive & allergen flags)">
            <textarea
              rows={2}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="Wheat flour, sugar, palm oil, salt, emulsifier (E322)…"
              className={inputCls}
            />
          </Field>

          <button
            onClick={submit}
            disabled={!canSubmit}
            className="w-full rounded-lg bg-green-600 py-2.5 font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add to comparison
          </button>
        </div>
      )}
    </div>
  )
}

const inputCls =
  'w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-500">{label}</span>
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
      <span className="mb-1 block text-xs text-slate-500">{label}</span>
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
