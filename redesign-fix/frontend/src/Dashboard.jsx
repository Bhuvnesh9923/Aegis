import { useEffect, useState } from 'react'
import { api } from './api.js'
import {
  IconAlert,
  IconCheckCircle,
  IconClock,
  IconDownload,
  IconShield,
} from './icons.jsx'
import { Badge, Empty, ScoreRing, SEVERITIES } from './ui.jsx'

const OWASP_SHORT = {
  'A01:2021': 'A01',
  'A02:2021': 'A02',
  'A03:2021': 'A03',
  'A04:2021': 'A04',
  'A05:2021': 'A05',
  'A06:2021': 'A06',
  'A07:2021': 'A07',
  'A08:2021': 'A08',
  'A09:2021': 'A09',
  'A10:2021': 'A10',
}

const OWASP_NAMES = {
  'A01:2021': 'A01 Broken Access Control',
  'A02:2021': 'A02 Cryptographic Failures',
  'A03:2021': 'A03 Injection',
  'A04:2021': 'A04 Insecure Design',
  'A05:2021': 'A05 Security Misconfiguration',
  'A06:2021': 'A06 Vulnerable Components',
  'A07:2021': 'A07 Authentication Failures',
  'A08:2021': 'A08 Data Integrity Failures',
  'A09:2021': 'A09 Logging Failures',
  'A10:2021': 'A10 SSRF',
}

const DONUT_COLORS = {
  Critical: '#F3969A',
  High: '#F29E74',
  Medium: '#F0C65E',
  Low: '#63C2C1',
  Informational: '#D2D6E4',
}

const RING_COLORS = {
  Critical: '#F3969A',
  High: '#F29E74',
  Medium: '#7C69C4',
  Low: '#63C2C1',
  Informational: '#B4B9C9',
}

function KpiCard({ title, value, subtitle, pct, barColor, iconBg, iconColor, Icon }) {
  const safePct = Math.max(0, Math.min(100, Math.round(pct)))
  return (
    <div className="card flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="tabular-nums text-[28px] leading-none font-bold tracking-tight text-[#1E1F2A]">{value}</p>
          <p className="mt-2 text-[13px] font-medium text-[#8B8E9B]">{title}</p>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#A2A5B3]">{subtitle}</p>}
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px]"
          style={{ backgroundColor: iconBg, color: iconColor }}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#F1F2F7]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${safePct}%`, backgroundColor: barColor }}
          />
        </div>
        <span className="w-9 text-right tabular-nums text-xs font-semibold text-[#8B8E9B]">{safePct}%</span>
      </div>
    </div>
  )
}

