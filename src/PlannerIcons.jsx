export function Clover({ checked, children, fill }) {
  return (
    <span className="clover" aria-hidden="true" style={{ background: fill }}>
      {checked ? (
        <svg viewBox="0 0 24 24">
          <path d="m5.2 12.6 4.7 4.6 8.9-10" stroke="white" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      ) : children}
    </span>
  )
}

export function CategoryIcon() {
  return (
    <svg className="icon category-icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="2" fill="#7835ff" />
      <rect x="13" y="2" width="9" height="9" rx="2" fill="#197aff" />
      <rect x="2" y="13" width="9" height="9" rx="2" fill="#303038" />
      <rect x="13" y="13" width="9" height="9" rx="2" fill="#ff479d" />
    </svg>
  )
}

export function RepeatIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="m16 2 4 4-4 4M20 6H8a5 5 0 0 0-5 5m5 11-4-4 4-4M4 18h12a5 5 0 0 0 5-5" />
    </svg>
  )
}

export function MenuIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 5h20M2 12h20M2 19h13" />
    </svg>
  )
}

export function PlusIcon() {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
}

export function LockIcon() {
  return (
    <svg className="icon lock-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.5 11V8a5.5 5.5 0 0 1 11 0v3" strokeWidth="2.8" />
      <rect x="3" y="9" width="18" height="13" rx="3.4" stroke="none" fill="currentColor" />
      <path d="M12 14v3" stroke="white" strokeWidth="2.3" />
    </svg>
  )
}

export function TodayIcon({ day }) {
  return (
    <svg className="icon today-icon" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="2.5" y="4" width="23" height="22" rx="6" />
      <path d="M8 2v5m12-5v5M3 10h22" />
      <text x="14" y="22" fill="currentColor" stroke="none" textAnchor="middle" fontWeight="700" fontSize="12">{day}</text>
    </svg>
  )
}

export function LayoutIcon({ cards }) {
  return cards ? <CategoryIcon /> : (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 5h12M9 12h12M9 19h12" strokeWidth="2.3" />
      <path d="M3 5h1m-1 7h1m-1 7h1" strokeWidth="3.5" />
    </svg>
  )
}

export function HomeIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" stroke="none" d="m1 11 11-10 11 10h-2v11H3V11Z" />
      <path stroke="white" d="M10 15h4" />
    </svg>
  )
}
