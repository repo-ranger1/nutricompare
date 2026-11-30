import type { Category } from '../types'

// Food categories used only to label an inferred category and pick its nutrition
// thresholds. `basis` is the fallback when a product has no unit of its own.
export const CATEGORIES: Category[] = [
  { id: 'bread', label: 'Bread', basis: 'solid' },
  { id: 'biscuits', label: 'Biscuits & Cookies', basis: 'solid' },
  { id: 'cereal', label: 'Breakfast Cereal', basis: 'solid' },
  { id: 'noodles', label: 'Instant Noodles', basis: 'solid' },
  { id: 'soda', label: 'Soda & Soft Drinks', basis: 'liquid' },
  { id: 'juice', label: 'Juice', basis: 'liquid' },
  { id: 'chips', label: 'Chips & Namkeen', basis: 'solid' },
  { id: 'bars', label: 'Protein / Granola Bars', basis: 'solid' },
  { id: 'yogurt', label: 'Yogurt', basis: 'solid' },
  { id: 'cheese', label: 'Cheese', basis: 'solid' },
  { id: 'spreads', label: 'Nut / Choc Spreads', basis: 'solid' },
  { id: 'butter', label: 'Butter', basis: 'solid' },
]

export function getCategory(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id)
}
