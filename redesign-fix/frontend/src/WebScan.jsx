import { useState } from 'react'
import { api } from './api.js'
import { IconDownload, IconGlobe } from './icons.jsx'
import { Badge, formatShortDate, label, STATUSES, StatusPill } from './ui.jsx'

export default function WebScan({ onError }) {
  const [url, setUrl] = useState('http://127.0.0.1:8081')
  const [authorized, setAuthorized] = useState(false)
  const [scan, setScan] = useState(null)
  const [busy, setBusy] = useState(false)

  async function run(event) {
    event.preventDefault()
    setBusy(true)
    onError(null)
    try {
      setScan(await api('/api/web-scans', { method: 'POST', json: { url, authorized } }))
    } catch (e) {
      onError(e)
    }
    setBusy(false)
  }

  async function mark(item, status) {
    if (!window.confirm(`Mark "${item.title}" as ${label(status)}?`)) return
    try {
      setScan(
        await api(`/api/web-scans/${scan.id}/items/${item.id}/status`, {
          method: 'PATCH',
          json: { status, confirmed_by_user: true },
        })
      )
    } catch (e) {
      onError(e)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">Website review</h1>
          <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
            Passive header, cookie, redirect, TLS, and robots.txt checks restricted to localhost.
          </p>
        </div>
        {scan && (
          <a className="btn-light" href={`/api/web-scans/${scan.id}/report.md`}>
            <IconDownload className="h-4 w-4 text-[#575A6B]" />
            Download report
          </a>
        )}
      </div>

      <form className="card space-y-4" onSubmit={run}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#EAF7F7] text-[#2B8382]">
            <IconGlobe className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#1E1F2A]">Target configuration</h2>
            <p className="mt-0.5 text-xs text-[#8B8E9B]">
              Only addresses on this computer (<span className="font-mono">localhost</span>, <span className="font-mono">127.0.0.1</span>, <span className="font-mono">::1</span>) are accepted.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            className="input min-w-[260px] flex-1 bg-[#F5F6FA] font-mono text-sm"
            aria-label="Website URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button className="btn px-5" disabled={busy || !authorized}>
            {busy ? 'Running passive checks…' : 'Run review'}
          </button>
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] bg-[#F6F7FB] px-3.5 py-2.5 text-sm text-[#1E1F2A]">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-[#7C69C4]"
            checked={authorized}
            onChange={(e) => setAuthorized(e.target.checked)}
          />
          I own this website or have written authorization to test it.
        </label>
      </form>

      {scan && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B8E9B]">
            <span>
              <strong className="tabular-nums text-[#1E1F2A]">{scan.items.length}</strong> observations recorded for{' '}
              <span className="font-mono text-[#1E1F2A]">{scan.url}</span>
            </span>
            <span className="tabular-nums">{formatShortDate(scan.created_at)}</span>
          </div>

          <p className="text-sm text-[#8B8E9B]">Agents: {(scan.agents ?? []).map((r) => `${label(r.agent)} (${r.status}: ${r.output_summary || r.error})`).join(' → ')}</p>
          {(scan.errors ?? []).map((e) => <p key={e} role="alert" className="rounded-[12px] bg-[#FDECEF] p-3 text-sm text-[#D95367]">{e}</p>)}
          {scan.items.map((i) => (
            <div key={i.id} className="card space-y-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge severity={i.severity} />
                    <StatusPill status={i.status} />
                    <span className="tabular-nums text-xs text-[#8B8E9B]">
                      {i.owasp} · confidence {Math.round(i.confidence * 100)}%
                    </span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#1E1F2A]">{i.title}</h3>
                  <p className="break-all font-mono text-xs text-[#8B8E9B]">
                    {i.url} · <span className="tabular-nums font-sans">{formatShortDate(i.timestamp)}</span>
                  </p>
                </div>

                <select
                  className="input text-xs font-semibold"
                  aria-label="Status"
                  value={i.status}
                  onChange={(e) => mark(i, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {label(s)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">Observed evidence</p>
                <pre className="code">{i.observed}</pre>
                {i.ai_note && <p className="mt-2 rounded-[12px] bg-[#F1EEFA] p-3 text-[13px]"><b>AI commentary (inference, not evidence):</b> {i.ai_note}</p>}
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-[12px] bg-[#F1EEFA] p-3.5">
                  <p className="text-[11px] font-semibold tracking-wider text-[#7C69C4] uppercase">Inference</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#1E1F2A]">{i.ai_inference}</p>
                </div>
                <div className="rounded-[12px] bg-[#EAF7F7]/70 p-3.5">
                  <p className="text-[11px] font-semibold tracking-wider text-[#2B8382] uppercase">Manual verification</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#1E1F2A]">{i.manual_verification}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
