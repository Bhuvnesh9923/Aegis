export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Informational']
export const STATUSES = ['open', 'accepted', 'needs_review', 'fixed', 'false_positive']

const SEVERITY_STYLES = {
  Critical: 'bg-[#FDECEF] text-[#D95367]',
  High: 'bg-[#FFF2ED] text-[#C45C2E]',
  Medium: 'bg-[#F1EEFA] text-[#7C69C4]',
  Low: 'bg-[#EAF7F7] text-[#2B8382]',
  Informational: 'bg-[#F5F6FA] text-[#6B6F80]',
}

const STATUS_STYLES = {
  open: 'bg-[#FDECEF] text-[#D95367]',
  accepted: 'bg-[#F1EEFA] text-[#7C69C4]',
  needs_review: 'bg-[#FDF7E7] text-[#9C7519]',
  fixed: 'bg-[#EAF7F7] text-[#2B8382]',
  false_positive: 'bg-[#F5F6FA] text-[#6B6F80]',
}

export const label = (value) => String(value ?? '').replaceAll('_', ' ')

export function Badge({ severity }) {
  const style = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.Informational
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap ${style}`}>
      {severity}
    </span>
  )
}

export function StatusPill({ status }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.open
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize whitespace-nowrap ${style}`}>
      {label(status)}
    </span>
  )
}

export function ScoreRing({ score = 0, color = '#7C69C4' }) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0))
  return (
    <div className="inline-flex items-center gap-2">
      <svg viewBox="0 0 24 24" className="h-5 w-5 -rotate-90" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="#ECEEF5" strokeWidth="3" />
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * 56.55} 56.55`}
        />
      </svg>
      <span className="tabular-nums font-semibold text-[#1E1F2A]">{pct}</span>
    </div>
  )
}

export function Empty({ children, title }) {
  return (
    <div className="card flex flex-col items-center justify-center py-12 text-center">
      {title && <p className="mb-1 text-base font-semibold text-[#1E1F2A]">{title}</p>}
      <p className="max-w-md text-sm text-[#8B8E9B]">{children}</p>
    </div>
  )
}

export function formatShortDate(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
