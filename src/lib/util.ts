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

export const LEVEL_STYLES: Record<FlagLevel, { bg: string; text: string; ring: string; dot: string }> = {
  green: { bg: 'bg-green-50', text: 'text-green-700', ring: 'ring-green-200', dot: 'bg-flag-green' },
  amber: { bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-200', dot: 'bg-flag-amber' },
  red: { bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200', dot: 'bg-flag-red' },
}

export const GRADE_COLORS: Record<string, string> = {
  A: 'bg-green-600',
  B: 'bg-lime-500',
  C: 'bg-yellow-500',
  D: 'bg-orange-500',
  E: 'bg-red-600',
}
