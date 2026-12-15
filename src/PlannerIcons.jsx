export function BrandMark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect x="1" y="2" width="33" height="33" rx="11" fill="var(--accent)" />
      <path d="m9 18 6 6 11-12" stroke="var(--surface)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="31" cy="5" r="5" fill="var(--ink)" stroke="var(--canvas)" strokeWidth="2" />
    </svg>
  )
}

export function CategoryIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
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

export function DeviceIcon() {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="14" rx="3" />
      <path d="M9 21h6m-3-3v3m-4-10 3 3 5-6" />
    </svg>
  )
}
