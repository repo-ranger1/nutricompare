// Parse free-form label text (from OCR or paste) into structured product fields.
// Designed to be forgiving: OCR output is noisy, column layouts vary, and labels
// may show "per 100 g", "per serving", or both. We prefer per-100g/ml values.

import type { Basis, Nutrition } from '../types'

export interface ParsedLabel {
  name?: string
  netWeight?: number // grams or millilitres
  basisHint?: Basis // 'liquid' if we saw ml/l, 'solid' if g/kg
  price?: number
  currency?: string
  nutrition: Nutrition
  ingredientsText?: string
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`

function toNum(s: string | undefined): number | undefined {
  if (!s) return undefined
  const n = parseFloat(s.replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

/**
 * Find a nutrient value, preferring a "per 100 g/ml" column when the label is
 * tabular. We scan the line containing the nutrient keyword and take the first
 * plausible number; if a "100" column marker exists we bias toward it.
 */
function findNutrient(text: string, keywords: string[], unit = 'g'): number | undefined {
  const lines = text.split(/\r?\n/)
  const kw = keywords.map((k) => k.toLowerCase())
  for (const line of lines) {
    const low = line.toLowerCase()
    if (!kw.some((k) => low.includes(k))) continue
    // Grab all numbers on the line.
    const matches = [...line.matchAll(new RegExp(`${NUM}\\s*(k?cal|kj|mg|g|ml)?`, 'gi'))]
    if (!matches.length) continue
    // Prefer a value immediately followed by the expected unit.
    const unitMatch = matches.find(
      (m) => m[2] && m[2].toLowerCase() === unit.toLowerCase(),
    )
    const chosen = unitMatch ?? matches[0]
    const val = toNum(chosen[1])
    if (val !== undefined) return val
  }
  return undefined
}

/** Energy: accept kcal; if only kJ present, convert (1 kcal = 4.184 kJ). */
function findEnergy(text: string): number | undefined {
  const kcal = findNutrient(text, ['energy', 'calories', 'kcal'], 'kcal')
  if (kcal !== undefined) return kcal
  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    const low = line.toLowerCase()
    if (!low.includes('energy') && !low.includes('kj')) continue
    const kj = line.match(new RegExp(`${NUM}\\s*kj`, 'i'))
    const v = toNum(kj?.[1])
    if (v !== undefined) return Math.round(v / 4.184)
  }
  return undefined
}

/** Net weight / volume: "500 g", "1 kg", "750 ml", "1.5 L", "Net Wt 400g". */
function findNetWeight(text: string): { grams?: number; basis?: Basis } {
  // Normalise to grams/ml. Prefer explicit "net" lines, else any weight token.
  const patterns = [
    /net\s*(?:wt\.?|weight|content|qty|quantity)?\s*[:\-]?\s*/i,
  ]
  const weightRe = new RegExp(`${NUM}\\s*(kg|g|gm|grams?|ml|l|litres?|liters?)\\b`, 'gi')

  // First try lines that mention "net".
  for (const line of text.split(/\r?\n/)) {
    if (patterns.some((p) => p.test(line))) {
      const m = weightRe.exec(line)
      weightRe.lastIndex = 0
      if (m) return normWeight(toNum(m[1]), m[2])
    }
  }
  // Otherwise take the largest weight token found anywhere (packs usually state net weight biggest).
  let best: { grams?: number; basis?: Basis } = {}
  let bestG = -1
  let m: RegExpExecArray | null
  while ((m = weightRe.exec(text)) !== null) {
    const w = normWeight(toNum(m[1]), m[2])
    if (w.grams !== undefined && w.grams > bestG) {
      bestG = w.grams
      best = w
    }
  }
  return best
}

function normWeight(val: number | undefined, unit: string): { grams?: number; basis?: Basis } {
  if (val === undefined) return {}
  const u = unit.toLowerCase()
  if (u === 'kg') return { grams: val * 1000, basis: 'solid' }
  if (u.startsWith('g')) return { grams: val, basis: 'solid' }
  if (u === 'l' || u.startsWith('lit')) return { grams: val * 1000, basis: 'liquid' }
  if (u === 'ml') return { grams: val, basis: 'liquid' }
  return {}
}

/** Price: "₹45", "Rs. 60", "MRP 120.00", "$3.99", "£1.20". */
function findPrice(text: string): { price?: number; currency?: string } {
  const re =
    /(?:mrp|price|rs\.?|inr|₹|\$|£|€)\s*[:\-]?\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:rs\.?|inr|₹)/i
  const m = text.match(re)
  if (!m) return {}
  const raw = m[1] ?? m[2]
  const price = toNum(raw)
  let currency = '₹'
  if (/\$/.test(text)) currency = '$'
  else if (/£/.test(text)) currency = '£'
  else if (/€/.test(text)) currency = '€'
  return { price, currency }
}

/** Ingredient list: text after an "Ingredients" heading up to the next section. */
function findIngredients(text: string): string | undefined {
  const m = text.match(
    /ingredients?\s*[:\-]?\s*([\s\S]*?)(?:\n\s*(?:nutrition|allergen|contains|net|mrp|best before|storage|manufactured|packed)\b|$)/i,
  )
  if (!m) return undefined
  const body = m[1]
    .replace(/\s+/g, ' ')
    .replace(/\.$/, '')
    .trim()
  return body.length > 2 ? body : undefined
}

export function parseLabel(text: string): ParsedLabel {
  const net = findNetWeight(text)
  const { price, currency } = findPrice(text)

  const nutrition: Nutrition = {
    energyKcal: findEnergy(text),
    sugars: findNutrient(text, ['sugar', 'of which sugars', 'added sugar']),
    satFat: findNutrient(text, ['saturate', 'saturated fat', 'sat fat', 'of which saturates']),
    fat: findNutrient(text, ['total fat', 'fat']),
    salt: findSalt(text),
    fiber: findNutrient(text, ['fibre', 'fiber', 'dietary fibre']),
    protein: findNutrient(text, ['protein']),
  }

  return {
    netWeight: net.grams,
    basisHint: net.basis,
    price,
    currency,
    nutrition,
    ingredientsText: findIngredients(text),
  }
}

/** Salt handling: labels print either "salt" (g) or "sodium" (mg/g). Convert sodium→salt (×2.5). */
function findSalt(text: string): number | undefined {
  const salt = findNutrient(text, ['salt'], 'g')
  if (salt !== undefined) return salt
  // sodium in mg is common; detect unit on the sodium line.
  for (const line of text.split(/\r?\n/)) {
    if (!/sodium/i.test(line)) continue
    const mg = line.match(new RegExp(`${NUM}\\s*mg`, 'i'))
    if (mg) {
      const v = toNum(mg[1])
      if (v !== undefined) return +((v / 1000) * 2.5).toFixed(2) // mg → g sodium → g salt
    }
    const g = line.match(new RegExp(`${NUM}\\s*g`, 'i'))
    if (g) {
      const v = toNum(g[1])
      if (v !== undefined) return +(v * 2.5).toFixed(2)
    }
  }
  return undefined
}
