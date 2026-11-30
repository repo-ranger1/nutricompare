import type { FlagLevel } from '../types'
import { GRADE_COLORS, LEVEL_STYLES } from '../lib/util'

export function FlagDot({ level }: { level: FlagLevel }) {
  const s = LEVEL_STYLES[level]
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${s.dot}`} />
}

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
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${s.bg} ${s.text} ${s.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {children}
    </span>
  )
}

export function GradeBadge({ grade, size = 'md' }: { grade?: string; size?: 'sm' | 'md' | 'lg' }) {
  if (!grade) return <span className="text-sm text-slate-400">—</span>
  const dims =
    size === 'lg' ? 'h-11 w-11 text-xl' : size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm'
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg font-bold text-white ${GRADE_COLORS[grade] ?? 'bg-slate-400'} ${dims}`}
      title={`Estimated Nutri-Score ${grade}`}
    >
      {grade}
    </span>
  )
}
