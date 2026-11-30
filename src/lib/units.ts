// Unit handling for the value (price-per-unit) comparison, plus food-category
// inference. No category is chosen by the user anymore — it's guessed from the
// product name/ingredients only to pick stricter nutrition thresholds.

import type { Basis, CategoryId, Unit, UnitFamily } from '../types'

export interface UnitMeta {
  unit: Unit
  label: string // what the user picks, e.g. "ml"
  family: UnitFamily
  /** multiply a value in this unit to get the family's BASE unit. */
  toBase: number
  /** label for the base rate, e.g. "₹/L". */
  baseLabel: string
  basis: Basis // solid | liquid, for nutrition per-100 logic
}

// Base units per family: volume→L, weight→kg, count→piece, servings→serving.
export const UNITS: Record<Unit, UnitMeta> = {
  ml: { unit: 'ml', label: 'ml', family: 'volume', toBase: 0.001, baseLabel: '/L', basis: 'liquid' },
  l: { unit: 'l', label: 'L', family: 'volume', toBase: 1, baseLabel: '/L', basis: 'liquid' },
  g: { unit: 'g', label: 'g', family: 'weight', toBase: 0.001, baseLabel: '/kg', basis: 'solid' },
  kg: { unit: 'kg', label: 'kg', family: 'weight', toBase: 1, baseLabel: '/kg', basis: 'solid' },
  pcs: { unit: 'pcs', label: 'pieces', family: 'count', toBase: 1, baseLabel: '/piece', basis: 'solid' },
  servings: { unit: 'servings', label: 'servings / washes', family: 'servings', toBase: 1, baseLabel: '/serving', basis: 'solid' },
}

export const UNIT_OPTIONS: Unit[] = ['ml', 'l', 'g', 'kg', 'pcs', 'servings']

export const FAMILY_LABEL: Record<UnitFamily, string> = {
  volume: 'by volume',
  weight: 'by weight',
  count: 'by count',
  servings: 'per serving / wash',
}

/** Price per base unit (per L / kg / piece / serving), or undefined if incomplete. */
export function pricePerBase(price: number | undefined, size: number | undefined, unit: Unit): number | undefined {
  if (price === undefined || !size) return undefined
  const base = size * UNITS[unit].toBase
  if (base <= 0) return undefined
  return +(price / base).toFixed(2)
}

/** A food category is only inferred for nutrition rules; most products have none. */
const CATEGORY_KEYWORDS: [CategoryId, string[]][] = [
  ['bread', ['bread', 'loaf', 'bun', 'pav', 'baguette', 'roll']],
  ['biscuits', ['biscuit', 'cookie', 'cracker', 'rusk']],
  ['cereal', ['cereal', 'muesli', 'cornflake', 'corn flake', 'oats', 'granola cereal', 'porridge']],
  ['noodles', ['noodle', 'ramen', 'pasta', 'maggi', 'vermicelli']],
  ['soda', ['cola', 'soda', 'soft drink', 'fizzy', 'carbonated', 'energy drink']],
  ['juice', ['juice', 'nectar', 'squash']],
  ['chips', ['chips', 'crisps', 'namkeen', 'wafers', 'bhujia']],
  ['bars', ['protein bar', 'granola bar', 'energy bar', 'cereal bar', 'muesli bar']],
  ['yogurt', ['yogurt', 'yoghurt', 'curd', 'dahi']],
  ['cheese', ['cheese', 'paneer', 'cheddar', 'mozzarella']],
  ['spreads', ['spread', 'nutella', 'peanut butter', 'jam', 'hazelnut']],
  ['butter', ['butter', 'ghee']],
]

/**
 * Guess the food category from the product name (and ingredients as a fallback).
 * Returns undefined for non-food or unrecognised products — they still get
 * generic nutrition flagging if nutrition is present.
 */
export function inferCategory(name: string, ingredients?: string): CategoryId | undefined {
  const hay = `${name} ${ingredients ?? ''}`.toLowerCase()
  for (const [id, words] of CATEGORY_KEYWORDS) {
    if (words.some((w) => hay.includes(w))) return id
  }
  return undefined
}
