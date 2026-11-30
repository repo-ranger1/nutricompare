// Inline SVG icons (Lucide-derived, MIT). Consistent 24×24 viewBox, 2px stroke,
// currentColor — so they theme via text color and scale cleanly. No emoji as
// structural icons (ui-ux-pro-max pro-rule). Decorative uses get aria-hidden.

import type { SVGProps } from 'react'
import type { CategoryId } from '../types'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 20, children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export const CameraIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
    <circle cx="12" cy="13" r="3" />
  </Svg>
)

export const EditIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
  </Svg>
)

export const SearchIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.3-4.3" />
  </Svg>
)

export const LeafIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6" />
  </Svg>
)

export const CheckIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Svg>
)

export const AlertIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </Svg>
)

export const XIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Svg>
)

export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Svg>
)

export const TrophyIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </Svg>
)

export const HeartIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </Svg>
)

export const SpinnerIcon = (p: IconProps) => (
  <Svg {...p} className={`animate-spin ${p.className ?? ''}`}>
    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
  </Svg>
)

// Per-category food glyphs (simple, single-stroke, consistent weight).
export function CategoryIcon({ id, ...p }: IconProps & { id: CategoryId }) {
  switch (id) {
    case 'bread':
      return (
        <Svg {...p}>
          <path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4c0 1.1-.9 2-2 2v6a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-6a2 2 0 0 1-2-2Z" />
        </Svg>
      )
    case 'biscuits':
      return (
        <Svg {...p}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 9h.01M15 9h.01M9 15h.01M15 15h.01M12 12h.01" />
        </Svg>
      )
    case 'cereal':
      return (
        <Svg {...p}>
          <path d="M3 10h18a9 9 0 0 1-9 9 9 9 0 0 1-9-9Z" />
          <path d="M8 10V7M12 10V6M16 10V7" />
        </Svg>
      )
    case 'noodles':
      return (
        <Svg {...p}>
          <path d="M4 11h16a8 8 0 0 1-16 0Z" />
          <path d="M8 11V5M12 11V4M16 11V5" />
        </Svg>
      )
    case 'soda':
      return (
        <Svg {...p}>
          <path d="M6 3h12l-1.5 17a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1L6 3Z" />
          <path d="M6.5 8h11" />
        </Svg>
      )
    case 'juice':
      return (
        <Svg {...p}>
          <path d="M7 4h10l-1 16a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1L7 4Z" />
          <path d="M12 2v2M12 9v4" />
        </Svg>
      )
    case 'chips':
      return (
        <Svg {...p}>
          <path d="M8 3h8l3 3v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6l3-3Z" />
          <path d="M9 10h.01M13 12h.01M10 15h.01" />
        </Svg>
      )
    case 'bars':
      return (
        <Svg {...p}>
          <rect x="3" y="8" width="18" height="8" rx="2" />
          <path d="M7 8v8M12 8v8M17 8v8" />
        </Svg>
      )
    case 'yogurt':
      return (
        <Svg {...p}>
          <path d="M7 8h10l-1 12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1L7 8Z" />
          <path d="M6 8h12V6a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v2Z" />
        </Svg>
      )
    case 'cheese':
      return (
        <Svg {...p}>
          <path d="M3 13 14 5l7 5v7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4Z" />
          <path d="M7 15h.01M11 16h.01M15 15h.01" />
        </Svg>
      )
    case 'spreads':
      return (
        <Svg {...p}>
          <path d="M8 3h8v3H8z" />
          <path d="M6 6h12v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6Z" />
          <path d="M9 12h6" />
        </Svg>
      )
    case 'butter':
      return (
        <Svg {...p}>
          <path d="M4 10 14 6l6 3-10 4-6-3Z" />
          <path d="M4 10v5l6 3 10-4v-5" />
        </Svg>
      )
    default:
      return <LeafIcon {...p} />
  }
}
