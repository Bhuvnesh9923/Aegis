export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Informational']
export const STATUSES = ['open', 'accepted', 'needs_review', 'fixed', 'false_positive']
const COLORS = {
  Critical: 'bg-red-700 text-white', High: 'bg-orange-600 text-white', Medium: 'bg-amber-300 text-amber-950',
  Low: 'bg-sky-200 text-sky-950', Informational: 'bg-slate-200 text-slate-800',
}
export const label = (value) => value.replaceAll('_', ' ')

export function Badge({ severity }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${COLORS[severity]}`}>{severity}</span>
}

export function Bars({ title, data }) {
  const max = Math.max(1, ...data.map(([, count]) => count))
  return (
    <div className="card">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {data.map(([name, count]) => (
        <div key={name} className="mb-2 flex items-center gap-2 text-sm">
          <span className="w-44 shrink-0 truncate" title={name}>{name}</span>
          <div className="h-3 flex-1 rounded bg-slate-100"><div className="h-3 rounded bg-indigo-600" style={{ width: `${(count / max) * 100}%` }} /></div>
          <span className="w-6 text-right tabular-nums">{count}</span>
        </div>
      ))}
    </div>
  )
}

export const Empty = ({ children }) => <div className="card text-center text-slate-500">{children}</div>
