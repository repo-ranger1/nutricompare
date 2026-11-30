// The scoring engine: turns a Product into an Analysis (value + flags + grade).

import type {
  Analysis,
  AllergenFlag,
  Basis,
  CategoryId,
  FlagLevel,
  IngredientFlag,
  NutrientFlag,
  Nutrition,
  Product,
} from '../types'
import { getCategory } from '../data/categories'
import {
  ADDITIVES,
  ALLERGENS,
  CATEGORY_LIMITS,
  bandsFor,
  type Band,
} from '../data/rules'
import { UNITS, inferCategory, pricePerBase } from './units'

/** True when any nutrition field has a value. */
function hasAnyNutrition(n: Nutrition): boolean {
  return Object.values(n).some((v) => v !== undefined)
}

const LEVEL_RANK: Record<FlagLevel, number> = { green: 0, amber: 1, red: 2 }

function worstOf(levels: FlagLevel[]): FlagLevel {
  return levels.reduce<FlagLevel>(
    (worst, l) => (LEVEL_RANK[l] > LEVEL_RANK[worst] ? l : worst),
    'green',
  )
}

function bandLevel(value: number, band: Band): FlagLevel {
  if (value <= band.greenMax) return 'green'
  if (value <= band.amberMax) return 'amber'
  return 'red'
}

function bandNote(value: number, band: Band, level: FlagLevel, per: string): string {
  if (level === 'green') return `Low — ${value} ${band.unit} ${band.label.toLowerCase()} ${per}`
  if (level === 'amber') return `Medium — ${value} ${band.unit} ${band.label.toLowerCase()} ${per}`
  return `High — ${value} ${band.unit} ${band.label.toLowerCase()} ${per} (above FSA red cutoff of ${band.amberMax} ${band.unit})`
}

function analyzeNutrients(n: Nutrition, basis: Basis, category: CategoryId | undefined): NutrientFlag[] {
  const bands = bandsFor(basis)
  const per = basis === 'liquid' ? 'per 100 ml' : 'per 100 g'
  const flags: NutrientFlag[] = []

  for (const key of Object.keys(bands) as (keyof Nutrition)[]) {
    const band = bands[key]
    const value = n[key]
    if (!band || value === undefined) continue
    const level = bandLevel(value, band)
    flags.push({
      key,
      label: band.label,
      value,
      unit: band.unit,
      level,
      note: bandNote(value, band, level, per),
    })
  }

  // Category-specific ceilings (the "unusually high for this category" check).
  // Only when we could infer a food category from the name/ingredients.
  const cat = category ? getCategory(category) : undefined
  const limit = category ? CATEGORY_LIMITS[category] : undefined
  if (limit) {
    const checks: [keyof Nutrition, number | undefined, string][] = [
      ['sugars', limit.sugarCeiling, 'sugar'],
      ['salt', limit.saltCeiling, 'salt'],
      ['satFat', limit.satFatCeiling, 'saturated fat'],
    ]
    for (const [key, ceiling, label] of checks) {
      const value = n[key]
      if (ceiling === undefined || value === undefined) continue
      if (value > ceiling) {
        const existing = flags.find((f) => f.key === key)
        const over = Math.round(((value - ceiling) / ceiling) * 100)
        const note = `High for ${cat?.label ?? 'this category'} — ${value} g ${label} ${per}, ~${over}% above the ${ceiling} g category ceiling.${limit.note ? ' ' + limit.note : ''}`
        if (existing) {
          existing.level = 'red'
          existing.note += ` · ${note}`
        } else {
          flags.push({ key, label, value, unit: 'g', level: 'red', note })
        }
      }
    }
  }

  return flags
}

function analyzeIngredients(text: string | undefined): IngredientFlag[] {
  if (!text) return []
  const low = text.toLowerCase()
  const found: IngredientFlag[] = []
  const seen = new Set<string>()
  for (const rule of ADDITIVES) {
    const hit = rule.match.find((m) => low.includes(m))
    if (hit && !seen.has(rule.name)) {
      seen.add(rule.name)
      found.push({ term: hit, name: rule.name, level: rule.level, reason: rule.reason })
    }
  }
  // Sort worst-first.
  return found.sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level])
}

