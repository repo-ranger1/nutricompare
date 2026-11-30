import type { Category, CategoryGroup } from '../types'

export const CATEGORIES: Category[] = [
  // Packaged staples
  { id: 'bread', label: 'Bread', group: 'staples', basis: 'solid', emoji: '🍞' },
  { id: 'biscuits', label: 'Biscuits & Cookies', group: 'staples', basis: 'solid', emoji: '🍪' },
  { id: 'cereal', label: 'Breakfast Cereal', group: 'staples', basis: 'solid', emoji: '🥣' },
  { id: 'noodles', label: 'Instant Noodles', group: 'staples', basis: 'solid', emoji: '🍜' },
  // Drinks
  { id: 'soda', label: 'Soda & Soft Drinks', group: 'drinks', basis: 'liquid', emoji: '🥤' },
  { id: 'juice', label: 'Juice', group: 'drinks', basis: 'liquid', emoji: '🧃' },
  // Snacks
  { id: 'chips', label: 'Chips & Namkeen', group: 'snacks', basis: 'solid', emoji: '🥔' },
  { id: 'bars', label: 'Protein / Granola Bars', group: 'snacks', basis: 'solid', emoji: '🍫' },
  // Dairy & spreads
  { id: 'yogurt', label: 'Yogurt', group: 'dairy', basis: 'solid', emoji: '🥛' },
  { id: 'cheese', label: 'Cheese', group: 'dairy', basis: 'solid', emoji: '🧀' },
  { id: 'spreads', label: 'Nut / Choc Spreads', group: 'dairy', basis: 'solid', emoji: '🫙' },
  { id: 'butter', label: 'Butter', group: 'dairy', basis: 'solid', emoji: '🧈' },
]

export const GROUP_LABELS: Record<CategoryGroup, string> = {
  staples: 'Packaged staples',
  drinks: 'Drinks',
  snacks: 'Snacks',
  dairy: 'Dairy & spreads',
}

export function getCategory(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id)
}
