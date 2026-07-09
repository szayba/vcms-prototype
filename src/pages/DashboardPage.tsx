/**
 * DashboardPage — full analytics dashboard.
 * KPI row → Visitor Activity chart + Recent Activity feed → Upcoming Visits table.
 */
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  Users,
  HardHat,
  GraduationCap,
  FileText,
  AlertTriangle,
  TrendingUp,
  UserPlus,
  Clock,
  CheckCircle2,
  XCircle,
  Upload,
  CalendarDays,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { KpiCard, Badge, Card, EmptyState, Btn } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { formatRelative } from '../lib/format'

// ─── Types ─────────────────────────────────────────────────────────────────────

interface DashboardKpis {
  active_visitors: number
  contractors_on_site: number
  pending_approvals: number
  docs_for_review: number
  compliance_score: number
}

interface ChartPoint {
  date: string
  visitors: number
  contractors: number
}

interface ActivityEvent {
  id: string
  type:
    | 'check_in'
    | 'check_out'
    | 'contractor_approved'
    | 'contractor_rejected'
    | 'document_uploaded'
    | 'invitation_sent'
  actor: string
  subject: string
  timestamp: string
}

interface UpcomingVisit {
  id: string
  visitor_name: string
  host_name: string
  purpose: string
  expected_at: string
  status: 'confirmed' | 'pending' | 'cancelled'
}

interface DashboardData {
  kpis: DashboardKpis
  chart_data: ChartPoint[]
  activity: ActivityEvent[]
  upcoming_visits: UpcomingVisit[]
}

// ─── Demo data ─────────────────────────────────────────────────────────────────

function buildDemoChartData(): ChartPoint[] {
  const points: ChartPoint[] = []
  const now = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    points.push({
      date: d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }),
      visitors: Math.floor(Math.random() * 15),
      contractors: Math.floor(Math.random() * 8),
    })
  }
  return points
}

const DEMO_DATA: DashboardData = {
  kpis: {
    active_visitors: 3,
    contractors_on_site: 7,
    pending_approvals: 2,
    docs_for_review: 5,
    compliance_score: 78,
  },
  chart_data: buildDemoChartData(),
  activity: [
    {
      id: 'a1',
      type: 'check_in',
      actor: 'Reception',
      subject: 'Alice Nguyen',
      timestamp: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
    },
    {
      id: 'a2',
      type: 'contractor_approved',
      actor: 'Jordan Smith',
      subject: 'Pacific Electrical Pty Ltd',
      timestamp: new Date(Date.now() - 22 * 60 * 1000).toISOString(),
    },
    {
      id: 'a3',
      type: 'document_uploaded',
      actor: 'Blue Sky Plumbing',
      subject: 'Public Liability Insurance',
      timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    },
    {
      id: 'a4',
      type: 'check_out',
      actor: 'Kiosk',
      subject: 'Marcus Webb',
      timestamp: new Date(Date.now() - 70 * 60 * 1000).toISOString(),
    },
    {
      id: 'a5',
      type: 'invitation_sent',
      actor: 'Priya Sharma',
      subject: 'TfNSW Board Delegation (3 visitors)',
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a6',
      type: 'contractor_rejected',
      actor: 'Jordan Smith',
      subject: 'Apex Scaffolding — expired WHS docs',
      timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a7',
      type: 'check_in',
      actor: 'Reception',
      subject: 'Oliver Chen',
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'a8',
      type: 'document_uploaded',
      actor: 'Pacific Electrical Pty Ltd',
      subject: 'Workers Compensation Certificate',
      timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
  ],
  upcoming_visits: [
    {
      id: 'v1',
      visitor_name: 'Sarah Mitchell',
      host_name: 'Priya Sharma',
      purpose: 'Project Kickoff Meeting',
      expected_at: new Date(Date.now() + 1.5 * 60 * 60 * 1000).toISOString(),
      status: 'confirmed',
    },
    {
      id: 'v2',
      visitor_name: 'TfNSW Board Delegation (3)',
      host_name: 'Jordan Smith',
      purpose: 'Quarterly Review',
      expected_at: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
      status: 'confirmed',
    },
    {
      id: 'v3',
      visitor_name: 'Raj Patel',
      host_name: 'Marcus Webb',
      purpose: 'Site Inspection',
      expected_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
    },
    {
      id: 'v4',
      visitor_name: 'Emma Thornton',
      host_name: 'Alice Nguyen',
      purpose: 'Compliance Audit',
      expected_at: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(),
      status: 'confirmed',
    },
    {
      id: 'v5',
      visitor_name: 'David Ko',
      host_name: 'Priya Sharma',
      purpose: 'Vendor Demo',
      expected_at: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
      status: 'pending',
    },
  ],
}

// ─── Activity icon / label helpers ─────────────────────────────────────────────

function activityIcon(type: ActivityEvent['type']) {
  const style = { flexShrink: 0 }
  switch (type) {
    case 'check_in':
      return <CheckCircle2 size={15} color="var(--green, #16a34a)" style={style} />
    case 'check_out':
      return <XCircle size={15} color="var(--text-muted, #94a3b8)" style={style} />
    case 'contractor_approved':
      return <CheckCircle2 size={15} color="var(--brand, #2563eb)" style={style} />
    case 'contractor_rejected':
      return <AlertTriangle size={15} color="var(--red, #dc2626)" style={style} />
    case 'document_uploaded':
      return <Upload size={15} color="var(--amber, #d97706)" style={style} />
    case 'invitation_sent':
      return <UserPlus size={15} color="var(--brand, #2563eb)" style={style} />
    default:
      return <Clock size={15} color="var(--text-muted, #94a3b8)" style={style} />
  }
}

function activityLabel(event: ActivityEvent): string {
  switch (event.type) {
    case 'check_in':
      return `${event.subject} checked in`
    case 'check_out':
      return `${event.subject} checked out`
    case 'contractor_approved':
      return `${event.subject} approved`
    case 'contractor_rejected':
      return `${event.subject} rejected`
    case 'document_uploaded':
      return `${event.subject} uploaded`
    case 'invitation_sent':
      return `Invitation sent — ${event.subject}`
    default:
      return event.subject
  }
}

// ─── Visit status badge variant ────────────────────────────────────────────────

function visitStatusVariant(status: UpcomingVisit['status']) {
  switch (status) {
    case 'confirmed':
      return 'green' as const
    case 'pending':
      return 'amber' as const
    case 'cancelled':
      return 'red' as const
    default:
      return 'ghost' as const
  }
}

// ─── Compliance score ring (SVG) ──────────────────────────────────────────────

function ComplianceRing({ score }: { score: number }) {
  const r = 34
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? '#16a34a' : score >= 60 ? '#d97706' : '#dc2626'

  return (
    <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
      <svg width={88} height={88} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={44} cy={44} r={r} fill="none" stroke="var(--border, #e2e8f0)" strokeWidth={7} />
        <circle
          cx={44}
          cy={44}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={7}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: '1.1875rem', fontWeight: 700, color, lineHeight: 1 }}>
          {score}%
        </span>
        <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', marginTop: 2 }}>
          compliance
        </span>
      </div>
    </div>
  )
}

