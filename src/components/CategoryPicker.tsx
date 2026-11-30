import type { CategoryId } from '../types'
import { CATEGORIES, GROUP_LABELS } from '../data/categories'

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
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            {GROUP_LABELS[group]}
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.group === group).map((c) => (
              <button
                key={c.id}
                onClick={() => onChange(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  value === c.id
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <span>{c.emoji}</span>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
