import { useEffect, useState } from 'react'
import { api } from './api.js'
import { APP_NAME, TAGLINE } from './brand.js'
import Chat from './Chat.jsx'
import Dashboard from './Dashboard.jsx'
import { FindingDetail, FindingList } from './Findings.jsx'
import { Empty, label } from './ui.jsx'
import WebScan from './WebScan.jsx'

const TABS = ['Projects', 'Dashboard', 'Findings', 'Chat', 'Agent trace', 'Website review']

function Projects({ projects, current, demo, onChoose, onCreated, onError }) {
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
          {!demo && <input type="file" multiple disabled={!!busy} onChange={upload} className="btn-light" />}
        </div>
        {busy && <p role="status" className="text-sm font-medium text-blue-700">{busy}</p>}
      </div>
      {projects.map((p) => (
        <button key={p.id} onClick={() => onChoose(p.id)} className={`card flex w-full cursor-pointer justify-between text-left ${p.id === current ? 'border-blue-600' : ''}`}>
          <span className="font-medium">{p.name}</span>
          <span className="text-xs text-slate-500">{p.created_at} · {p.analyzed ? 'analyzed' : 'not analyzed'}</span>
        </button>
      ))}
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
  const [demo, setDemo] = useState(false)

  const onError = (e) => setError(e ? e.message : '')
  const refresh = () => api('/api/projects').then((list) => setProjects(list.reverse())).catch(onError)
  useEffect(() => { refresh(); api('/health').then((h) => setDemo(h.demo)).catch(onError) }, [])

  const go = (name) => { setTab(name); setFinding(null); setError('') }
  const open = (id) => { setFinding(id); setTab('Findings') }
  const choose = (id) => { setProject(id); go('Dashboard') }
  const needsProject = !project && !['Projects', 'Website review'].includes(tab)

  const current = projects.find((p) => p.id === project)
  return (
    <div className="min-h-screen md:flex">
      <aside className="shrink-0 bg-slate-900 p-4 text-slate-300 md:sticky md:top-0 md:h-screen md:w-60">
        <div className="mb-6 flex items-center gap-3">
          <svg viewBox="0 0 24 24" className="h-9 w-9 fill-blue-500" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.400 9.400 8 11 4.600-1.600 8-6 8-11V5z" /><path d="m8 12 3 3 5-6" fill="none" stroke="white" strokeWidth="2" /></svg>
          <span className="text-lg font-bold text-white">{APP_NAME}</span>
        </div>
        <nav className="flex flex-wrap gap-1 md:flex-col">
          {TABS.filter((name) => !demo || name !== 'Website review').map((name) => <button key={name} onClick={() => go(name)}
            className={`cursor-pointer rounded-lg px-3 py-2 text-left text-sm font-medium ${tab === name ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 hover:text-white'}`}>{name}</button>)}
        </nav>
        <p className="mt-6 hidden text-xs text-slate-500 md:block">Runs locally. A person must verify every finding.</p>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-6 py-4">
          <div><h1 className="text-xl font-bold">{tab}</h1><p className="text-sm text-slate-500">{TAGLINE}</p></div>
          {current && <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-800">{current.name}</span>}
        </header>
        <div className="mx-auto max-w-6xl p-4 md:p-6">
      {demo && <p className="mb-3 rounded-md bg-amber-100 p-3 text-sm text-amber-900">Public demo: synthetic sample only, offline mode. Uploads, website review and status changes are disabled.</p>}
      {error && <div role="alert" className="mb-3 rounded-md bg-red-100 p-3 text-sm text-red-900">{error}</div>}
      {needsProject && <Empty>Choose or load a project on the Projects tab first.</Empty>}
      {tab === 'Projects' && <Projects projects={projects} current={project} demo={demo} onChoose={choose} onError={onError}
        onCreated={async (id) => { await refresh(); choose(id) }} />}
      {tab === 'Website review' && <WebScan onError={onError} />}
      {project && tab === 'Dashboard' && <Dashboard project={project} onOpen={open} onError={onError} />}
      {project && tab === 'Findings' && (finding
        ? <FindingDetail key={finding} id={finding} demo={demo} onOpen={setFinding} onBack={() => setFinding(null)} onError={onError} />
        : <FindingList project={project} onOpen={setFinding} onError={onError} />)}
      {project && <div hidden={tab !== 'Chat'}><Chat key={project} project={project} onOpen={open} onError={onError} /></div>}
      {project && tab === 'Agent trace' && <Trace project={project} onError={onError} />}
        </div>
      </main>
    </div>
  )
}
