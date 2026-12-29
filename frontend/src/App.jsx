import { useEffect, useState } from 'react'
import { api } from './api.js'
import Chat from './Chat.jsx'
import { FindingDetail, FindingList } from './Findings.jsx'
import { Badge, Bars, Empty, label, SEVERITIES } from './ui.jsx'
import WebScan from './WebScan.jsx'

const OWASP = {
  'A01:2021': 'A01 Access control', 'A02:2021': 'A02 Cryptography', 'A03:2021': 'A03 Injection',
  'A04:2021': 'A04 Insecure design', 'A05:2021': 'A05 Misconfiguration', 'A06:2021': 'A06 Vulnerable components',
  'A07:2021': 'A07 Authentication', 'A08:2021': 'A08 Integrity', 'A09:2021': 'A09 Logging', 'A10:2021': 'A10 SSRF',
}
const TABS = ['Projects', 'Dashboard', 'Findings', 'Chat', 'Agent trace', 'Website review']

function Projects({ projects, current, onChoose, onCreated, onError }) {
  const [busy, setBusy] = useState('')

  async function create(path, body) {
    onError(null)
    try {
      setBusy('1 of 2: reading files and masking secrets…')
      const created = await api(path, { method: 'POST', body })
      setBusy('2 of 2: analysis, triage and remediation agents are running…')
      await api(`/api/projects/${created.id}/analyze`, { method: 'POST' })
      await onCreated(created.id)
    } catch (e) { onError(e) }
    setBusy('')
  }
  function upload(event) {
    const form = new FormData()
    for (const file of event.target.files) form.append('files', file)
    event.target.value = ''
    create('/api/projects', form)
  }

  return (
    <div className="space-y-3">
      <div className="card space-y-3">
        <h2 className="font-semibold">Review a project</h2>
        <p className="text-sm text-slate-600">Upload a ZIP, source files, manifests, Dockerfile, OpenAPI spec or SARIF/JSON scan results (5 MB limit). Use synthetic data only.</p>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" disabled={!!busy} onClick={() => create('/api/projects/sample')}>Load sample project</button>
          <input type="file" multiple disabled={!!busy} onChange={upload} className="btn-light" />
        </div>
        {busy && <p role="status" className="text-sm font-medium text-indigo-700">{busy}</p>}
      </div>
      {projects.map((p) => (
        <button key={p.id} onClick={() => onChoose(p.id)} className={`card flex w-full cursor-pointer justify-between text-left ${p.id === current ? 'border-indigo-600' : ''}`}>
          <span className="font-medium">{p.name}</span>
          <span className="text-xs text-slate-500">{p.created_at} · {p.analyzed ? 'analyzed' : 'not analyzed'}</span>
        </button>
      ))}
    </div>
  )
}

function Dashboard({ project, onOpen, onError }) {
  const [stats, setStats] = useState(null)
  const [inventory, setInventory] = useState(null)
  useEffect(() => {
    api(`/api/projects/${project}/stats`).then(setStats).catch(onError)
    api(`/api/projects/${project}/inventory`).then(setInventory).catch(onError)
  }, [project])
  if (!stats || !inventory) return <Empty>Loading…</Empty>

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Total findings', stats.total], ['Open', stats.open], ['Resolved', stats.resolved], ['Need human review', stats.needs_review]].map(([name, value]) => (
          <div key={name} className="card"><p className="text-sm text-slate-500">{name}</p><p className="text-3xl font-bold">{value}</p></div>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Bars title="Severity" data={SEVERITIES.map((s) => [s, stats.severity[s] ?? 0])} />
        <Bars title="OWASP Top 10:2021" data={Object.entries(stats.owasp).sort().map(([k, v]) => [OWASP[k] ?? k, v])} />
      </div>
      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">Remediation priority</h3>
          <a className="btn-light" href={`/api/projects/${project}/report.md`}>Export report (Markdown)</a>
        </div>
        {stats.queue.map((f, i) => (
          <button key={f.id} onClick={() => onOpen(f.id)} className="flex w-full cursor-pointer items-center gap-2 border-t border-slate-100 py-2 text-left text-sm hover:bg-slate-50">
            <span className="w-6 text-slate-500">{i + 1}</span><Badge severity={f.severity} />
            <span className="flex-1">{f.title}</span><span className="text-xs text-slate-500">{f.owner} · {f.target_timeframe}</span>
          </button>
        ))}
      </div>
      <div className="card text-sm">
        <h3 className="mb-2 text-base font-semibold">Project inventory</h3>
        <p><b>Languages:</b> {inventory.languages.join(', ') || 'none'} · <b>Frameworks:</b> {inventory.frameworks.join(', ') || 'none'}</p>
        <p><b>Routes:</b> {inventory.routes.map((r) => `${r.method} ${r.path} (${r.auth})`).join('; ') || 'none'}</p>
        <p><b>Dependencies:</b> {inventory.dependencies.map((d) => `${d.name} ${d.version}`).join(', ') || 'none'}</p>
        <p><b>Configuration files:</b> {inventory.config_files.join(', ') || 'none'}</p>
        <p><b>Authentication points:</b> {inventory.auth_points.join(', ') || 'none'}</p>
      </div>
    </div>
  )
}

