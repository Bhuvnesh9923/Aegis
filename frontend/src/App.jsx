import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import { APP_NAME, TAGLINE } from './brand.js'
import Chat from './Chat.jsx'
import Dashboard from './Dashboard.jsx'
import { FindingDetail, FindingList } from './Findings.jsx'
import {
  BrandMark,
  IconActivity,
  IconAlert,
  IconBell,
  IconChevronRight,
  IconFolder,
  IconGlobe,
  IconGrid,
  IconHelp,
  IconMenu,
  IconPlus,
  IconSearch,
  IconShield,
  IconUpload,
  IconChat,
} from './icons.jsx'
import { Empty, formatShortDate, label } from './ui.jsx'
import WebScan from './WebScan.jsx'

const NAV_ITEMS = [
  { name: 'Projects', icon: IconFolder },
  { name: 'Dashboard', icon: IconGrid },
  { name: 'Findings', icon: IconAlert },
  { name: 'Chat', icon: IconChat },
  { name: 'Agent trace', icon: IconActivity },
  { name: 'Website review', icon: IconGlobe },
]

function Projects({ projects, current, demo, search, onChoose, onCreated, onError }) {
  const [busy, setBusy] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef(null)

  async function create(path, body) {
    onError(null)
    try {
      setBusy('1 of 2: Reading files and masking secrets…')
      const created = await api(path, { method: 'POST', body })
      setBusy('2 of 2: Analysis, triage, and remediation agents running…')
      await api(`/api/projects/${created.id}/analyze`, { method: 'POST' })
      await onCreated(created.id)
    } catch (e) {
      onError(e)
    }
    setBusy('')
  }

  function submitFiles(fileList) {
    if (!fileList || fileList.length === 0) return
    const form = new FormData()
    for (const file of fileList) form.append('files', file)
    create('/api/projects', form)
  }

  function onFileInput(event) {
    submitFiles(event.target.files)
    event.target.value = ''
  }

  function onDrop(event) {
    event.preventDefault()
    setDragging(false)
    if (busy) return
    submitFiles(event.dataTransfer.files)
  }

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = q ? projects.filter((p) => p.name.toLowerCase().includes(q)) : projects
    const copy = [...filtered]
    if (sortBy === 'oldest') {
      copy.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    } else if (sortBy === 'name') {
      copy.sort((a, b) => a.name.localeCompare(b.name))
    } else {
      copy.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }
    return copy
  }, [projects, search, sortBy])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">Projects</h1>
          <p className="mt-0.5 text-[13px] text-[#8B8E9B]">{TAGLINE}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            id="projects-sort"
            name="sort"
            className="input text-[#575A6B]"
            aria-label="Sort projects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort by : Newest</option>
            <option value="oldest">Sort by : Oldest</option>
            <option value="name">Sort by : Name</option>
          </select>
          <button className="btn" disabled={!!busy} onClick={() => create('/api/projects/sample')}>
            <IconPlus className="h-4 w-4" />
            Load sample project
          </button>
        </div>
      </div>

      {!demo && (
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#1E1F2A]">Review a project</h2>
            <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
              Upload a ZIP snapshot, source files, manifests, Dockerfile, OpenAPI spec, or SARIF/JSON scan results (5 MB limit). Synthetic data only.
            </p>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault()
            if (!busy) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !busy && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !busy) {
              e.preventDefault()
              fileInputRef.current?.click()
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-[14px] border-2 border-dashed px-6 py-9 text-center transition-all duration-150 ${
            dragging
              ? 'border-[#7C69C4] bg-[#F1EEFA]'
              : 'border-[#DDD8F0] bg-[#FAF9FE] hover:border-[#7C69C4] hover:bg-[#F5F2FC]'
          } ${busy ? 'cursor-wait opacity-75' : ''}`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F1EEFA] text-[#7C69C4]">
            <IconUpload className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-[#1E1F2A]">
            {busy ? busy : 'Drop your project archive or scan files here'}
          </p>
          <p className="mt-1 text-xs text-[#8B8E9B]">
            {busy ? 'Secrets are redacted in memory before storage.' : 'or click to browse — supports .zip, .py, .js, .yaml, .json, .sarif, Dockerfile'}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            disabled={!!busy}
            onChange={onFileInput}
            className="hidden"
          />
          {busy && (
            <div className="mt-4 h-1.5 w-64 overflow-hidden rounded-full bg-[#E6E2F5]" role="status">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-[#7C69C4]" />
            </div>
          )}
        </div>
      </section>
      )}
      {demo && busy && (
        <div className="card flex items-center gap-3 text-sm font-medium text-[#7C69C4]" role="status">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#E6E2F5]">
            <div className="h-full w-2/3 animate-pulse rounded-full bg-[#7C69C4]" />
          </div>
          {busy}
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#575A6B]">
            Saved Projects <span className="ml-1 tabular-nums text-[#8B8E9B]">({visibleProjects.length})</span>
          </h2>
        </div>

        {visibleProjects.length === 0 ? (
          <Empty title={projects.length === 0 ? 'No projects yet' : 'No matching projects'}>
            {projects.length === 0
              ? 'Click "Load sample project" or drop a ZIP archive above to run your first local security review.'
              : 'Try clearing the search filter to see all saved projects.'}
          </Empty>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleProjects.map((p) => {
              const active = p.id === current
              return (
                <button
                  key={p.id}
                  onClick={() => onChoose(p.id)}
                  className={`group flex cursor-pointer flex-col justify-between rounded-[16px] bg-white p-5 text-left transition-all duration-150 ${
                    active ? 'ring-2 ring-[#7C69C4]' : 'ring-1 ring-[#F0F1F6] hover:-translate-y-0.5 hover:ring-[#DDD8F0]'
                  }`}
                  style={{ boxShadow: active ? '0 8px 24px rgba(124, 105, 196, 0.12)' : '0 4px 20px rgba(30, 31, 42, 0.035)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] ${
                        p.analyzed ? 'bg-[#F1EEFA] text-[#7C69C4]' : 'bg-[#FDF7E7] text-[#C99B26]'
                      }`}
                    >
                      {p.analyzed ? <IconShield className="h-5 w-5" /> : <IconFolder className="h-5 w-5" />}
                    </div>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
                        p.analyzed ? 'bg-[#EAF7F7] text-[#2B8382]' : 'bg-[#FDF7E7] text-[#9C7519]'
                      }`}
                    >
                      {p.analyzed ? 'analyzed' : 'not analyzed'}
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="truncate text-[15px] font-bold text-[#1E1F2A] group-hover:text-[#7C69C4]" title={p.name}>
                      {p.name}
                    </p>
                    <p className="mt-1 tabular-nums text-xs text-[#8B8E9B]">{formatShortDate(p.created_at)}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

function Trace({ project, onError }) {
  const [runs, setRuns] = useState([])
  useEffect(() => {
    api(`/api/projects/${project}/runs`).then(setRuns).catch(onError)
  }, [project])

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">Agent trace</h1>
        <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
          Execution history, handoff summaries, confidence, and human approval state for the 4-agent pipeline.
        </p>
      </div>

      {runs.length === 0 ? (
        <Empty title="No agent runs recorded">Run an analysis on this project to inspect the pipeline trace.</Empty>
      ) : (
        <div className="relative space-y-4">
          {runs.map((r, idx) => {
            const failed = r.status === 'failed'
            const done = r.status === 'done'
            const statusStyle = failed
              ? 'bg-[#FDECEF] text-[#D95367]'
              : done
                ? 'bg-[#EAF7F7] text-[#2B8382]'
                : 'bg-[#F1EEFA] text-[#7C69C4]'
            const awaiting = r.approval_state === 'awaiting_human_review'
            const reviewed = r.approval_state === 'reviewed'
            const approvalStyle = awaiting
              ? 'bg-[#FDF7E7] text-[#9C7519]'
              : reviewed
                ? 'bg-[#EAF7F7] text-[#2B8382]'
                : 'bg-[#F5F6FA] text-[#6B6F80]'
            return (
              <div key={r.id} className="card flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#F1EEFA] text-sm font-bold text-[#7C69C4] tabular-nums">
                  {idx + 1}
                </div>
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-[15px] font-bold capitalize text-[#1E1F2A]">{label(r.agent)}</h2>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusStyle}`}>
                        {r.status}
                      </span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${approvalStyle}`}
                      >
                        {label(r.approval_state)}
                      </span>
                    </div>
                    <span className="tabular-nums text-xs text-[#8B8E9B]">{formatShortDate(r.started_at)}</span>
                  </div>

                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="rounded-[10px] bg-[#F5F6FA] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">Input</p>
                      <p className="mt-0.5 text-[13px] text-[#1E1F2A]">{r.input_summary}</p>
                    </div>
                    <div className="rounded-[10px] bg-[#F5F6FA] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">Output</p>
                      <p className="mt-0.5 text-[13px] text-[#1E1F2A]">{r.output_summary}</p>
                    </div>
                  </div>

                  {r.error && (
                    <div className="rounded-[10px] bg-[#FDECEF] px-3.5 py-2.5 text-xs font-medium text-[#D95367]">
                      Error: {r.error}
                    </div>
                  )}

                  {r.confidence != null && (
                    <div className="flex items-center gap-3 pt-0.5">
                      <span className="text-xs text-[#8B8E9B]">Average confidence</span>
                      <div className="h-[5px] w-32 overflow-hidden rounded-full bg-[#ECEEF5]">
                        <div className="h-full rounded-full bg-[#7C69C4]" style={{ width: `${Math.round(r.confidence * 100)}%` }} />
                      </div>
                      <span className="tabular-nums text-xs font-semibold text-[#1E1F2A]">{Math.round(r.confidence * 100)}%</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState('Projects')
  const [projects, setProjects] = useState([])
  const [project, setProject] = useState(null)
  const [finding, setFinding] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [summary, setSummary] = useState({ open: 0, needs_review: 0 })
  const [reviewItems, setReviewItems] = useState([])
  const [presetClassification, setPresetClassification] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showBell, setShowBell] = useState(false)
  const [demo, setDemo] = useState(false)
  const [health, setHealth] = useState(null)

  const onError = (e) => setError(e ? e.message : '')
  const refreshProjects = useCallback(
    () => api('/api/projects').then((list) => setProjects([...list].reverse())).catch(onError),
    []
  )
  const refreshSummary = useCallback(
    (id) => {
      if (!id) {
        setSummary({ open: 0, needs_review: 0 })
        setReviewItems([])
        return
      }
      Promise.all([
        api(`/api/projects/${id}/stats`),
        api(`/api/projects/${id}/findings?classification=needs_manual_verification`),
      ])
        .then(([s, items]) => {
          setSummary({ open: s.open ?? 0, needs_review: s.needs_review ?? 0 })
          setReviewItems(items.filter((f) => f.status !== 'fixed' && f.status !== 'false_positive'))
        })
        .catch(() => {})
    },
    []
  )

  useEffect(() => {
    refreshProjects()
    api('/health')
      .then((h) => {
        setHealth(h)
        setDemo(Boolean(h.demo))
      })
      .catch(onError)
  }, [refreshProjects])

  useEffect(() => {
    refreshSummary(project)
  }, [project, refreshSummary])

  const go = (name, options = {}) => {
    setTab(name)
    setFinding(null)
    setError('')
    setMobileNavOpen(false)
    setShowBell(false)
    setShowHelp(false)
    setPresetClassification(name === 'Findings' ? (options.classification ?? '') : '')
  }
  const openFinding = (id) => {
    setFinding(id)
    setTab('Findings')
    setMobileNavOpen(false)
    setShowBell(false)
    setShowHelp(false)
  }
  const chooseProject = (id) => {
    setProject(id)
    go('Dashboard')
  }

  const needsProject = !project && !['Projects', 'Website review'].includes(tab)
  const current = projects.find((p) => p.id === project)
  const searchActive = tab === 'Projects' || (project && (tab === 'Dashboard' || (tab === 'Findings' && !finding)))

  function handleGlobalSearchKey(e) {
    if (e.key === 'Enter' && search.trim() && project && tab === 'Dashboard') {
      go('Findings')
    }
    if (e.key === 'Escape') {
      setSearch('')
    }
  }

  return (
    <div className="flex min-h-screen bg-[#F6F7FB] text-[#1E1F2A]">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#1E1F2A]/20 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[240px] shrink-0 flex-col border-r border-[#ECEEF5] bg-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2.5 px-5">
          <button
            className="cursor-pointer rounded-lg p-1.5 text-[#8B8E9B] hover:bg-[#F5F6FA] hover:text-[#1E1F2A] lg:hidden"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
          >
            <IconMenu />
          </button>
          <BrandMark className="h-8 w-8 shrink-0" />
          <span className="text-[19px] font-bold tracking-tight text-[#1E1F2A]">{APP_NAME}</span>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3.5 py-4" aria-label="Main navigation">
          {NAV_ITEMS.filter(({ name }) => !demo || name !== 'Website review').map(({ name, icon: Icon }) => {
            const active = tab === name
            return (
              <button
                key={name}
                onClick={() => go(name)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-left text-[14px] transition-colors duration-150 ${
                  active
                    ? 'bg-[#F1EEFA] font-semibold text-[#7C69C4]'
                    : 'font-medium text-[#575A6B] hover:bg-[#F5F6FA] hover:text-[#1E1F2A]'
                }`}
              >
                <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#7C69C4]' : 'text-[#8B8E9B]'}`} />
                <span className="flex-1 truncate">{name}</span>
                {name === 'Findings' && summary.open > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#F3969A] px-1.5 tabular-nums text-[11px] font-bold text-white">
                    {summary.open}
                  </span>
                )}
                {active && name !== 'Findings' && <IconChevronRight className="h-4 w-4 text-[#7C69C4]/70" />}
              </button>
            )
          })}
        </nav>

        <div className="border-t border-[#ECEEF5] p-5">
          <div className="rounded-[12px] bg-[#F6F7FB] p-3.5">
            <p className="text-[11px] font-semibold text-[#1E1F2A]">Local-first & defensive</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#8B8E9B]">
              Runs locally. A person must verify every finding.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#ECEEF5] bg-white px-4 sm:px-7">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              className="cursor-pointer rounded-lg p-1.5 text-[#8B8E9B] hover:bg-[#F5F6FA] hover:text-[#1E1F2A] lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <IconMenu />
            </button>
            {searchActive && (
              <div className="relative w-full max-w-sm">
                <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8B8E9B]" />
                <input
                  id="global-search"
                  name="search"
                  className="w-full rounded-[10px] border border-transparent bg-[#F5F6FA] py-2 pr-8 pl-10 text-sm text-[#1E1F2A] placeholder-[#8B8E9B] transition-all outline-none focus:border-[#7C69C4] focus:bg-white focus:ring-3 focus:ring-[#7C69C4]/15"
                  placeholder={
                    tab === 'Projects'
                      ? 'Search projects…'
                      : tab === 'Dashboard'
                        ? 'Search findings (press Enter)…'
                        : 'Search findings, files, routes…'
                  }
                  aria-label="Global search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleGlobalSearchKey}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded px-1 text-xs font-bold text-[#8B8E9B] hover:text-[#1E1F2A]"
                  >
                    ×
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="relative flex shrink-0 items-center gap-2">
            <button
              onClick={() => {
                setShowHelp((v) => !v)
                setShowBell(false)
              }}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
                showHelp ? 'bg-[#F1EEFA] text-[#7C69C4]' : 'text-[#8B8E9B] hover:bg-[#F5F6FA] hover:text-[#1E1F2A]'
              }`}
              title="About Aegis and runtime status"
              aria-label="About Aegis"
              aria-expanded={showHelp}
            >
              <IconHelp />
            </button>

            {project && (
              <button
                onClick={() => {
                  setShowBell((v) => !v)
                  setShowHelp(false)
                }}
                className={`relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${
                  showBell ? 'bg-[#F1EEFA] text-[#7C69C4]' : 'text-[#8B8E9B] hover:bg-[#F5F6FA] hover:text-[#1E1F2A]'
                }`}
                title={reviewItems.length ? `${reviewItems.length} finding(s) need human review` : 'No items need review'}
                aria-label="Review notifications"
                aria-expanded={showBell}
              >
                <IconBell />
                {reviewItems.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F3969A] ring-2 ring-white" />
                )}
              </button>
            )}

            <div className="mx-1 hidden h-6 w-px bg-[#ECEEF5] sm:block" />

            {current ? (
              <button
                onClick={() => go('Dashboard')}
                className="flex cursor-pointer items-center gap-2.5 rounded-full bg-[#F1EEFA] py-1 pr-3.5 pl-1.5 text-left transition-colors hover:bg-[#E7E1F7]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7C69C4] text-xs font-bold text-white">
                  {current.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden max-w-[160px] sm:block">
                  <span className="block truncate text-xs font-semibold text-[#1E1F2A]">{current.name}</span>
                  <span className="block text-[10px] font-medium text-[#7C69C4]">Active project</span>
                </span>
              </button>
            ) : (
              <button
                onClick={() => go('Projects')}
                className="hidden cursor-pointer items-center gap-2 rounded-full bg-[#F5F6FA] px-3.5 py-1.5 text-xs font-semibold text-[#575A6B] hover:bg-[#ECEEF5] sm:flex"
              >
                No project selected
              </button>
            )}

            {showBell && project && (
              <div
                className="absolute top-12 right-0 z-30 w-80 rounded-[14px] border border-[#ECEEF5] bg-white p-4 text-xs text-[#575A6B]"
                style={{ boxShadow: '0 10px 30px rgba(30, 31, 42, 0.1)' }}
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="font-bold text-[#1E1F2A]">Needs manual verification</p>
                  <span className="rounded-full bg-[#FDF7E7] px-2 py-0.5 tabular-nums text-[11px] font-semibold text-[#9C7519]">
                    {reviewItems.length}
                  </span>
                </div>
                {reviewItems.length === 0 ? (
                  <p className="py-3 text-[#8B8E9B]">All open findings have been reviewed.</p>
                ) : (
                  <div className="max-h-60 divide-y divide-[#ECEEF5] overflow-y-auto">
                    {reviewItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => openFinding(item.id)}
                        className="flex w-full cursor-pointer flex-col gap-0.5 py-2.5 text-left transition-colors hover:bg-[#FAF9FE]"
                      >
                        <span className="font-semibold text-[#1E1F2A]">{item.title}</span>
                        <span className="tabular-nums text-[11px] text-[#8B8E9B]">
                          {item.file}:{item.line} · {Math.round(item.confidence * 100)}% confidence
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex items-center justify-between border-t border-[#ECEEF5] pt-2.5">
                  <button
                    className="cursor-pointer font-semibold text-[#7C69C4] hover:underline"
                    onClick={() => go('Findings', { classification: 'needs_manual_verification' })}
                  >
                    Filter in Findings
                  </button>
                  <button className="cursor-pointer font-medium text-[#8B8E9B] hover:text-[#1E1F2A]" onClick={() => setShowBell(false)}>
                    Close
                  </button>
                </div>
              </div>
            )}

            {showHelp && (
              <div
                className="absolute top-12 right-0 z-30 w-76 rounded-[14px] border border-[#ECEEF5] bg-white p-4 text-xs text-[#575A6B]"
                style={{ boxShadow: '0 10px 30px rgba(30, 31, 42, 0.1)' }}
              >
                <p className="font-bold text-[#1E1F2A]">About {APP_NAME}</p>
                <p className="mt-1 leading-relaxed">
                  Local, defensive OWASP review assistant. Uploaded code is never executed, secrets are masked before storage, and website checks stay restricted to localhost.
                </p>
                {health && (
                  <div className="mt-3 space-y-1 rounded-[10px] bg-[#F6F7FB] p-2.5 tabular-nums text-[11px]">
                    <p className="flex justify-between">
                      <span className="text-[#8B8E9B]">Backend status</span>
                      <span className="font-semibold text-[#2B8382]">{health.ok ? 'Online' : 'Offline'}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-[#8B8E9B]">AI mode</span>
                      <span className="font-semibold text-[#1E1F2A]">{health.llm_mode}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-[#8B8E9B]">Mode</span>
                      <span className="font-semibold text-[#1E1F2A]">{health.demo ? 'Public demo (read-only)' : 'Local'}</span>
                    </p>
                  </div>
                )}
                <button className="mt-3 cursor-pointer font-semibold text-[#7C69C4] hover:underline" onClick={() => setShowHelp(false)}>
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 p-4 sm:p-7">
          {demo && (
            <div className="mb-5 rounded-[12px] bg-[#FDF7E7] px-4 py-3 text-sm font-medium text-[#9C7519]">
              Public demo: synthetic sample only, offline mode. Uploads, website review, and status changes are disabled.
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-[12px] bg-[#FDECEF] px-4 py-3 text-sm font-medium text-[#D95367]"
            >
              <span>{error}</span>
              <button className="cursor-pointer text-xs font-bold underline" onClick={() => setError('')}>
                Dismiss
              </button>
            </div>
          )}

          {needsProject && (
            <Empty title="Choose a project first">
              Select or load a project on the Projects tab to view its dashboard, findings, grounded chat, and agent trace.
              <div className="mt-4">
                <button className="btn" onClick={() => go('Projects')}>Go to Projects</button>
              </div>
            </Empty>
          )}

          {tab === 'Projects' && (
            <Projects
              projects={projects}
              current={project}
              demo={demo}
              search={search}
              onChoose={chooseProject}
              onError={onError}
              onCreated={async (id) => {
                await refreshProjects()
                chooseProject(id)
              }}
            />
          )}

          {tab === 'Website review' && !demo && <WebScan onError={onError} />}

          {project && tab === 'Dashboard' && (
            <Dashboard
              project={project}
              projectName={current?.name}
              onOpen={openFinding}
              onViewAll={() => go('Findings')}
              onStatsLoaded={(s) => setSummary({ open: s.open ?? 0, needs_review: s.needs_review ?? 0 })}
              onError={onError}
            />
          )}

          {project && tab === 'Findings' && (
            finding ? (
              <FindingDetail
                key={finding}
                id={finding}
                demo={demo}
                onOpen={setFinding}
                onBack={() => setFinding(null)}
                onStatusChanged={() => refreshSummary(project)}
                onError={onError}
              />
            ) : (
              <FindingList
                project={project}
                search={search}
                initialClassification={presetClassification}
                onOpen={setFinding}
                onError={onError}
              />
            )
          )}

          {project && (
            <div hidden={tab !== 'Chat'}>
              <Chat key={project} project={project} onOpen={openFinding} onError={onError} />
            </div>
          )}

          {project && tab === 'Agent trace' && <Trace project={project} onError={onError} />}
        </main>
      </div>
    </div>
  )
}
