// Shared domain types for NutriCompare.

// A food category is now only a *hint*, inferred from the product name/ingredients,
// used to pick stricter nutrition thresholds. It is never chosen by the user.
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

/** Is the product measured by mass (solid) or volume (liquid)? Derived from unit. */
export type Basis = 'solid' | 'liquid'

export interface Category {
  id: CategoryId
  label: string
  basis: Basis
}

/** How a pack's content is measured. Drives the value (price-per-unit) comparison. */
export type Unit = 'ml' | 'l' | 'g' | 'kg' | 'pcs' | 'servings'

/** Units that can be compared against each other (same physical quantity). */
export type UnitFamily = 'volume' | 'weight' | 'count' | 'servings'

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
  /** Net content of the pack, in `unit`. e.g. 420 with unit 'ml'. */
  size?: number
  /** The measurement unit of `size`. */
  unit: Unit
  /** Price paid for the whole pack, in the user's currency. */
  price?: number
  currency: string
  /** Nutrition per 100 g / 100 ml. Empty for non-food products. */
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
  /** Price per base unit (per L, per kg, per piece, or per serving). */
  pricePerBase?: number
  /** A human label for that rate, e.g. "₹/L" or "₹/piece". */
  baseRateLabel: string
  /** Which family this product's unit belongs to — only same-family products compare. */
  family: UnitFamily
  nutrientFlags: NutrientFlag[]
  ingredientFlags: IngredientFlag[]
  allergens: AllergenFlag[]
  /** The food category inferred from name/ingredients, if any (for display). */
  inferredCategory?: CategoryId
  /** Rough Nutri-Score grade A (best) .. E (worst), or undefined if not enough data. */
  grade?: 'A' | 'B' | 'C' | 'D' | 'E'
  /** 0..100 overall health score (higher = better), derived from flags + grade. */
  healthScore?: number
  /** worst flag level present, for quick sorting / card accents. */
  worstLevel: FlagLevel
  /** True when the product has any nutrition data (enables health UI). */
  hasNutrition: boolean
}
