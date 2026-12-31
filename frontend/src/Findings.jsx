import { useEffect, useState } from 'react'
import { api } from './api.js'
import { Badge, Empty, label, SEVERITIES, STATUSES } from './ui.jsx'

const NO_FILTERS = { severity: '', owasp: '', file: '', route: '', classification: '', min_confidence: '', status: '' }

export function FindingList({ project, onOpen, onError }) {
  const [all, setAll] = useState([])
  const [rows, setRows] = useState(null)
  const [filters, setFilters] = useState(NO_FILTERS)

  useEffect(() => { api(`/api/projects/${project}/findings`).then(setAll).catch(onError) }, [project])
  useEffect(() => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v))
    api(`/api/projects/${project}/findings?${query}`).then(setRows).catch(onError)
  }, [project, filters])

  const options = (key) => [...new Set(all.map((f) => f[key]).filter(Boolean))].sort()
  const select = (key, title, values) => (
    <select className="input" aria-label={title} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })}>
      <option value="">{title}: all</option>
      {values.map((v) => <option key={v} value={v}>{label(String(v))}</option>)}
    </select>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {select('severity', 'Severity', SEVERITIES)}
        {select('owasp', 'OWASP', options('owasp'))}
        {select('file', 'File', options('file'))}
        {select('route', 'Route', options('route'))}
        {select('classification', 'Classification', ['confirmed', 'likely', 'needs_manual_verification'])}
        {select('min_confidence', 'Min. confidence', ['0.5', '0.7', '0.9'])}
        {select('status', 'Status', STATUSES)}
        <button className="btn-light" onClick={() => setFilters(NO_FILTERS)}>Clear</button>
      </div>
      {rows?.length === 0 && <Empty>No findings match. Clear the filters, or run the analysis first.</Empty>}
      {rows?.map((f) => (
        <button key={f.id} onClick={() => onOpen(f.id)} className="card flex w-full cursor-pointer flex-wrap items-center gap-3 text-left hover:border-blue-500">
          <Badge severity={f.severity} />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{f.title}</span>
            <span className="block text-xs text-slate-500">{f.file}:{f.line} {f.route} · {f.owasp ?? 'not mapped'} · {f.cwe ?? 'no CWE'}</span>
          </span>
          <span className={`text-xs ${f.needs_human_review ? 'font-semibold text-amber-700' : 'text-slate-600'}`}>
            {label(f.classification)} ({Math.round(f.confidence * 100)}%)
          </span>
          <span className="w-24 text-right text-xs text-slate-600">{label(f.status)}</span>
        </button>
      ))}
    </div>
  )
}

export function FindingDetail({ id, demo, onOpen, onBack, onError }) {
  const [f, setF] = useState(null)
  useEffect(() => { api(`/api/findings/${id}`).then(setF).catch(onError) }, [id])
  if (!f) return <Empty>Loading finding…</Empty>

  async function changeStatus(status) {
    if (!window.confirm(`Change status to "${label(status)}"? This is recorded in the audit log. No code is modified.`)) return
    try {
      await api(`/api/findings/${id}/status`, { method: 'PATCH', json: { status, confirmed_by_user: true } })
      setF({ ...f, status })
    } catch (e) { onError(e) }
  }

  const facts = [
    ['OWASP', f.owasp ?? 'Not mapped'], ['CWE', f.cwe ?? f.cwe_note], ['Classification', label(f.classification)],
    ['Confidence', `${Math.round(f.confidence * 100)}%`], ['Score', `${f.score} / 100`],
    ['Factors', Object.entries(f.factors).map(([k, v]) => `${k} ${v}`).join(', ')],
    ['Location', `${f.file}:${f.line} ${f.route ?? ''}`], ['Owner', f.owner], ['Fix within', f.target_timeframe],
  ]
  return (
    <div className="space-y-3">
      <button className="btn-light" onClick={onBack}>← Back to findings</button>
      <div className="card space-y-3">
        <div className="flex flex-wrap items-center gap-3"><Badge severity={f.severity} /><h2 className="text-xl font-semibold">{f.title}</h2></div>
        {f.needs_human_review && <p className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">Needs manual verification. Do not treat this as a confirmed vulnerability.</p>}
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          {facts.map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-medium break-words">{v}</dd></div>)}
        </dl>
        <label className="block text-sm">Status{' '}
          <select className="input ml-2" disabled={demo} value={f.status} onChange={(e) => changeStatus(e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </label>
      </div>
      <div className="card space-y-2">
        <h3 className="font-semibold">Why it was raised</h3><p className="text-sm">{f.reasoning}</p>
        <h3 className="pt-2 font-semibold">Evidence</h3>
        {f.evidence.map((e) => (
          <div key={e.id}>
            <p className="mb-1 text-xs text-slate-500">{e.source} · {e.file}:{e.line_start} · {e.agent} · {e.created_at}</p>
            <pre className="code">{e.snippet}</pre>
          </div>
        ))}
      </div>
      <div className="card space-y-2 text-sm">
        <h3 className="text-base font-semibold">Remediation</h3>
        <p><b>Root cause:</b> {f.root_cause}</p>
        <p><b>Fix:</b> {f.remediation}</p>
        {f.patch_example && <pre className="code">{f.patch_example}</pre>}
        {f.ai_note && <p className="rounded-md bg-blue-50 p-3"><b>AI commentary (inference, not evidence):</b> {f.ai_note}</p>}
        <h3 className="pt-2 text-base font-semibold">Verification checklist</h3>
        {f.verification_checklist.map((c) => <label key={c} className="flex gap-2"><input type="checkbox" />{c}</label>)}
        <p className="text-xs text-slate-500">Checklist ticks are a scratchpad and are not saved.</p>
      </div>
      {f.related.length > 0 && (
        <div className="card text-sm">
          <h3 className="mb-2 text-base font-semibold">Related findings (same weakness type)</h3>
          {f.related.map((r) => (
            <button key={r.id} className="flex w-full cursor-pointer items-center gap-2 py-1 text-left hover:underline" onClick={() => onOpen(r.id)}>
              <Badge severity={r.severity} />{r.title} <span className="text-slate-500">{r.file}:{r.line}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
