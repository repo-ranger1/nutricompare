import type { FlagLevel } from '../types'
import { GRADE_COLORS, LEVEL_STYLES } from '../lib/util'
import { AlertIcon, CheckIcon } from './icons'

export function FlagChip({
  level,
  children,
  title,
}: {
  level: FlagLevel
  children: React.ReactNode
  title?: string
}) {
  const s = LEVEL_STYLES[level]
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${s.bg} ${s.text} ${s.ring}`}
    >
      {/* icon + color + label — three redundant signals, never color alone */}
      {level === 'green' ? <CheckIcon size={13} /> : <AlertIcon size={13} />}
      {children}
    </span>
  )
}

export function GradeBadge({ grade, size = 'md' }: { grade?: string; size?: 'sm' | 'md' | 'lg' }) {
  if (!grade) return <span className="text-sm text-muted-foreground">—</span>
  const dims =
    size === 'lg' ? 'h-11 w-11 text-xl' : size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm'
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg font-bold text-white ${GRADE_COLORS[grade] ?? 'bg-slate-400'} ${dims}`}
      title={`Estimated Nutri-Score ${grade}`}
      aria-label={`Estimated Nutri-Score grade ${grade}`}
    >
      {grade}
    </span>
  )
}
