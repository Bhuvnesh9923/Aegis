import { useEffect, useState } from 'react'
import { api } from './api.js'
import { Badge, Bars, Empty, SEVERITIES } from './ui.jsx'

const OWASP = {
  'A01:2021': 'A01 Access control', 'A02:2021': 'A02 Cryptography', 'A03:2021': 'A03 Injection',
  'A04:2021': 'A04 Insecure design', 'A05:2021': 'A05 Misconfiguration', 'A06:2021': 'A06 Vulnerable components',
  'A07:2021': 'A07 Authentication', 'A08:2021': 'A08 Integrity', 'A09:2021': 'A09 Logging', 'A10:2021': 'A10 SSRF',
}
const HEX = { Critical: '#b91c1c', High: '#ea580c', Medium: '#f59e0b', Low: '#38bdf8', Informational: '#94a3b8' }

function Donut({ counts, total }) {
  let used = 0
  return (
    <div className="card">
      <h3 className="mb-4 font-semibold">Severity distribution</h3>
      <div className="flex flex-wrap items-center justify-center gap-8">
        <svg viewBox="0 0 42 42" className="h-44 w-44" role="img" aria-label="Severity distribution">
          <circle cx="21" cy="21" r="15.915" fill="none" stroke="#e2e8f0" strokeWidth="6" />
          {SEVERITIES.map((s) => {
            const share = total ? ((counts[s] ?? 0) / total) * 100 : 0
            const offset = 25 - used
            used += share
            return share > 0 && <circle key={s} cx="21" cy="21" r="15.915" fill="none" stroke={HEX[s]} strokeWidth="6"
              strokeDasharray={`${share} ${100 - share}`} strokeDashoffset={offset} />
          })}
          <text x="21" y="22" textAnchor="middle" className="fill-slate-900 text-[8px] font-bold">{total}</text>
          <text x="21" y="27" textAnchor="middle" className="fill-slate-500 text-[3px]">findings</text>
        </svg>
        <ul className="space-y-2 text-sm">
          {SEVERITIES.map((s) => (
            <li key={s} className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm" style={{ background: HEX[s] }} />
              <span className="w-28">{s}</span><b className="tabular-nums">{counts[s] ?? 0}</b></li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function Dashboard({ project, onOpen, onError }) {
  const [stats, setStats] = useState(null)
  const [inventory, setInventory] = useState(null)
  useEffect(() => {
    api(`/api/projects/${project}/stats`).then(setStats).catch(onError)
    api(`/api/projects/${project}/inventory`).then(setInventory).catch(onError)
  }, [project])
  if (!stats || !inventory) return <Empty>Loading…</Empty>

  const urgent = (stats.severity.Critical ?? 0) + (stats.severity.High ?? 0)
  const cards = [['Total findings', stats.total, 'border-t-blue-600'], ['Critical and High', urgent, 'border-t-red-600'],
    ['Open', stats.open, 'border-t-orange-500'], ['Resolved', stats.resolved, 'border-t-emerald-600'],
    ['Need human review', stats.needs_review, 'border-t-amber-400']]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {cards.map(([name, value, color]) => (
          <div key={name} className={`card border-t-4 ${color}`}>
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{name}</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Donut counts={stats.severity} total={stats.total} />
        <Bars title="OWASP Top 10:2021" data={Object.entries(stats.owasp).sort().map(([k, v]) => [OWASP[k] ?? k, v])} />
      </div>
      <div className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Remediation priority</h3>
          <a className="btn" href={`/api/projects/${project}/report.md`}>Export report</a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
              <tr>{['#', 'Severity', 'Finding', 'Score', 'Owner', 'Fix within'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
            </thead>
            <tbody>
              {stats.queue.map((f, i) => (
                <tr key={f.id} className="border-t border-slate-100 hover:bg-blue-50">
                  <td className="px-3 py-2 text-slate-500">{i + 1}</td>
                  <td className="px-3 py-2"><Badge severity={f.severity} /></td>
                  <td className="px-3 py-2"><button className="cursor-pointer text-left font-medium hover:underline" onClick={() => onOpen(f.id)}>{f.title}</button></td>
                  <td className="px-3 py-2 tabular-nums">{f.score}</td>
                  <td className="px-3 py-2 text-slate-600">{f.owner}</td>
                  <td className="px-3 py-2 text-slate-600">{f.target_timeframe}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card text-sm">
        <h3 className="mb-3 text-base font-semibold">Project inventory</h3>
        <dl className="grid gap-4 md:grid-cols-2">
          {[['Languages', inventory.languages], ['Frameworks', inventory.frameworks],
            ['Routes', inventory.routes.map((r) => `${r.method} ${r.path} (${r.auth})`)],
            ['Dependencies', inventory.dependencies.map((d) => `${d.name} ${d.version}`)],
            ['Configuration files', inventory.config_files], ['Authentication points', inventory.auth_points]].map(([name, items]) => (
            <div key={name}>
              <dt className="mb-1 text-xs font-medium text-slate-500 uppercase">{name}</dt>
              <dd className="flex flex-wrap gap-1">{items.length ? items.map((item, i) => <span key={i} className="rounded bg-slate-100 px-2 py-1 font-mono text-xs">{item}</span>) : 'none'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
