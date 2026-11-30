import type { FlagLevel } from '../types'

let counter = 0
export function uid(prefix = 'p'): string {
  counter += 1
  return `${prefix}_${counter}_${performance.now().toString(36).replace('.', '')}`
}

export function money(amount: number | undefined, currency: string): string {
  if (amount === undefined) return '—'
  const symbol = currency || '₹'
  return `${symbol}${amount.toFixed(amount < 10 ? 2 : amount < 100 ? 1 : 0)}`
}

// Flag styling via design tokens. Color is NEVER the only signal — chips also
// carry a text label and an icon (accessibility rule: don't rely on color alone).
export const LEVEL_STYLES: Record<FlagLevel, { bg: string; text: string; ring: string; dot: string }> = {
  green: { bg: 'bg-flag-green-bg', text: 'text-flag-green', ring: 'ring-flag-green/20', dot: 'bg-flag-green' },
  amber: { bg: 'bg-flag-amber-bg', text: 'text-flag-amber', ring: 'ring-flag-amber/20', dot: 'bg-flag-amber' },
  red: { bg: 'bg-flag-red-bg', text: 'text-flag-red', ring: 'ring-flag-red/20', dot: 'bg-flag-red' },
}

export const LEVEL_WORD: Record<FlagLevel, string> = {
  green: 'Low',
  amber: 'Med',
  red: 'High',
}

export const GRADE_COLORS: Record<string, string> = {
  A: 'bg-green-600',
  B: 'bg-lime-500',
  C: 'bg-yellow-500',
  D: 'bg-orange-500',
  E: 'bg-red-600',
}
