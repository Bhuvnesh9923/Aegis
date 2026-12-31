import { useState } from 'react'
import { api } from './api.js'
import { Badge, label, STATUSES } from './ui.jsx'

export default function WebScan({ onError }) {
  const [url, setUrl] = useState('http://127.0.0.1:8081')
  const [authorized, setAuthorized] = useState(false)
  const [scan, setScan] = useState(null)
  const [busy, setBusy] = useState(false)

  async function run(event) {
    event.preventDefault()
    setBusy(true)
    onError(null)
    try { setScan(await api('/api/web-scans', { method: 'POST', json: { url, authorized } })) } catch (e) { onError(e) }
    setBusy(false)
  }
  async function mark(item, status) {
    if (!window.confirm(`Mark "${item.title}" as ${label(status)}?`)) return
    try { setScan(await api(`/api/web-scans/${scan.id}/items/${item.id}/status`, { method: 'PATCH', json: { status, confirmed_by_user: true } })) } catch (e) { onError(e) }
  }

  return (
    <div className="space-y-3">
      <form className="card space-y-3" onSubmit={run}>
        <p className="text-sm text-slate-600">Passive header, cookie, redirect and robots.txt checks. Only addresses on this computer are accepted.</p>
        <input className="input w-full" aria-label="Website URL" value={url} onChange={(e) => setUrl(e.target.value)} />
        <label className="flex gap-2 text-sm"><input type="checkbox" checked={authorized} onChange={(e) => setAuthorized(e.target.checked)} />
          I own this website or have written authorization to test it.</label>
        <button className="btn" disabled={busy || !authorized}>{busy ? 'Running passive checks…' : 'Run review'}</button>
      </form>
      {scan && <a className="btn-light inline-block" href={`/api/web-scans/${scan.id}/report.md`}>Download report</a>}
      {scan && <p className="text-sm text-slate-600">Agents: {scan.agents.map((a) => `${label(a.agent)} (${a.status}: ${a.output_summary || a.error})`).join(' → ')}</p>}
      {scan?.errors.map((e) => <p key={e} className="rounded-md bg-red-100 p-3 text-sm text-red-900">{e}</p>)}
      {scan?.items.map((i) => (
        <div key={i.id} className="card space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2"><Badge severity={i.severity} /><b>{i.title}</b>
            <span className="text-xs text-slate-500">{i.owasp} · confidence {Math.round(i.confidence * 100)}% · {i.timestamp}</span></div>
          <p className="text-xs break-all">{i.url}</p>
          <p className="font-medium">Observed</p><pre className="code">{i.observed}</pre>
          <p><b>Inference:</b> {i.ai_inference}</p>
          {i.ai_note && <p className="rounded-md bg-blue-50 p-3"><b>AI commentary (inference, not evidence):</b> {i.ai_note}</p>}
         <p><b>Verify:</b> {i.manual_verification}</p>
          <select className="input" aria-label="Status" value={i.status} onChange={(e) => mark(i, e.target.value)}>
            {STATUSES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
          </select>
        </div>
      ))}
    </div>
  )
}
