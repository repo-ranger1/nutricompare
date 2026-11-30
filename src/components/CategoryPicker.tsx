import type { CategoryId } from '../types'
import { CATEGORIES, GROUP_LABELS } from '../data/categories'
import { CategoryIcon } from './icons'

interface Props {
  value: CategoryId
  onChange: (id: CategoryId) => void
}

const GROUPS = ['staples', 'drinks', 'snacks', 'dairy'] as const

export default function CategoryPicker({ value, onChange }: Props) {
  return (
    <div className="space-y-3">
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {GROUP_LABELS[group]}
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.group === group).map((c) => {
              const active = value === c.id
              return (
                <button
                  key={c.id}
                  onClick={() => onChange(c.id)}
                  aria-pressed={active}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted'
                  }`}
                >
                  <CategoryIcon id={c.id} size={18} />
                  {c.label}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