function DonutChart({ counts, total }) {
  const [hovered, setHovered] = useState(null)
  const radius = 15.915
  let offsetUsed = 0

  const activeSlice = hovered ? { name: hovered, count: counts[hovered] ?? 0 } : null
  const activePct = activeSlice && total ? Math.round((activeSlice.count / total) * 100) : 0

  return (
    <div className="card flex h-full flex-col justify-between">
      <div>
        <h3 className="text-[16px] font-bold text-[#1E1F2A]">Severity distribution</h3>
        <p className="mt-0.5 text-xs text-[#8B8E9B]">Breakdown across {total} distinct findings</p>
      </div>

      <div className="my-5 flex items-center justify-center">
        <svg viewBox="0 0 42 42" className="h-48 w-48" role="img" aria-label="Severity distribution donut chart">
          <circle cx="21" cy="21" r={radius} fill="none" stroke="#F1F2F7" strokeWidth="5.8" />
          {SEVERITIES.map((s) => {
            const count = counts[s] ?? 0
            if (!total || count === 0) return null
            const share = (count / total) * 100
            const dashOffset = 25 - offsetUsed
            offsetUsed += share
            const isActive = hovered === s
            return (
              <circle
                key={s}
                cx="21"
                cy="21"
                r={radius}
                fill="none"
                stroke={DONUT_COLORS[s]}
                strokeWidth={isActive ? 7.1 : 5.8}
                strokeDasharray={`${Math.max(0, share - 0.8)} ${100 - Math.max(0, share - 0.8)}`}
                strokeDashoffset={dashOffset}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHovered(s)}
                onMouseLeave={() => setHovered(null)}
              />
            )
          })}
          <text x="21" y="20.6" textAnchor="middle" className="fill-[#1E1F2A] text-[7px] font-bold tabular-nums">
            {activeSlice ? activeSlice.count : total}
          </text>
          <text x="21" y="25.6" textAnchor="middle" className="fill-[#8B8E9B] text-[2.9px] font-medium">
            {activeSlice ? `${activeSlice.name} (${activePct}%)` : 'findings'}
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1">
        {SEVERITIES.map((s) => {
          const count = counts[s] ?? 0
          return (
            <button
              key={s}
              type="button"
              onMouseEnter={() => setHovered(s)}
              onMouseLeave={() => setHovered(null)}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-0.5 text-xs transition-colors ${
                hovered === s ? 'bg-[#F5F6FA] text-[#1E1F2A]' : 'text-[#575A6B]'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: DONUT_COLORS[s] }} />
              <span className="font-medium">{s}</span>
              <span className="tabular-nums font-semibold text-[#1E1F2A]">{count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function OwaspBarChart({ owasp }) {
  const [hovered, setHovered] = useState(null)
  const entries = Object.entries(owasp)
    .sort(([a], [b]) => {
      if (a === 'Not mapped') return 1
      if (b === 'Not mapped') return -1
      return a.localeCompare(b)
    })
    .map(([key, count]) => ({
      key,
      short: OWASP_SHORT[key] ?? 'Other',
      full: OWASP_NAMES[key] ?? key,
      count,
    }))

  const maxRaw = Math.max(1, ...entries.map((e) => e.count))
  const maxTick = Math.max(4, Math.ceil(maxRaw / 2) * 2)
  const ticks = [0, maxTick / 2, maxTick]

  const chartH = 190
  const chartW = 540
  const padL = 34
  const padR = 16
  const padT = 18
  const padB = 34
  const innerW = chartW - padL - padR
  const innerH = chartH - padT - padB
  const step = entries.length ? innerW / entries.length : innerW
  const barW = 12

  return (
    <div className="card flex h-full flex-col justify-between">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-[16px] font-bold text-[#1E1F2A]">OWASP Top 10:2021</h3>
          <p className="mt-0.5 text-xs text-[#8B8E9B]">Findings mapped by category</p>
        </div>
        {hovered ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1EEFA] px-3 py-1 text-xs font-semibold text-[#7C69C4]">
            <span>{hovered.full}</span>
            <span className="tabular-nums font-bold">· {hovered.count}</span>
          </span>
        ) : (
          <span className="text-xs font-medium text-[#8B8E9B]">Hover a bar for details</span>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-[#8B8E9B]">
          No OWASP categories mapped yet.
        </div>
      ) : (
        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="h-auto w-full min-w-[360px]"
            role="img"
            aria-label="OWASP Top 10:2021 vertical bar chart"
          >
            {ticks.map((t) => {
              const y = padT + innerH - (t / maxTick) * innerH
              return (
                <g key={t}>
                  <line x1={padL} x2={chartW - padR} y1={y} y2={y} stroke="#ECEEF5" strokeWidth="1" />
                  <text
                    x={padL - 10}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[#8B8E9B] text-[10px] font-medium tabular-nums"
                  >
                    {t}
                  </text>
                </g>
              )
            })}

            {entries.map((item, i) => {
              const cx = padL + step * i + step / 2
              const rawH = (item.count / maxTick) * innerH
              const h = Math.max(item.count > 0 ? 12 : 0, rawH)
              const y = padT + innerH - h
              const active = hovered?.key === item.key
              return (
                <g
                  key={item.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(item)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <rect x={cx - step / 2} y={padT} width={step} height={innerH + padB} fill="transparent" />
                  <rect
                    x={cx - barW / 2}
                    y={padT}
                    width={barW}
                    height={innerH}
                    rx={6}
                    fill="#F5F6FA"
                  />
                  {item.count > 0 && (
                    <rect
                      x={cx - barW / 2}
                      y={y}
                      width={barW}
                      height={h}
                      rx={6}
                      fill={active ? '#6450B2' : '#7C69C4'}
                      className="transition-all duration-150"
                    />
                  )}
                  <text
                    x={cx}
                    y={chartH - 12}
                    textAnchor="middle"
                    className={`text-[10.5px] font-semibold transition-colors ${active ? 'fill-[#7C69C4]' : 'fill-[#8B8E9B]'}`}
                  >
                    {item.short}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[#ECEEF5] pt-3 text-xs">
        <span className="text-[#8B8E9B]">
          Categories hit:{' '}
          <strong className="tabular-nums text-[#1E1F2A]">{entries.filter((e) => e.key !== 'Not mapped').length}</strong>
        </span>
        {entries.length > 0 && (
          <span className="text-[#8B8E9B]">
            Top risk:{' '}
            <strong className="text-[#1E1F2A]">
              {[...entries].sort((a, b) => b.count - a.count)[0].full}
            </strong>
          </span>
        )}
      </div>
    </div>
  )
}

export default function Dashboard({ project, projectName, onOpen, onViewAll, onStatsLoaded, onError }) {
  const [stats, setStats] = useState(null)
  const [inventory, setInventory] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      api(`/api/projects/${project}/stats`),
      api(`/api/projects/${project}/inventory`),
    ])
      .then(([s, inv]) => {
        if (cancelled) return
        setStats(s)
        setInventory(inv)
        onStatsLoaded?.(s)
      })
      .catch(onError)
    return () => {
      cancelled = true
    }
  }, [project])

  if (!stats || !inventory) return <Empty>Loading dashboard metrics…</Empty>

  const total = stats.total || 0
  const urgent = (stats.severity.Critical ?? 0) + (stats.severity.High ?? 0)
  const openPct = total ? (stats.open / total) * 100 : 0
  const urgentPct = total ? (urgent / total) * 100 : 0
  const resolvedPct = total ? (stats.resolved / total) * 100 : 0
  const reviewPct = stats.open ? (stats.needs_review / stats.open) * 100 : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] leading-tight font-bold tracking-tight text-[#1E1F2A]">
            {projectName ? `Overview — ${projectName}` : 'Overview'}
          </h1>
          <p className="mt-0.5 text-[13px] text-[#8B8E9B]">
            Security posture, OWASP distribution, and prioritized remediation queue
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a className="btn-light" href={`/api/projects/${project}/report.md`}>
            <IconDownload className="h-4 w-4 text-[#575A6B]" />
            Export report
          </a>
          <button className="btn" onClick={onViewAll}>
            View findings
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total findings"
          value={total}
          subtitle={`${stats.open} currently open`}
          pct={openPct}
          barColor="#7C69C4"
          iconBg="#F1EEFA"
          iconColor="#7C69C4"
          Icon={IconShield}
        />
        <KpiCard
          title="Critical & High"
          value={urgent}
          subtitle={`${stats.severity.Critical ?? 0} critical, ${stats.severity.High ?? 0} high`}
          pct={urgentPct}
          barColor="#F3969A"
          iconBg="#FDECEF"
          iconColor="#D95367"
          Icon={IconAlert}
        />
        <KpiCard
          title="Resolved"
          value={stats.resolved}
          subtitle="Fixed or false positive"
          pct={resolvedPct}
          barColor="#63C2C1"
          iconBg="#EAF7F7"
          iconColor="#2B8382"
          Icon={IconCheckCircle}
        />
        <KpiCard
          title="Need human review"
          value={stats.needs_review}
          subtitle="Ambiguous or low confidence"
          pct={reviewPct}
          barColor="#F0C65E"
          iconBg="#FDF7E7"
          iconColor="#C99B26"
          Icon={IconClock}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <DonutChart counts={stats.severity} total={total} />
        </div>
        <div className="xl:col-span-7">
          <OwaspBarChart owasp={stats.owasp} />
        </div>
      </div>

      <section className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-bold text-[#1E1F2A]">Remediation priority</h3>
            <p className="mt-0.5 text-xs text-[#8B8E9B]">Top open findings ranked by risk score</p>
          </div>
          <button className="btn-soft text-xs" onClick={onViewAll}>
            Open full backlog
          </button>
        </div>

        {stats.queue.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#8B8E9B]">No open findings remaining in the remediation queue.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEEF5] text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">
                  <th className="py-3 pr-3">#</th>
                  <th className="px-3 py-3">Severity</th>
                  <th className="px-3 py-3">Finding</th>
                  <th className="px-3 py-3">Risk Score</th>
                  <th className="px-3 py-3">Owner</th>
                  <th className="py-3 pl-3 text-right">Fix within</th>
                </tr>
              </thead>
              <tbody>
                {stats.queue.map((f, i) => (
                  <tr
                    key={f.id}
                    className="border-b border-[#ECEEF5] transition-colors last:border-b-0 hover:bg-[#FAF9FE]"
                  >
                    <td className="py-3.5 pr-3 tabular-nums text-xs font-medium text-[#8B8E9B]">{i + 1}</td>
                    <td className="px-3 py-3.5">
                      <Badge severity={f.severity} />
                    </td>
                    <td className="px-3 py-3.5">
                      <button
                        className="cursor-pointer text-left font-semibold text-[#1E1F2A] transition-colors hover:text-[#7C69C4]"
                        onClick={() => onOpen(f.id)}
                      >
                        {f.title}
                      </button>
                    </td>
                    <td className="px-3 py-3.5">
                      <ScoreRing score={f.score} color={RING_COLORS[f.severity] ?? '#7C69C4'} />
                    </td>
                    <td className="px-3 py-3.5 text-[13px] text-[#575A6B]">{f.owner}</td>
                    <td className="py-3.5 pl-3 text-right tabular-nums text-[13px] font-medium text-[#575A6B]">
                      {f.target_timeframe}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h3 className="mb-4 text-[16px] font-bold text-[#1E1F2A]">Project inventory</h3>
        <dl className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            ['Languages', inventory.languages],
            ['Frameworks', inventory.frameworks],
            ['Routes', inventory.routes.map((r) => `${r.method} ${r.path} (${r.auth})`)],
            ['Dependencies', inventory.dependencies.map((d) => `${d.name} ${d.version}`)],
            ['Configuration files', inventory.config_files],
            ['Authentication points', inventory.auth_points],
          ].map(([name, items]) => (
            <div key={name} className="rounded-[12px] bg-[#F6F7FB] p-4">
              <dt className="mb-2 text-[11px] font-semibold tracking-wider text-[#8B8E9B] uppercase">{name}</dt>
              <dd className="flex flex-wrap gap-1.5">
                {items.length ? (
                  items.map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg bg-white px-2.5 py-1 font-mono text-[11px] text-[#1E1F2A] ring-1 ring-[#ECEEF5]"
                    >
                      {item}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#8B8E9B]">None detected</span>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
