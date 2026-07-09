/**
 * ReportsPage — comprehensive analytics and compliance reporting
 */
import { useState } from 'react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { Card, Btn, KpiCard, Badge } from '../components/ui'
import { formatDate } from '../lib/format'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { Download, FileText, TrendingUp, Users, UserCheck, HardHat } from 'lucide-react'

// ── Demo data ──────────────────────────────────────────────────────────────────

const DEMO_DAILY = Array.from({ length: 14 }, (_, i) => {
  const d = new Date(Date.now() - (13 - i) * 86400000)
  return {
    date: d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }),
    visitors: Math.floor(Math.random() * 15 + 1),
    contractors: Math.floor(Math.random() * 8 + 1),
  }
})

const DEMO_BY_TYPE = [
  { name: 'Business Meeting', count: 45, pct: 36 },
  { name: 'Interview', count: 28, pct: 22 },
  { name: 'Contractor', count: 31, pct: 25 },
  { name: 'Delivery', count: 15, pct: 12 },
  { name: 'Other', count: 7, pct: 5 },
]

const DEMO_CONTRACTOR_STATUS = [
  { name: 'Active', value: 4, color: '#16a34a' },
  { name: 'Pending', value: 2, color: '#d97706' },
  { name: 'Expiring', value: 1, color: '#ea580c' },
  { name: 'Suspended', value: 1, color: '#dc2626' },
]

const DEMO_TOP_HOSTS = [
  { name: 'Jordan Smith', total: 24, lastVisit: '2026-06-29T10:15:00Z' },
  { name: 'Priya Nair', total: 18, lastVisit: '2026-06-28T14:00:00Z' },
  { name: 'Marcus Lee', total: 13, lastVisit: '2026-06-27T09:30:00Z' },
  { name: 'Fatima Al-Hassan', total: 11, lastVisit: '2026-06-26T16:45:00Z' },
  { name: 'Chris Nguyen', total: 8, lastVisit: '2026-06-25T11:00:00Z' },
]

// ── Types ──────────────────────────────────────────────────────────────────────

type DateRange = 'today' | '7d' | '30d' | '90d'

const DATE_RANGE_LABELS: Record<DateRange, string> = {
  today: 'Today',
  '7d': '7 days',
  '30d': '30 days',
  '90d': '90 days',
}

// ── Subcomponents ──────────────────────────────────────────────────────────────

interface CustomLabelProps {
  cx?: number
  cy?: number
  midAngle?: number
  innerRadius?: number
  outerRadius?: number
  percent?: number
  name?: string
}

