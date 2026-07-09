import React, { useState, useEffect, useRef } from 'react'
import { Badge, Btn, Card, Modal, Alert, EmptyState, ConfirmDialog, useToast, ToastContainer } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { formatDate, formatDateTime, formatRelative } from '../lib/format'
import { useNavigate, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import {
  Shield,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Users,
  Clock,
  MapPin,
  Building2,
  UserCheck,
  StopCircle,
  RefreshCw,
  Activity,
  ChevronRight,
} from 'lucide-react'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface OnSitePerson {
  id: string
  name: string
  type: 'visitor' | 'contractor' | 'staff'
  host?: string
  company?: string
  department?: string
  location: string
  accounted: boolean
}

interface LastMuster {
  activated_at: string
  ended_at: string
  total: number
  accounted_for: number
}

interface MusterData {
  active: boolean
  activated_at?: string
  last_muster: LastMuster
  current_on_site: OnSitePerson[]
}

// ---------------------------------------------------------------------------
// Demo seed data
// ---------------------------------------------------------------------------

const DEMO_MUSTER: MusterData = {
  active: false,
  last_muster: {
    activated_at: '2026-05-15T14:30:00Z',
    ended_at: '2026-05-15T14:47:00Z',
    total: 45,
    accounted_for: 43,
  },
  current_on_site: [
    { id: '1', name: 'James Wilson',    type: 'visitor',    host: 'Mike Rodriguez',   location: 'Level 3', accounted: false },
    { id: '2', name: 'Sophie Anderson', type: 'contractor', company: 'Anderson Civil', location: 'Site B',  accounted: false },
    { id: '3', name: 'Sarah Chen',      type: 'staff',      department: 'Engineering', location: 'Level 5', accounted: true  },
    { id: '4', name: 'Mike Rodriguez',  type: 'staff',      department: 'HR',          location: 'Level 2', accounted: true  },
  ],
}

// ---------------------------------------------------------------------------
// Helper — inject pulse keyframes once
// ---------------------------------------------------------------------------

const PULSE_STYLE_ID = 'emergency-pulse-keyframes'

function ensurePulseKeyframes() {
  if (typeof document === 'undefined') return
  if (document.getElementById(PULSE_STYLE_ID)) return
  const style = document.createElement('style')
  style.id = PULSE_STYLE_ID
  style.textContent = `
    @keyframes emergencyPulse {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0.65; }
    }
    @keyframes dotBlink {
      0%, 100% { opacity: 1; }
      50%       { opacity: 0.3; }
    }
    @keyframes spin {
      from { transform: rotate(0deg); }
      to   { transform: rotate(360deg); }
    }
  `
  document.head.appendChild(style)
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function TypeBadge({ type }: { type: OnSitePerson['type'] }) {
  if (type === 'visitor')    return <Badge className="badge badge-blue">Visitor</Badge>
  if (type === 'contractor') return <Badge className="badge badge-ghost">Contractor</Badge>
  return <Badge className="badge badge-green">Staff</Badge>
}

function PersonRow({
  person,
  showMarkButton,
  onMark,
  marking,
}: {
  person: OnSitePerson
  showMarkButton: boolean
  onMark: (id: string) => void
  marking: boolean
}) {
  const subtitle =
    person.type === 'visitor'    ? `Host: ${person.host}` :
    person.type === 'contractor' ? person.company :
    person.department

  return (
    <motion.tr
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.2 }}
      style={{ borderBottom: '1px solid var(--color-border, #e5e7eb)' }}
    >
      <td style={{ padding: '12px 16px' }}>
        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{person.name}</div>
        {subtitle && (
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted, #6b7280)', marginTop: 2 }}>
            {subtitle}
          </div>
        )}
      </td>
      <td style={{ padding: '12px 16px' }}>
        <TypeBadge type={person.type} />
      </td>
      <td style={{ padding: '12px 16px' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.85rem' }}>
          <MapPin size={13} style={{ color: 'var(--color-text-muted, #9ca3af)', flexShrink: 0 }} />
          {person.location}
        </span>
      </td>
      <td style={{ padding: '12px 16px' }}>
        {person.accounted ? (
          <Badge className="badge badge-green">Accounted</Badge>
        ) : (
          <Badge className="badge badge-ghost">On Site</Badge>
        )}
      </td>
      {showMarkButton && (
        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onMark(person.id)}
            disabled={marking}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              opacity: marking ? 0.6 : 1,
              cursor: marking ? 'not-allowed' : 'pointer',
            }}
          >
            <UserCheck size={14} />
            {marking ? 'Saving…' : 'Mark Accounted'}
          </button>
        </td>
      )}
    </motion.tr>
  )
}