function Trace({ project, onError }) {
  const [runs, setRuns] = useState([])
  useEffect(() => { api(`/api/projects/${project}/runs`).then(setRuns).catch(onError) }, [project])
  return (
    <div className="space-y-2">
      {runs.map((r) => (
        <div key={r.id} className="card text-sm">
          <p className="font-semibold">{label(r.agent)} <span className={r.status === 'failed' ? 'text-red-700' : 'text-emerald-700'}>· {r.status}</span></p>
          <p>Input: {r.input_summary}</p><p>Output: {r.output_summary}</p>
          {r.error && <p className="text-red-700">Error: {r.error}</p>}
          <p className="text-xs text-slate-500">{r.confidence != null && `Average confidence ${Math.round(r.confidence * 100)}% · `}{label(r.approval_state)} · {r.started_at}</p>
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState('Projects')
  const [projects, setProjects] = useState([])
  const [project, setProject] = useState(null)
  const [finding, setFinding] = useState(null)
  const [error, setError] = useState('')

  const onError = (e) => setError(e ? e.message : '')
  const refresh = () => api('/api/projects').then((list) => setProjects(list.reverse())).catch(onError)
  useEffect(() => { refresh() }, [])

  const go = (name) => { setTab(name); setFinding(null); setError('') }
  const open = (id) => { setFinding(id); setTab('Findings') }
  const choose = (id) => { setProject(id); go('Dashboard') }
  const needsProject = !project && !['Projects', 'Website review'].includes(tab)

  return (
    <div className="mx-auto max-w-5xl p-4">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-indigo-900">CyberShield Copilot</h1>
        <p className="text-sm text-slate-600">Defensive review assistant. Findings are suggestions that a person must verify.</p>
        <nav className="mt-3 flex flex-wrap gap-2">
          {TABS.map((t) => <button key={t} onClick={() => go(t)} className={tab === t ? 'btn' : 'btn-light'}>{t}</button>)}
        </nav>
      </header>
      {error && <div role="alert" className="mb-3 rounded-md bg-red-100 p-3 text-sm text-red-900">{error}</div>}
      {needsProject && <Empty>Choose or load a project on the Projects tab first.</Empty>}
      {tab === 'Projects' && <Projects projects={projects} current={project} onChoose={choose} onError={onError}
        onCreated={async (id) => { await refresh(); choose(id) }} />}
      {tab === 'Website review' && <WebScan onError={onError} />}
      {project && tab === 'Dashboard' && <Dashboard project={project} onOpen={open} onError={onError} />}
      {project && tab === 'Findings' && (finding
        ? <FindingDetail id={finding} onBack={() => setFinding(null)} onError={onError} />
        : <FindingList project={project} onOpen={setFinding} onError={onError} />)}
      {project && <div hidden={tab !== 'Chat'}><Chat key={project} project={project} onOpen={open} onError={onError} /></div>}
      {project && tab === 'Agent trace' && <Trace project={project} onError={onError} />}
    </div>
  )
}