// ─── Skeleton helpers ──────────────────────────────────────────────────────────

function KpiSkeleton() {
  return (
    <div className="kpi-card">
      <div className="skeleton" style={{ height: 32, width: 32, borderRadius: 8, marginBottom: 12 }} />
      <div className="skeleton" style={{ height: 10, width: '60%', marginBottom: 10, borderRadius: 4 }} />
      <div className="skeleton" style={{ height: 28, width: '45%', borderRadius: 4 }} />
    </div>
  )
}

// ─── Component ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  usePageTitle('Dashboard')
  const navigate = useNavigate()
  const { user } = useAuth()

  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<DashboardData>('/api/v1/reports/dashboard')
      .then((d) => setData(d))
      .catch(() => setData(DEMO_DATA))
      .finally(() => setLoading(false))
  }, [])

  const kpis = data?.kpis ?? DEMO_DATA.kpis
  const chartData = data?.chart_data ?? DEMO_DATA.chart_data
  const activity = data?.activity ?? DEMO_DATA.activity
  const upcomingVisits = data?.upcoming_visits ?? DEMO_DATA.upcoming_visits

  // Stagger for KPI cards
  const kpiVariants = {
    hidden: { opacity: 0, y: 12 },
    show: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { duration: 0.25, delay: i * 0.08, ease: [0.4, 0, 0.2, 1] as [number,number,number,number] },
    }),
  }

  return (
    <div className="page">
      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Dashboard</h1>
          <p className="page-sub">
            {new Date().toLocaleDateString('en-AU', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}{' '}
            · {user?.org_name ?? 'Transport for NSW'}
          </p>
        </div>
        <div className="page-actions">
          <Btn
            variant="ghost"
            size="sm"
            icon={<CalendarDays size={14} />}
            onClick={() => navigate('/reports')}
          >
            Reports
          </Btn>
          <Btn
            variant="primary"
            size="sm"
            icon={<UserPlus size={14} />}
            onClick={() => navigate('/visitors?action=invite')}
          >
            Invite Visitor
          </Btn>
        </div>
      </div>

      <div className="page-body">
        {/* ── KPI row ──────────────────────────────────────────────────── */}
        <div className="kpi-grid" style={{ marginBottom: 24 }}>
          <AnimatePresence>
            {loading ? (
              <>
                {[1, 2, 3, 4, 5].map((i) => (
                  <KpiSkeleton key={i} />
                ))}
              </>
            ) : (
              <>
                {[
                  {
                    label: 'Active Visitors',
                    value: kpis.active_visitors,
                    icon: <Users size={18} />,
                    color: 'blue' as const,
                    change: 2,
                    changeLabel: 'vs yesterday',
                    href: '/visitors',
                  },
                  {
                    label: 'Contractors On-Site',
                    value: kpis.contractors_on_site,
                    icon: <HardHat size={18} />,
                    color: 'green' as const,
                    href: '/contractors',
                  },
                  {
                    label: 'Pending Approvals',
                    value: kpis.pending_approvals,
                    icon: <GraduationCap size={18} />,
                    color: 'amber' as const,
                    href: '/contractors?tab=pending',
                  },
                  {
                    label: 'Docs for Review',
                    value: kpis.docs_for_review,
                    icon: <FileText size={18} />,
                    color: 'amber' as const,
                    href: '/documents',
                  },
                  {
                    label: 'Compliance Score',
                    value: `${kpis.compliance_score}%`,
                    icon: <TrendingUp size={18} />,
                    color:
                      kpis.compliance_score >= 80
                        ? ('green' as const)
                        : kpis.compliance_score >= 60
                        ? ('amber' as const)
                        : ('red' as const),
                    href: '/reports',
                  },
                ].map((kpi, i) => (
                  <motion.div
                    key={kpi.label}
                    custom={i}
                    variants={kpiVariants}
                    initial="hidden"
                    animate="show"
                    onClick={() => navigate(kpi.href)}
                    style={{ cursor: 'pointer' }}
                    title={`Go to ${kpi.label}`}
                  >
                    <KpiCard
                      label={kpi.label}
                      value={kpi.value}
                      icon={kpi.icon}
                      color={kpi.color}
                      change={kpi.change}
                      changeLabel={kpi.changeLabel}
                    />
                  </motion.div>
                ))}
              </>
            )}
          </AnimatePresence>
        </div>

        {/* ── Middle row: chart + activity feed ────────────────────────── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 340px',
            gap: 20,
            marginBottom: 24,
            alignItems: 'start',
          }}
        >
          {/* Visitor Activity chart */}
          <Card>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.9375rem' }}>
                  Visitor Activity
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Last 14 days
                </div>
              </div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.75rem',
                    color: 'var(--text-sub)',
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#2563eb',
                      display: 'inline-block',
                    }}
                  />
                  Visitors
                </span>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: '0.75rem',
                    color: 'var(--text-sub)',
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#0a1f44',
                      display: 'inline-block',
                    }}
                  />
                  Contractors
                </span>
              </div>
            </div>

            {loading ? (
              <div
                className="skeleton"
                style={{ height: 220, borderRadius: 8 }}
              />
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="gradVisitors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradContractors" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0a1f44" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#0a1f44" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border, #e2e8f0)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--surface, #fff)',
                      border: '1px solid var(--border, #e2e8f0)',
                      borderRadius: 8,
                      fontSize: 12,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                    labelStyle={{ fontWeight: 600, color: 'var(--text, #0f172a)', marginBottom: 4 }}
                    itemStyle={{ color: 'var(--text-sub, #475569)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    name="Visitors"
                    stroke="#2563eb"
                    strokeWidth={2}
                    fill="url(#gradVisitors)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#2563eb' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="contractors"
                    name="Contractors"
                    stroke="#0a1f44"
                    strokeWidth={2}
                    fill="url(#gradContractors)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#0a1f44' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Card>

          {/* Recent Activity feed */}
          <Card>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.9375rem' }}>
                Recent Activity
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => navigate('/governance')}
                style={{ fontSize: '0.75rem' }}
              >
                View all
              </button>
            </div>

            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div
                      className="skeleton"
                      style={{ width: 15, height: 15, borderRadius: '50%', flexShrink: 0, marginTop: 2 }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        className="skeleton"
                        style={{ height: 11, width: '80%', borderRadius: 4, marginBottom: 5 }}
                      />
                      <div
                        className="skeleton"
                        style={{ height: 9, width: '50%', borderRadius: 4 }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : activity.length === 0 ? (
              <EmptyState
                icon={<Clock size={20} />}
                title="No activity yet"
                subtitle="Events will appear here as visitors and contractors interact with the system."
              />
            ) : (
              <div
                className="timeline"
                style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
              >
                {activity.map((event, i) => (
                  <div
                    key={event.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      alignItems: 'flex-start',
                      paddingBottom: i < activity.length - 1 ? 14 : 0,
                      borderBottom:
                        i < activity.length - 1 ? '1px solid var(--border, #e2e8f0)' : 'none',
                      marginBottom: i < activity.length - 1 ? 14 : 0,
                    }}
                  >
                    <div style={{ marginTop: 1 }}>{activityIcon(event.type)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '0.8125rem',
                          color: 'var(--text, #0f172a)',
                          fontWeight: 500,
                          lineHeight: 1.4,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={activityLabel(event)}
                      >
                        {activityLabel(event)}
                      </div>
                      <div
                        style={{
                          fontSize: '0.71875rem',
                          color: 'var(--text-muted, #94a3b8)',
                          marginTop: 2,
                        }}
                      >
                        {event.actor} · {formatRelative(event.timestamp)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* ── Compliance + Upcoming Visits row ─────────────────────────── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '260px 1fr',
            gap: 20,
            alignItems: 'start',
          }}
        >
          {/* Compliance score card */}
          <Card>
            <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.9375rem', marginBottom: 16 }}>
              Compliance Overview
            </div>
            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div className="skeleton" style={{ width: 88, height: 88, borderRadius: '50%', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ height: 11, width: '80%', borderRadius: 4, marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 9, width: '60%', borderRadius: 4 }} />
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                  <ComplianceRing score={kpis.compliance_score} />
                  <div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-sub)', lineHeight: 1.5 }}>
                      {kpis.compliance_score >= 80
                        ? 'Good standing. Most contractors are compliant.'
                        : kpis.compliance_score >= 60
                        ? 'Some documents require attention.'
                        : 'Multiple compliance issues require urgent action.'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {[
                    {
                      label: 'Docs for Review',
                      value: kpis.docs_for_review,
                      color: 'var(--amber)',
                    },
                    {
                      label: 'Pending Approvals',
                      value: kpis.pending_approvals,
                      color: 'var(--brand)',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.8125rem',
                      }}
                    >
                      <span style={{ color: 'var(--text-sub)' }}>{item.label}</span>
                      <span style={{ fontWeight: 700, color: item.color }}>{item.value}</span>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 16 }}>
                  <Btn
                    variant="ghost"
                    size="sm"
                    style={{ width: '100%' }}
                    onClick={() => navigate('/reports')}
                  >
                    View full report
                  </Btn>
                </div>
              </>
            )}
          </Card>

          {/* Upcoming Visits table */}
          <Card padding="none">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.9375rem' }}>
                Upcoming Visits
              </div>
              <Btn
                variant="primary"
                size="sm"
                icon={<UserPlus size={13} />}
                onClick={() => navigate('/visitors?action=invite')}
              >
                Invite
              </Btn>
            </div>

            {loading ? (
              <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    style={{ display: 'flex', gap: 12, alignItems: 'center' }}
                  >
                    <div
                      className="skeleton"
                      style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1 }}>
                      <div
                        className="skeleton"
                        style={{ height: 11, width: '55%', borderRadius: 4, marginBottom: 6 }}
                      />
                      <div
                        className="skeleton"
                        style={{ height: 9, width: '70%', borderRadius: 4 }}
                      />
                    </div>
                    <div className="skeleton" style={{ height: 22, width: 70, borderRadius: 99 }} />
                  </div>
                ))}
              </div>
            ) : upcomingVisits.length === 0 ? (
              <div style={{ padding: '24px 20px' }}>
                <EmptyState
                  icon={<CalendarDays size={20} />}
                  title="No upcoming visits"
                  subtitle="Invited visitors will appear here before they arrive."
                  action={{ label: 'Invite a visitor', onClick: () => navigate('/visitors?action=invite') }}
                />
              </div>
            ) : (
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Visitor</th>
                      <th>Host</th>
                      <th>Purpose</th>
                      <th>Expected</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {upcomingVisits.map((visit) => (
                      <tr
                        key={visit.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => navigate(`/visitors`)}
                      >
                        <td style={{ fontWeight: 500, color: 'var(--text)' }}>
                          {visit.visitor_name}
                        </td>
                        <td style={{ color: 'var(--text-sub)' }}>{visit.host_name}</td>
                        <td
                          style={{
                            color: 'var(--text-sub)',
                            maxWidth: 180,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {visit.purpose}
                        </td>
                        <td
                          style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}
                        >
                          {formatRelative(visit.expected_at)}
                        </td>
                        <td>
                          <Badge variant={visitStatusVariant(visit.status)} showDot>
                            {visit.status.charAt(0).toUpperCase() + visit.status.slice(1)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