// ---------------------------------------------------------------------------
// Main page component
// ---------------------------------------------------------------------------

export default function EmergencyPage() {
  usePageTitle('Emergency Controls')
  ensurePulseKeyframes()

  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [musterData, setMusterData] = useState<MusterData>(DEMO_MUSTER)
  const [activeTab, setActiveTab] = useState<'not-accounted' | 'accounted'>('not-accounted')
  const [showConfirm, setShowConfirm] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [endingMuster, setEndingMuster] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Auto-refresh every 20 s while muster is active
  useEffect(() => {
    if (musterData.active) {
      intervalRef.current = setInterval(() => {
        setRefreshing(true)
        // In a real app: api.get('/api/v1/muster/status').then(setMusterData)
        setTimeout(() => setRefreshing(false), 700)
      }, 20_000)
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [musterData.active])

  // Derived values
  const total       = musterData.current_on_site.length
  const accounted   = musterData.current_on_site.filter(p => p.accounted).length
  const unaccounted = total - accounted
  const pct         = total === 0 ? 100 : Math.round((accounted / total) * 100)

  const progressColor =
    pct === 100 ? '#22c55e' :
    pct >= 80   ? '#f59e0b' :
                  '#ef4444'

  const notAccountedList = musterData.current_on_site.filter(p => !p.accounted)
  const accountedList    = musterData.current_on_site.filter(p =>  p.accounted)
  const tabList          = activeTab === 'not-accounted' ? notAccountedList : accountedList

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  function activateMuster() {
    setShowConfirm(false)
    const now = new Date().toISOString()
    setMusterData(prev => ({
      ...prev,
      active: true,
      activated_at: now,
    }))
    setActiveTab('not-accounted')
    // Real app: await api.post('/api/v1/muster/activate')
    toast({ type: 'success', message: 'Emergency muster activated. All on-site personnel have been notified.' })
  }

  async function markAccounted(personId: string) {
    setMarkingId(personId)
    try {
      // Real app: await api.post(`/api/v1/muster/checkin/${personId}`)
      await new Promise<void>(r => setTimeout(r, 450))
      const person = musterData.current_on_site.find(p => p.id === personId)
      setMusterData(prev => ({
        ...prev,
        current_on_site: prev.current_on_site.map(p =>
          p.id === personId ? { ...p, accounted: true } : p
        ),
      }))
      toast({ type: 'success', message: `${person?.name ?? 'Person'} marked as accounted.` })
    } catch {
      toast({ type: 'error', message: 'Failed to mark person as accounted. Please try again.' })
    } finally {
      setMarkingId(null)
    }
  }

  async function endMuster() {
    setEndingMuster(true)
    try {
      // Real app: await api.post('/api/v1/muster/end')
      await new Promise<void>(r => setTimeout(r, 550))
      const now = new Date().toISOString()
      setMusterData(prev => ({
        ...prev,
        active: false,
        activated_at: undefined,
        last_muster: {
          activated_at: prev.activated_at ?? now,
          ended_at: now,
          total,
          accounted_for: accounted,
        },
      }))
      toast({ type: 'success', message: `Muster ended. ${accounted} of ${total} personnel accounted for.` })
    } catch {
      toast({ type: 'error', message: 'Failed to end muster. Please try again.' })
    } finally {
      setEndingMuster(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Render — normal (no active muster)
  // ---------------------------------------------------------------------------

  function renderNormalState() {
    return (
      <motion.div
        key="normal"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
      >
        {/* All-clear banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: '#f0fdf4',
            border: '1.5px solid #86efac',
            borderRadius: 10,
            padding: '14px 20px',
            marginBottom: 24,
          }}
        >
          <CheckCircle2 size={20} color="#16a34a" />
          <span style={{ fontWeight: 700, color: '#15803d', fontSize: '0.95rem' }}>
            No Active Emergency
          </span>
          <span style={{ color: '#86efac', margin: '0 4px' }}>—</span>
          <span style={{ color: '#166534', fontSize: '0.9rem' }}>All systems normal</span>
        </div>

        {/* Quick-stat cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 28 }}>
          {/* On-site count */}
          <div
            className="card"
            style={{ padding: '18px 20px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Users size={15} style={{ color: 'var(--color-text-muted, #6b7280)' }} />
              <span style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--color-text-muted, #6b7280)' }}>
                Currently On-Site
              </span>
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, lineHeight: 1 }}>{total}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted, #6b7280)', marginTop: 4 }}>
              personnel
            </div>
          </div>

          {/* Last muster date */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Clock size={15} style={{ color: 'var(--color-text-muted, #6b7280)' }} />
              <span style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--color-text-muted, #6b7280)' }}>
                Last Muster
              </span>
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>
              {formatDate(musterData.last_muster.activated_at)}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted, #6b7280)', marginTop: 4 }}>
              {formatRelative(musterData.last_muster.activated_at)}
            </div>
          </div>

          {/* Last muster result */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Activity size={15} style={{ color: 'var(--color-text-muted, #6b7280)' }} />
              <span style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--color-text-muted, #6b7280)' }}>
                Last Muster Result
              </span>
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, lineHeight: 1 }}>
              {musterData.last_muster.accounted_for}
              <span style={{ fontSize: '1.1rem', color: 'var(--color-text-muted, #6b7280)', fontWeight: 500 }}>
                &nbsp;/&nbsp;{musterData.last_muster.total}
              </span>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted, #6b7280)', marginTop: 4 }}>
              accounted for
            </div>
          </div>
        </div>

        {/* Activate button */}
        <div style={{ marginBottom: 32 }}>
          <button
            onClick={() => setShowConfirm(true)}
            style={{
              width: '100%',
              padding: '22px 32px',
              background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              fontSize: '1.15rem',
              fontWeight: 900,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              boxShadow: '0 4px 24px rgba(220,38,38,0.35), 0 1px 3px rgba(0,0,0,0.12)',
              transition: 'transform 0.12s ease, box-shadow 0.12s ease',
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLButtonElement
              el.style.transform = 'translateY(-2px)'
              el.style.boxShadow = '0 10px 36px rgba(220,38,38,0.48), 0 2px 6px rgba(0,0,0,0.15)'
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLButtonElement
              el.style.transform = 'translateY(0)'
              el.style.boxShadow = '0 4px 24px rgba(220,38,38,0.35), 0 1px 3px rgba(0,0,0,0.12)'
            }}
          >
            <AlertTriangle size={24} />
            Activate Emergency Muster
          </button>
          <p style={{ textAlign: 'center', marginTop: 10, fontSize: '0.8rem', color: 'var(--color-text-muted, #9ca3af)' }}>
            Sends immediate notifications to all on-site personnel and management
          </p>
        </div>

        {/* People on site table */}
        <div className="card">
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid var(--color-border, #e5e7eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>People Currently On Site</h2>
            <Badge className="badge badge-ghost">{total} total</Badge>
          </div>
          <div className="tbl-wrap">
            <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-surface-raised, #f9fafb)' }}>
                  {['Name', 'Type', 'Location', 'Status'].map(h => (
                    <th
                      key={h}
                      style={{
                        padding: '10px 16px',
                        textAlign: 'left',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.07em',
                        color: 'var(--color-text-muted, #6b7280)',
                        borderBottom: '1px solid var(--color-border, #e5e7eb)',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {musterData.current_on_site.map(person => (
                    <PersonRow
                      key={person.id}
                      person={person}
                      showMarkButton={false}
                      onMark={markAccounted}
                      marking={markingId === person.id}
                    />
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>
    )
  }

  // ---------------------------------------------------------------------------
  // Render — active muster
  // ---------------------------------------------------------------------------

  function renderActiveState() {
    return (
      <motion.div
        key="active"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.25 }}
      >
        {/* Active muster banner */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
            color: '#fff',
            borderRadius: 10,
            padding: '18px 24px',
            marginBottom: 28,
            boxShadow: '0 4px 20px rgba(220,38,38,0.4)',
            animation: 'emergencyPulse 2.4s ease-in-out infinite',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <AlertTriangle size={26} />
            <div>
              <div style={{ fontWeight: 900, fontSize: '1.1rem', letterSpacing: '0.04em' }}>
                ⚠ MUSTER ACTIVE
              </div>
              <div style={{ fontSize: '0.82rem', opacity: 0.85, marginTop: 2 }}>
                {musterData.activated_at
                  ? `Activated ${formatRelative(musterData.activated_at)}`
                  : 'Emergency muster in progress'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: 0.85 }}>
            {refreshing && (
              <RefreshCw
                size={15}
                style={{ animation: 'spin 0.8s linear infinite' }}
              />
            )}
            <span style={{ fontSize: '0.78rem' }}>Auto-refreshes every 20 s</span>
          </div>
        </div>

        {/* Large counter + progress */}
        <div
          className="card"
          style={{ padding: '40px 32px', textAlign: 'center', marginBottom: 24 }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.12em',
              color: 'var(--color-text-muted, #6b7280)',
              marginBottom: 10,
            }}
          >
            Accounted For
          </div>
          <div
            style={{
              fontSize: '5.5rem',
              fontWeight: 900,
              lineHeight: 1,
              color: progressColor,
              marginBottom: 4,
              transition: 'color 0.4s',
            }}
          >
            {accounted}
            <span
              style={{
                fontSize: '2.6rem',
                color: 'var(--color-text-muted, #9ca3af)',
                fontWeight: 400,
              }}
            >
              &nbsp;/&nbsp;{total}
            </span>
          </div>

          <div
            style={{
              fontSize: '1rem',
              color: 'var(--color-text-muted, #6b7280)',
              marginBottom: 26,
              minHeight: '1.5em',
            }}
          >
            {unaccounted === 0
              ? 'All personnel accounted for'
              : `${unaccounted} person${unaccounted !== 1 ? 's' : ''} not yet accounted for`}
          </div>

          {/* Progress bar */}
          <div
            style={{
              background: 'var(--color-border, #e5e7eb)',
              borderRadius: 99,
              height: 16,
              overflow: 'hidden',
              maxWidth: 520,
              margin: '0 auto 10px',
            }}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
              style={{
                height: '100%',
                background: progressColor,
                borderRadius: 99,
                transition: 'background 0.4s',
              }}
            />
          </div>
          <div
            style={{
              fontSize: '0.88rem',
              fontWeight: 700,
              color: progressColor,
              transition: 'color 0.4s',
            }}
          >
            {pct}% accounted
          </div>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: 'flex',
            gap: 4,
            marginBottom: 16,
            background: 'var(--color-surface-raised, #f3f4f6)',
            padding: 4,
            borderRadius: 10,
            width: 'fit-content',
          }}
        >
          {([
            { key: 'not-accounted', label: `Not Accounted (${notAccountedList.length})`, activeColor: '#dc2626' },
            { key: 'accounted',     label: `Accounted (${accountedList.length})`,        activeColor: '#16a34a' },
          ] as const).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '8px 20px',
                borderRadius: 7,
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.88rem',
                transition: 'background 0.15s, color 0.15s, box-shadow 0.15s',
                background: activeTab === tab.key ? '#fff' : 'transparent',
                color: activeTab === tab.key ? tab.activeColor : 'var(--color-text-muted, #6b7280)',
                boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.09)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* People list */}
        <div className="card" style={{ marginBottom: 28 }}>
          {tabList.length === 0 ? (
            <div
              style={{
                padding: '52px 24px',
                textAlign: 'center',
                color: 'var(--color-text-muted, #6b7280)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
              }}
            >
              {activeTab === 'not-accounted' ? (
                <>
                  <CheckCircle2 size={36} color="#22c55e" />
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: '#16a34a' }}>
                    All personnel accounted for!
                  </div>
                  <div style={{ fontSize: '0.85rem' }}>
                    You may now safely end the muster.
                  </div>
                </>
              ) : (
                <>
                  <Users size={36} />
                  <div>No one has been marked accounted yet.</div>
                </>
              )}
            </div>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: 'var(--color-surface-raised, #f9fafb)' }}>
                    {['Name', 'Type', 'Location', 'Status', ...(activeTab === 'not-accounted' ? [''] : [])].map((h, i) => (
                      <th
                        key={i}
                        style={{
                          padding: '10px 16px',
                          textAlign: i === 4 ? 'right' : 'left',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                          color: 'var(--color-text-muted, #6b7280)',
                          borderBottom: '1px solid var(--color-border, #e5e7eb)',
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence>
                    {tabList.map(person => (
                      <PersonRow
                        key={person.id}
                        person={person}
                        showMarkButton={activeTab === 'not-accounted'}
                        onMark={markAccounted}
                        marking={markingId === person.id}
                      />
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* End muster */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingBottom: 16 }}>
          <button
            onClick={endMuster}
            disabled={endingMuster}
            style={{
              padding: '14px 44px',
              background: endingMuster ? '#9ca3af' : '#111827',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              fontSize: '1rem',
              fontWeight: 700,
              cursor: endingMuster ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 2px 12px rgba(0,0,0,0.18)',
              transition: 'background 0.15s, transform 0.1s',
            }}
            onMouseEnter={e => {
              if (!endingMuster) (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)'
            }}
            onMouseLeave={e => {
              ;(e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)'
            }}
          >
            <StopCircle size={18} />
            {endingMuster ? 'Ending Muster…' : 'End Muster'}
          </button>
        </div>
      </motion.div>
    )
  }

  // ---------------------------------------------------------------------------
  // Page shell
  // ---------------------------------------------------------------------------

  return (
    <div className="page">
      {/* Page header */}
      <div className="page-head">
        <div className="page-head-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 11,
                background: musterData.active
                  ? 'linear-gradient(135deg,#dc2626,#991b1b)'
                  : 'linear-gradient(135deg,#1e40af,#3b82f6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: musterData.active
                  ? '0 2px 12px rgba(220,38,38,0.35)'
                  : '0 2px 10px rgba(59,130,246,0.28)',
                transition: 'background 0.4s, box-shadow 0.4s',
                animation: musterData.active ? 'emergencyPulse 2.4s ease-in-out infinite' : 'none',
              }}
            >
              <Shield size={21} color="#fff" />
            </div>
            <div>
              <h1 className="page-title" style={{ margin: 0 }}>Emergency Controls</h1>
              <p className="page-sub" style={{ margin: 0 }}>
                Manage emergency musters and evacuation procedures
              </p>
            </div>
          </div>
        </div>

        <div className="page-actions">
          {musterData.active && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '7px 16px',
                background: '#fee2e2',
                color: '#b91c1c',
                borderRadius: 99,
                fontSize: '0.82rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#dc2626',
                  display: 'inline-block',
                  animation: 'dotBlink 1.2s ease-in-out infinite',
                }}
              />
              MUSTER ACTIVE
            </span>
          )}
        </div>
      </div>

      {/* Page body */}
      <div className="page-body">
        <AnimatePresence mode="wait">
          {musterData.active ? renderActiveState() : renderNormalState()}
        </AnimatePresence>
      </div>

      {/* Confirm dialog for activation */}
      <ConfirmDialog
        open={showConfirm}
        title="Activate Emergency Muster"
        message="This will send emergency notifications to all on-site personnel and alert management. Are you sure?"
        confirmLabel="Activate Muster"
        confirmClassName="btn btn-danger"
        onConfirm={activateMuster}
        onCancel={() => setShowConfirm(false)}
      />

      <ToastContainer />
    </div>
  )
}