function detectAllergens(text: string | undefined): AllergenFlag[] {
  if (!text) return []
  const low = text.toLowerCase()
  const found: AllergenFlag[] = []
  for (const a of ALLERGENS) {
    const hit = a.match.find((m) => low.includes(m))
    if (hit) found.push({ name: a.name, term: hit.trim() })
  }
  return found
}

/**
 * Rough Nutri-Score (2023 algorithm, general foods). Negative points for energy,
 * sugars, sat fat, salt; positive points for fibre, protein. Beverages use a
 * different scale; we approximate. Returns an A–E grade.
 */
function nutriGrade(n: Nutrition, basis: Basis, category: CategoryId | undefined): { grade?: Analysis['grade']; score?: number } {
  const isDrink = basis === 'liquid'
  // Need at least the core negatives to attempt a grade.
  if (n.energyKcal === undefined && n.sugars === undefined && n.satFat === undefined) {
    return {}
  }

  const energyKj = (n.energyKcal ?? 0) * 4.184
  // Negative points (0–10 each), per-100g thresholds from the 2023 Nutri-Score scale.
  const pEnergy = points(energyKj, [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350])
  const pSugar = points(n.sugars ?? 0, [3.4, 6.8, 10, 14, 17, 20, 24, 27, 31, 34, 37, 41, 44, 48, 51])
  const pSat = points(n.satFat ?? 0, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  // Salt thresholds are expressed directly in grams/100g (0.2 g steps).
  const pSalt = points(n.salt ?? 0, [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0])

  const negative = pEnergy + pSugar + pSat + pSalt

  // Positive points.
  const pFibre = points(n.fiber ?? 0, [3.0, 4.1, 5.2, 6.3, 7.4])
  const pProtein = points(n.protein ?? 0, [2.4, 4.8, 7.2, 9.6, 12, 14, 17])

  // 2023 rule: when the negative total is ≥ 11, protein points are NOT counted
  // (except for cheese), to stop salty/sugary high-protein foods scoring well.
  const countProtein = negative < 11 || category === 'cheese'
  const positive = pFibre + (countProtein ? pProtein : 0)

  const total = negative - positive

  // Grade cutoffs. Foods: A≤0, B≤2, C≤10, D≤18, else E. Beverages are stricter
  // (per the 2023 scale): only ~water reaches A, B≤2, C≤6, D≤9, else E.
  const cutoffs = isDrink ? [1, 2, 6, 9] : [0, 2, 10, 18]
  let grade: Analysis['grade']
  if (total <= cutoffs[0]) grade = 'A'
  else if (total <= cutoffs[1]) grade = 'B'
  else if (total <= cutoffs[2]) grade = 'C'
  else if (total <= cutoffs[3]) grade = 'D'
  else grade = 'E'

  // Map total (roughly -15..40) to a 0–100 health score.
  const score = Math.max(0, Math.min(100, Math.round(100 - ((total + 15) / 55) * 100)))
  return { grade, score }
}

function points(value: number, thresholds: number[]): number {
  let p = 0
  for (const t of thresholds) {
    if (value > t) p++
    else break
  }
  return p
}

export function analyze(p: Product): Analysis {
  const meta = UNITS[p.unit]
  const hasNutrition = hasAnyNutrition(p.nutrition)

  // Value: always computed when price + size are present, for any unit.
  const pricePerBaseValue = pricePerBase(p.price, p.size, p.unit)

  // Health: only when the user actually entered nutrition or ingredients.
  const inferredCategory = inferCategory(p.name, p.ingredientsText)
  const nutrientFlags = hasNutrition
    ? analyzeNutrients(p.nutrition, meta.basis, inferredCategory)
    : []
  const ingredientFlags = analyzeIngredients(p.ingredientsText)
  const allergens = detectAllergens(p.ingredientsText)
  const { grade, score } = hasNutrition
    ? nutriGrade(p.nutrition, meta.basis, inferredCategory)
    : {}

  const worstLevel = worstOf([
    ...nutrientFlags.map((f) => f.level),
    ...ingredientFlags.map((f) => f.level),
  ])

  return {
    productId: p.id,
    pricePerBase: pricePerBaseValue,
    baseRateLabel: meta.baseLabel,
    family: meta.family,
    nutrientFlags,
    ingredientFlags,
    allergens,
    inferredCategory,
    grade,
    healthScore: score,
    worstLevel,
    hasNutrition: hasNutrition || !!p.ingredientsText,
  }
}