function CustomizedLabel({ cx = 0, cy = 0, midAngle = 0, innerRadius = 0, outerRadius = 0, percent = 0 }: CustomLabelProps) {
  const RADIAN = Math.PI / 180
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * RADIAN)
  const y = cy + radius * Math.sin(-midAngle * RADIAN)
  if ((percent ?? 0) < 0.08) return null
  return (
    <text
      x={x}
      y={y}
      fill="#fff"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
    >
      {`${((percent ?? 0) * 100).toFixed(0)}%`}
    </text>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  usePageTitle('Reports')
  const [range, setRange] = useState<DateRange>('30d')

  const totalVisits = DEMO_DAILY.reduce((s, d) => s + d.visitors + d.contractors, 0)
  const uniqueVisitors = Math.floor(totalVisits * 0.78)
  const avgDaily = Math.round((DEMO_DAILY.reduce((s, d) => s + d.visitors, 0) / DEMO_DAILY.length) * 10) / 10
  const contractorsInducted = 6
  const complianceScore = 87
  const expiringDocs = 3
  const overdueInductions = 2

  return (
    <div className="page">
      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Reports</h1>
          <p className="page-sub">Compliance and operational analytics</p>
        </div>
        <div className="page-actions">
          <Btn variant="ghost" icon={<Download size={15} />} size="sm">
            Export CSV
          </Btn>
          <Btn variant="ghost" icon={<FileText size={15} />} size="sm">
            Export PDF
          </Btn>
        </div>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* ── Date range tabs ── */}
        <div style={{ display: 'flex', gap: 6 }}>
          {(Object.keys(DATE_RANGE_LABELS) as DateRange[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`btn btn-sm ${range === r ? 'btn-primary' : 'btn-ghost'}`}
            >
              {DATE_RANGE_LABELS[r]}
            </button>
          ))}
        </div>

        {/* ── KPI row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
          <KpiCard
            label="Total Visits"
            value={totalVisits}
            icon={<TrendingUp size={18} />}
            color="blue"
            change={12}
            changeLabel="vs prev period"
          />
          <KpiCard
            label="Unique Visitors"
            value={uniqueVisitors}
            icon={<Users size={18} />}
            color="default"
            change={8}
            changeLabel="vs prev period"
          />
          <KpiCard
            label="Avg Daily Visitors"
            value={avgDaily}
            icon={<UserCheck size={18} />}
            color="green"
            change={-3}
            changeLabel="vs prev period"
          />
          <KpiCard
            label="Contractors Inducted"
            value={contractorsInducted}
            icon={<HardHat size={18} />}
            color="amber"
            changeLabel="this period"
          />
        </div>

        {/* ── Charts row 1 ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: 16 }}>
          {/* Area chart */}
          <Card>
            <div style={{ padding: '16px 20px 8px' }}>
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 16 }}>
                Visitor Activity
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={DEMO_DAILY} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1e3a5f" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1e3a5f" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorContractors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    interval={1}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                    iconType="circle"
                    iconSize={8}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="Visitors"
                    stroke="#1e3a5f"
                    strokeWidth={2}
                    fill="url(#colorVisitors)"
                  />
                  <Area
                    type="monotone"
                    dataKey="contractors"
                    name="Contractors"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fill="url(#colorContractors)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Bar chart — visit types */}
          <Card>
            <div style={{ padding: '16px 20px 8px' }}>
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 16 }}>
                Visit Types
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={DEMO_BY_TYPE}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    tickLine={false}
                    axisLine={false}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  />
                  <Bar dataKey="count" name="Visits" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* ── Charts row 2 ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 3fr', gap: 16 }}>
          {/* Donut — contractor status */}
          <Card>
            <div style={{ padding: '16px 20px' }}>
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 16 }}>
                Contractor Status
              </h2>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie
                    data={DEMO_CONTRACTOR_STATUS}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={72}
                    dataKey="value"
                    labelLine={false}
                    label={CustomizedLabel}
                  >
                    {DEMO_CONTRACTOR_STATUS.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      fontSize: 12,
                      borderRadius: 8,
                      border: '1px solid var(--border)',
                      background: 'var(--surface)',
                      color: 'var(--text)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Legend */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', marginTop: 8 }}>
                {DEMO_CONTRACTOR_STATUS.map((s) => (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-sub)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                    {s.name} ({s.value})
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Top hosts table */}
          <Card>
            <div style={{ padding: '16px 20px' }}>
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 12 }}>
                Top Hosts
              </h2>
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Host</th>
                      <th>Total Visits</th>
                      <th>Most Recent Visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DEMO_TOP_HOSTS.map((host, i) => (
                      <tr key={host.name}>
                        <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: 'var(--brand-muted, #dbeafe)',
                              color: 'var(--brand)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11,
                              fontWeight: 700,
                              flexShrink: 0,
                            }}
                          >
                            {host.name.split(' ').map((n) => n[0]).join('')}
                          </span>
                          <span style={{ fontWeight: 500 }}>{host.name}</span>
                          {i === 0 && (
                            <Badge variant="amber" showDot={false}>Top</Badge>
                          )}
                        </td>
                        <td>
                          <span style={{ fontWeight: 600, color: 'var(--text)' }}>{host.total}</span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                          {formatDate(host.lastVisit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>

        {/* ── Compliance section ── */}
        <Card>
          <div style={{ padding: '20px 24px' }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 20 }}>
              Compliance Overview
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24 }}>
              {/* Score gauge */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    background:
                      complianceScore >= 85
                        ? 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)'
                        : complianceScore >= 70
                        ? 'linear-gradient(135deg, #fef9c3 0%, #fde68a 100%)'
                        : 'linear-gradient(135deg, #fee2e2 0%, #fca5a5 100%)',
                    border: `3px solid ${complianceScore >= 85 ? '#16a34a' : complianceScore >= 70 ? '#d97706' : '#dc2626'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                  }}
                >
                  <span
                    style={{
                      fontSize: '1.625rem',
                      fontWeight: 800,
                      color: complianceScore >= 85 ? '#15803d' : complianceScore >= 70 ? '#b45309' : '#b91c1c',
                      lineHeight: 1,
                    }}
                  >
                    {complianceScore}%
                  </span>
                </div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-sub)' }}>
                  Compliance Score
                </span>
                <Badge variant={complianceScore >= 85 ? 'green' : complianceScore >= 70 ? 'amber' : 'red'}>
                  {complianceScore >= 85 ? 'Good' : complianceScore >= 70 ? 'Fair' : 'Needs Attention'}
                </Badge>
              </div>

              {/* Expiring docs */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    background: expiringDocs > 0 ? 'linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%)' : 'linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)',
                    border: `3px solid ${expiringDocs > 0 ? '#ea580c' : '#16a34a'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      fontSize: '1.625rem',
                      fontWeight: 800,
                      color: expiringDocs > 0 ? '#c2410c' : '#15803d',
                      lineHeight: 1,
                    }}
                  >
                    {expiringDocs}
                  </span>
                </div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-sub)' }}>
                  Expiring Documents
                </span>
                <Badge variant={expiringDocs > 0 ? 'orange' : 'green'}>
                  {expiringDocs > 0 ? 'Action needed' : 'All current'}
                </Badge>
              </div>

              {/* Overdue inductions */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    background: overdueInductions > 0 ? 'linear-gradient(135deg, #fee2e2 0%, #fca5a5 100%)' : 'linear-gradient(135deg, #f0fdf4 0%, #bbf7d0 100%)',
                    border: `3px solid ${overdueInductions > 0 ? '#dc2626' : '#16a34a'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      fontSize: '1.625rem',
                      fontWeight: 800,
                      color: overdueInductions > 0 ? '#b91c1c' : '#15803d',
                      lineHeight: 1,
                    }}
                  >
                    {overdueInductions}
                  </span>
                </div>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-sub)' }}>
                  Overdue Inductions
                </span>
                <Badge variant={overdueInductions > 0 ? 'red' : 'green'}>
                  {overdueInductions > 0 ? 'Overdue' : 'All complete'}
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
