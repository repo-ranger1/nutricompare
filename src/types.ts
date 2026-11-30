// Shared domain types for NutriCompare.

export type CategoryId =
  | 'bread'
  | 'biscuits'
  | 'cereal'
  | 'noodles'
  | 'soda'
  | 'juice'
  | 'chips'
  | 'bars'
  | 'yogurt'
  | 'cheese'
  | 'spreads'
  | 'butter'

export type CategoryGroup = 'staples' | 'drinks' | 'snacks' | 'dairy'

/** Is this category measured per 100 g (solid) or per 100 ml (liquid)? */
export type Basis = 'solid' | 'liquid'

export interface Category {
  id: CategoryId
  label: string
  group: CategoryGroup
  basis: Basis
  emoji: string
}

/** Nutrition values, always normalised to per-100g (or per-100ml for liquids). */
export interface Nutrition {
  energyKcal?: number
  sugars?: number // g
  satFat?: number // g
  fat?: number // g
  salt?: number // g (salt = sodium * 2.5)
  fiber?: number // g
  protein?: number // g
}

/** A single product entered by the user (via OCR, manual, or Open Food Facts). */
export interface Product {
  id: string
  name: string
  brand?: string
  category: CategoryId
  /** Net content of the pack. */
  netWeight?: number // in grams (solids) or millilitres (liquids)
  /** Price paid for the whole pack, in the user's currency. */
  price?: number
  currency: string
  /** Nutrition per 100 g / 100 ml. */
  nutrition: Nutrition
  /** Raw ingredient list text, as printed. */
  ingredientsText?: string
  /** Source of the data, for transparency. */
  source: 'manual' | 'ocr' | 'openfoodfacts'
}

export type FlagLevel = 'green' | 'amber' | 'red'

export interface NutrientFlag {
  key: keyof Nutrition
  label: string
  value: number
  unit: string
  level: FlagLevel
  /** e.g. "High — more than 22.5 g sugar per 100 g (UK FSA red)". */
  note: string
}

export interface IngredientFlag {
  term: string // what matched in the ingredient text
  name: string // human label, e.g. "Sunset Yellow (E110)"
  level: FlagLevel
  reason: string
}

export interface AllergenFlag {
  name: string // e.g. "Milk"
  term: string // matched token
}

export interface Analysis {
  productId: string
  /** price per 100 g/ml, in currency units. undefined if price/weight missing. */
  pricePer100?: number
  /** price per kg / litre. */
  pricePerKg?: number
  nutrientFlags: NutrientFlag[]
  ingredientFlags: IngredientFlag[]
  allergens: AllergenFlag[]
  /** Rough Nutri-Score grade A (best) .. E (worst), or undefined if not enough data. */
  grade?: 'A' | 'B' | 'C' | 'D' | 'E'
  /** 0..100 overall health score (higher = better), derived from flags + grade. */
  healthScore?: number
  /** worst flag level present, for quick sorting / card accents. */
  worstLevel: FlagLevel
}
