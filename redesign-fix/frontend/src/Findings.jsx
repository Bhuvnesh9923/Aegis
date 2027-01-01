import { useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { IconBoard, IconChevronLeft, IconList } from './icons.jsx'
import { Badge, Empty, label, ScoreRing, SEVERITIES, STATUSES, StatusPill } from './ui.jsx'

const NO_FILTERS = {
  severity: '',
  owasp: '',
  file: '',
  route: '',
  classification: '',
  min_confidence: '',
  status: '',
}

const BOARD_COLUMNS = [
  { key: 'Critical', title: 'Critical', headerBg: '#FDECEF', accent: '#D95367', match: (f) => f.severity === 'Critical' },
  { key: 'High', title: 'High', headerBg: '#FFF2ED', accent: '#C45C2E', match: (f) => f.severity === 'High' },
  { key: 'Medium', title: 'Medium', headerBg: '#F1EEFA', accent: '#7C69C4', match: (f) => f.severity === 'Medium' },
  {
    key: 'Low',
    title: 'Low & Info',
    headerBg: '#EAF7F7',
    accent: '#2B8382',
    match: (f) => f.severity === 'Low' || f.severity === 'Informational',
  },
]

const RING_COLORS = {
  Critical: '#F3969A',
  High: '#F29E74',
  Medium: '#7C69C4',
  Low: '#63C2C1',
  Informational: '#B4B9C9',
}

export function FindingList({ project, search = '', initialClassification = '', onOpen, onError }) {
  const [all, setAll] = useState([])
  const [rows, setRows] = useState(null)
  const [filters, setFilters] = useState({ ...NO_FILTERS, classification: initialClassification })
  const [view, setView] = useState('list')

  useEffect(() => {
    setFilters((prev) =>
      prev.classification === initialClassification ? prev : { ...prev, classification: initialClassification }
    )
  }, [initialClassification])

  useEffect(() => {
    api(`/api/projects/${project}/findings`).then(setAll).catch(onError)
  }, [project])

  useEffect(() => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v))
    api(`/api/projects/${project}/findings?${query}`).then(setRows).catch(onError)
  }, [project, filters])

  const filteredRows = useMemo(() => {
    if (!rows) return null
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((f) =>
      [f.title, f.file, f.route, f.owasp, f.cwe, f.owner].some((field) =>
        String(field ?? '').toLowerCase().includes(q)
      )
    )
  }, [rows, search])

  const options = (key) => [...new Set(all.map((f) => f[key]).filter(Boolean))].sort()
  const activeFilterCount = Object.values(filters).filter(Boolean).length

  const select = (key, title, values) => (
    <select
      className="input text-xs font-medium text-[#575A6B]"
      aria-label={title}
      value={filters[key]}
      onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}
    >
      <option value="">{title}: All</option>
      {values.map((v) => (
        <option key={v} value={v}>
          {label(String(v))}
        </option>
      ))}
    </select>
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">Findings</h1>
          <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
            {filteredRows
              ? `Showing ${filteredRows.length} distinct finding${filteredRows.length === 1 ? '' : 's'}`
              : 'Loading findings…'}
          </p>
        </div>

        <div className="inline-flex rounded-[10px] border border-[#ECEEF5] bg-white p-1" role="group" aria-label="View mode">
          <button
            onClick={() => setView('list')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              view === 'list' ? 'bg-[#F1EEFA] text-[#7C69C4]' : 'text-[#8B8E9B] hover:text-[#1E1F2A]'
            }`}
          >
            <IconList className="h-3.5 w-3.5" />
            List
          </button>
          <button
            onClick={() => setView('board')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
              view === 'board' ? 'bg-[#F1EEFA] text-[#7C69C4]' : 'text-[#8B8E9B] hover:text-[#1E1F2A]'
            }`}
          >
            <IconBoard className="h-3.5 w-3.5" />
            Board
          </button>
        </div>
      </div>

      <div className="card-sm flex flex-wrap items-center gap-2">
        {select('severity', 'Severity', SEVERITIES)}
        {select('owasp', 'OWASP', options('owasp'))}
        {select('file', 'File', options('file'))}
        {select('route', 'Route', options('route'))}
        {select('classification', 'Classification', ['confirmed', 'likely', 'needs_manual_verification'])}
        {select('min_confidence', 'Min. confidence', ['0.5', '0.7', '0.9'])}
        {select('status', 'Status', STATUSES)}
        {activeFilterCount > 0 && (
          <button className="btn-soft ml-auto py-1.5 text-xs" onClick={() => setFilters(NO_FILTERS)}>
            Clear ({activeFilterCount})
          </button>
        )}
      </div>

      {filteredRows?.length === 0 && (
        <Empty title="No matching findings">
          Clear the active filters or search query, or run the project analysis first.
        </Empty>
      )}

      {filteredRows && filteredRows.length > 0 && view === 'board' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {BOARD_COLUMNS.map((col) => {
            const items = filteredRows.filter(col.match)
            const avgScore = items.length
              ? Math.round(items.reduce((acc, item) => acc + (item.score || 0), 0) / items.length)
              : 0
            return (
              <div key={col.key} className="flex flex-col gap-3">
                <div
                  className="rounded-[14px] px-4 py-3.5"
                  style={{ backgroundColor: col.headerBg }}
                >
                  <p className="text-sm font-bold text-[#1E1F2A]">{col.title}</p>
                  <p className="mt-0.5 tabular-nums text-xs font-medium" style={{ color: col.accent }}>
                    Avg score {avgScore} · {items.length} {items.length === 1 ? 'finding' : 'findings'}
                  </p>
                </div>

                {items.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-[#ECEEF5] bg-white/60 px-4 py-6 text-center text-xs text-[#8B8E9B]">
                    No items
                  </div>
                ) : (
                  items.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => onOpen(f.id)}
                      className="card-sm flex w-full cursor-pointer flex-col gap-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:ring-1 hover:ring-[#DDD8F0]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge severity={f.severity} />
                        <ScoreRing score={f.score} color={RING_COLORS[f.severity] ?? '#7C69C4'} />
                      </div>
                      <p className="text-[13.5px] leading-snug font-bold text-[#1E1F2A]">{f.title}</p>
                      <p className="truncate font-mono text-[11px] text-[#8B8E9B]" title={`${f.file}:${f.line}`}>
                        {f.file}:{f.line}
                      </p>
                      <div className="flex items-center justify-between gap-2 border-t border-[#ECEEF5] pt-2.5 text-[11px]">
                        <span className="truncate font-medium text-[#575A6B]">{f.owner || 'Unassigned'}</span>
                        <StatusPill status={f.status} />
                      </div>
                    </button>
                  ))
                )}
              </div>
            )
          })}
        </div>
      )}

      {filteredRows && filteredRows.length > 0 && view === 'list' && (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEEF5] bg-[#FAFBFD] text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">
                  <th className="py-3 pr-3 pl-6">Severity</th>
                  <th className="px-3 py-3">Finding</th>
                  <th className="px-3 py-3">Classification</th>
                  <th className="px-3 py-3">Risk Score</th>
                  <th className="px-3 py-3">Owner</th>
                  <th className="py-3 pr-6 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((f) => (
                  <tr
                    key={f.id}
                    onClick={() => onOpen(f.id)}
                    className="cursor-pointer border-b border-[#ECEEF5] transition-colors last:border-b-0 hover:bg-[#FAF9FE]"
                  >
                    <td className="py-3.5 pr-3 pl-6">
                      <Badge severity={f.severity} />
                    </td>
                    <td className="px-3 py-3.5">
                      <p className="font-semibold text-[#1E1F2A]">{f.title}</p>
                      <p className="mt-0.5 text-xs text-[#8B8E9B]">
                        <span className="font-mono">{f.file}:{f.line}</span>
                        {f.route ? ` · ${f.route}` : ''} · {f.owasp ?? 'not mapped'} · {f.cwe ?? 'no CWE'}
                      </p>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize whitespace-nowrap ${
                          f.needs_human_review
                            ? 'bg-[#FDF7E7] text-[#9C7519]'
                            : 'bg-[#F5F6FA] text-[#575A6B]'
                        }`}
                      >
                        {label(f.classification)} · <span className="ml-1 tabular-nums">{Math.round(f.confidence * 100)}%</span>
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <ScoreRing score={f.score} color={RING_COLORS[f.severity] ?? '#7C69C4'} />
                    </td>
                    <td className="px-3 py-3.5 text-[13px] text-[#575A6B]">{f.owner || '—'}</td>
                    <td className="py-3.5 pr-6 pl-3 text-right">
                      <StatusPill status={f.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export function FindingDetail({ id, demo = false, onOpen, onBack, onStatusChanged, onError }) {
  const [f, setF] = useState(null)

  useEffect(() => {
    api(`/api/findings/${id}`).then(setF).catch(onError)
  }, [id])

  if (!f) return <Empty>Loading finding details…</Empty>

  async function changeStatus(status) {
    if (!window.confirm(`Change status to "${label(status)}"? This is recorded in the audit log. No code is modified.`)) return
    try {
      await api(`/api/findings/${id}/status`, { method: 'PATCH', json: { status, confirmed_by_user: true } })
      setF({ ...f, status })
      onStatusChanged?.()
    } catch (e) {
      onError(e)
    }
  }

  const facts = [
    ['OWASP', f.owasp ?? 'Not mapped'],
    ['CWE', f.cwe ?? f.cwe_note],
    ['Classification', label(f.classification)],
    ['Confidence', `${Math.round(f.confidence * 100)}%`],
    ['Risk Score', `${f.score} / 100`],
    ['Factors', Object.entries(f.factors).map(([k, v]) => `${k} ${v}`).join(' · ')],
    ['Location', `${f.file}:${f.line}${f.route ? ` (${f.route})` : ''}`],
    ['Owner', f.owner || '—'],
    ['Fix within', f.target_timeframe || '—'],
  ]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className="btn-light" onClick={onBack}>
          <IconChevronLeft className="h-4 w-4" />
          Back to findings
        </button>
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-[#8B8E9B] uppercase">Status</span>
          <select
            className="input font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Finding status"
            disabled={demo}
            value={f.status}
            onChange={(e) => changeStatus(e.target.value)}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge severity={f.severity} />
              <StatusPill status={f.status} />
            </div>
            <h1 className="text-[22px] leading-snug font-bold text-[#1E1F2A]">{f.title}</h1>
          </div>
          <div className="flex items-center gap-2 rounded-[12px] bg-[#F6F7FB] px-4 py-2.5">
            <ScoreRing score={f.score} color={RING_COLORS[f.severity] ?? '#7C69C4'} />
            <span className="text-xs font-medium text-[#8B8E9B]">/ 100</span>
          </div>
        </div>

        {f.needs_human_review && (
          <div className="rounded-[12px] bg-[#FDF7E7] px-4 py-3 text-sm font-medium text-[#9C7519]">
            Needs manual verification. Do not treat this as a confirmed vulnerability until reviewed by a person.
          </div>
        )}

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="rounded-[12px] bg-[#F6F7FB] px-4 py-3">
              <dt className="text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">{k}</dt>
              <dd className="mt-1 break-words tabular-nums text-sm font-semibold text-[#1E1F2A]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#1E1F2A]">Why it was raised</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#575A6B]">{f.reasoning}</p>
        </div>

        <div className="space-y-3 border-t border-[#ECEEF5] pt-4">
          <h2 className="text-[16px] font-bold text-[#1E1F2A]">Evidence</h2>
          {f.evidence.map((e) => (
            <div key={e.id} className="space-y-1.5">
              <p className="tabular-nums text-xs text-[#8B8E9B]">
                <span className="font-semibold text-[#7C69C4] uppercase">{e.source}</span> ·{' '}
                <span className="font-mono">{e.file}:{e.line_start}</span> · {e.agent} · {e.created_at}
              </p>
              <pre className="code">{e.snippet}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="card space-y-4 text-sm">
        <h2 className="text-[16px] font-bold text-[#1E1F2A]">Remediation</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-[12px] bg-[#F6F7FB] p-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">Root cause</p>
            <p className="mt-1.5 leading-relaxed text-[#1E1F2A]">{f.root_cause}</p>
          </div>
          <div className="rounded-[12px] bg-[#EAF7F7]/65 p-4">
            <p className="text-[11px] font-semibold tracking-wider text-[#2B8382] uppercase">Recommended fix</p>
            <p className="mt-1.5 leading-relaxed text-[#1E1F2A]">{f.remediation}</p>
          </div>
        </div>

        {f.patch_example && (
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#8B8E9B] uppercase">Illustrative secure pattern</p>
            <pre className="code">{f.patch_example}</pre>
          </div>
        )}

        {f.ai_note && (
          <div className="rounded-[12px] bg-[#F1EEFA] p-4 text-[#1E1F2A]">
            <p className="text-[11px] font-semibold tracking-wider text-[#7C69C4] uppercase">
              AI commentary (inference, not evidence)
            </p>
            <p className="mt-1 leading-relaxed">{f.ai_note}</p>
          </div>
        )}

        <div className="border-t border-[#ECEEF5] pt-4">
          <h3 className="mb-3 text-[15px] font-bold text-[#1E1F2A]">Verification checklist</h3>
          <div className="space-y-2.5">
            {f.verification_checklist.map((c) => (
              <label key={c} className="flex cursor-pointer items-start gap-3 rounded-[10px] px-2 py-1.5 transition-colors hover:bg-[#F6F7FB]">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD0DF] accent-[#7C69C4]"
                />
                <span className="text-[#1E1F2A]">{c}</span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-[#8B8E9B]">Checklist ticks are a local scratchpad and are not saved.</p>
        </div>
      </section>

      {f.related?.length > 0 && (
        <section className="card space-y-3 text-sm">
          <h2 className="text-[16px] font-bold text-[#1E1F2A]">Related findings (same weakness type)</h2>
          <div className="divide-y divide-[#ECEEF5]">
            {f.related.map((r) => (
              <button
                key={r.id}
                onClick={() => onOpen?.(r.id)}
                className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 py-2.5 text-left transition-colors hover:bg-[#FAF9FE]"
              >
                <span className="flex items-center gap-2.5">
                  <Badge severity={r.severity} />
                  <span className="font-semibold text-[#1E1F2A]">{r.title}</span>
                </span>
                <span className="font-mono text-xs text-[#8B8E9B]">
                  {r.file}:{r.line}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
