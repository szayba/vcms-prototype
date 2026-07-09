import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  UserPlus,
  Mail,
  MessageSquare,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Clock,
  Search,
  MapPin,
} from 'lucide-react'
import { ConfirmDialog, useToast } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { formatRelative } from '../lib/format'

// ─── Types ────────────────────────────────────────────────────────────────────

type InviteStatus = 'pending' | 'accepted' | 'expired' | 'cancelled'

interface Invite {
  id: string
  visitor_name: string
  visitor_contact: string
  meeting_title: string
  location: string
  date: string
  start_time?: string
  host: string
  send_via: string[]
  status: InviteStatus
  created_at: string
}

// ─── Demo seed data ───────────────────────────────────────────────────────────

const DEMO_INVITES: Invite[] = [
  {
    id: 'demo-1',
    visitor_name: 'Sarah Chen',
    visitor_contact: 's.chen@ventureco.com',
    meeting_title: 'Vendor Review Meeting',
    location: 'HQ — Meeting Room 4, Level 2',
    date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    start_time: '10:00',
    host: 'Jordan Smith',
    send_via: ['email'],
    status: 'pending',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'demo-2',
    visitor_name: 'Michael Reed',
    visitor_contact: '+44 7700 112233',
    meeting_title: 'Vendor Review Meeting',
    location: 'HQ — Meeting Room 4, Level 2',
    date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    start_time: '10:00',
    host: 'Jordan Smith',
    send_via: ['sms'],
    status: 'pending',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'demo-3',
    visitor_name: 'Robert Kim',
    visitor_contact: 'rkim@techfirm.com',
    meeting_title: 'Quarterly Business Review',
    location: 'Parramatta Office — Level 3',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    start_time: '14:00',
    host: 'Mike Rodriguez',
    send_via: ['email'],
    status: 'accepted',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'demo-4',
    visitor_name: 'Linda Brown',
    visitor_contact: 'lbrown@design.co',
    meeting_title: 'Design Workshop',
    location: 'HQ — Training Room B',
    date: new Date(Date.now() - 86400000 * 4).toISOString().split('T')[0],
    start_time: '09:30',
    host: 'Sarah Chen',
    send_via: ['email'],
    status: 'expired',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'demo-5',
    visitor_name: 'James Okonkwo',
    visitor_contact: 'james@globaltech.io',
    meeting_title: 'Security Audit Briefing',
    location: 'HQ — Board Room',
    date: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
    start_time: '11:00',
    host: 'Jordan Smith',
    send_via: ['email', 'sms'],
    status: 'pending',
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDisplayDate(dateStr: string) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function StatusChip({ status }: { status: InviteStatus }) {
  const map: Record<InviteStatus, { icon: React.ReactNode; label: string; color: string; bg: string }> = {
    pending: { icon: <Clock size={12} />, label: 'Pending', color: '#92400e', bg: '#fef3c7' },
    accepted: { icon: <CheckCircle2 size={12} />, label: 'Accepted', color: '#14532d', bg: '#dcfce7' },
    expired: { icon: <XCircle size={12} />, label: 'Expired', color: '#6b7280', bg: '#f3f4f6' },
    cancelled: { icon: <XCircle size={12} />, label: 'Cancelled', color: '#991b1b', bg: '#fee2e2' },
  }
  const { icon, label, color, bg } = map[status]
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 9px', borderRadius: 99,
      fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.04em',
      color, background: bg,
    }}>
      {icon}{label}
    </span>
  )
}

function SendViaIcons({ methods }: { methods: string[] }) {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {methods.includes('email') && (
        <span title="Email" style={{ color: 'var(--brand)' }}><Mail size={13} /></span>
      )}
      {methods.includes('sms') && (
        <span title="SMS" style={{ color: 'var(--green)' }}><MessageSquare size={13} /></span>
      )}
      {methods.includes('whatsapp') && (
        <span title="WhatsApp" style={{ color: '#16a34a' }}><MessageSquare size={13} /></span>
      )}
    </div>
  )
}

function initials(name: string) {
  return name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
}

const AVATAR_COLORS = ['#0a1f44','#2563eb','#7c3aed','#059669','#d97706','#0891b2','#be185d']
function avatarColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type Filter = 'all' | 'pending' | 'accepted' | 'expired'

export default function InvitationsPage() {
  usePageTitle('Visitor Invitations')
  const { showToast } = useToast()

  const [invites, setInvites] = useState<Invite[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [cancelTarget, setCancelTarget] = useState<Invite | null>(null)

  // Load demo + any invitations created via the invite form
  useEffect(() => {
    const stored = JSON.parse(sessionStorage.getItem('vcms_invitations') ?? '[]') as Invite[]
    // Merge: stored first (newest), then demo seed
    const ids = new Set(stored.map((i) => i.id))
    const merged = [...stored, ...DEMO_INVITES.filter((d) => !ids.has(d.id))]
    setInvites(merged)
  }, [])

  function handleResend(inv: Invite) {
    showToast(`Pre-registration resent to ${inv.visitor_name}`, 'success')
  }

  function handleCancel() {
    if (!cancelTarget) return
    setInvites((prev) =>
      prev.map((i) => i.id === cancelTarget.id ? { ...i, status: 'cancelled' } : i)
    )
    // also update sessionStorage
    const stored = JSON.parse(sessionStorage.getItem('vcms_invitations') ?? '[]') as Invite[]
    sessionStorage.setItem('vcms_invitations', JSON.stringify(
      stored.map((i) => i.id === cancelTarget.id ? { ...i, status: 'cancelled' } : i)
    ))
    showToast(`Invitation to ${cancelTarget.visitor_name} cancelled`, 'info')
    setCancelTarget(null)
  }

  const filtered = invites.filter((inv) => {
    const q = search.toLowerCase()
    const matchQ = !q || inv.visitor_name.toLowerCase().includes(q) ||
      inv.visitor_contact.toLowerCase().includes(q) ||
      inv.meeting_title.toLowerCase().includes(q)
    const matchF = filter === 'all' || inv.status === filter
    return matchQ && matchF
  })

  const counts = {
    all: invites.length,
    pending: invites.filter((i) => i.status === 'pending').length,
    accepted: invites.filter((i) => i.status === 'accepted').length,
    expired: invites.filter((i) => i.status === 'expired').length,
  }

  return (
    <div className="page" style={{ maxWidth: 1100 }}>

      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Visitor Invitations</h1>
          <p className="page-sub">Track pre-registration invites sent to external visitors</p>
        </div>
        <div className="page-actions" />
      </div>

      <div className="page-body">

        {/* ── Filter tabs + search ── */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
            {(['all', 'pending', 'accepted', 'expired'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  padding: '7px 16px',
                  fontSize: '0.8125rem',
                  fontWeight: filter === f ? 600 : 400,
                  background: filter === f ? 'var(--navy)' : 'transparent',
                  color: filter === f ? 'white' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.12s',
                }}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
                <span style={{
                  fontSize: '0.6875rem', fontWeight: 700,
                  background: filter === f ? 'rgba(255,255,255,0.2)' : 'var(--surface-alt)',
                  color: filter === f ? 'white' : 'var(--text-muted)',
                  borderRadius: 99, padding: '1px 6px',
                }}>
                  {counts[f]}
                </span>
              </button>
            ))}
          </div>

          {/* Search */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '6px 12px', minWidth: 220 }}>
            <Search size={14} color="var(--text-muted)" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search visitors or meetings…"
              style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.8125rem', color: 'var(--text)', width: '100%' }}
            />
          </div>
        </div>

        {/* ── Invite cards ── */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--text-muted)' }}>
            <UserPlus size={32} style={{ marginBottom: 12, opacity: 0.3 }} />
            <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 4 }}>No invitations found</div>
            <div style={{ fontSize: '0.8125rem' }}>
              {search || filter !== 'all' ? 'Try adjusting your search or filter.' : 'Go to Home and select "Invite Visitor" to send a pre-registration.'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((inv, i) => (
              <motion.div
                key={inv.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: i * 0.04 }}
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                {/* Avatar */}
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: avatarColor(inv.visitor_name),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.75rem', fontWeight: 700, color: 'white', flexShrink: 0,
                }}>
                  {initials(inv.visitor_name)}
                </div>

                {/* Visitor info */}
                <div style={{ flex: 1, minWidth: 160 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--text)', marginBottom: 2 }}>
                    {inv.visitor_name}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                    {inv.visitor_contact}
                  </div>
                </div>

                {/* Meeting */}
                <div style={{ flex: 2, minWidth: 180 }}>
                  <div style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text)', marginBottom: 3 }}>
                    {inv.meeting_title}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px 12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                      <MapPin size={11} /> {inv.location}
                    </span>
                    <span>
                      {formatDisplayDate(inv.date)}{inv.start_time ? ` · ${inv.start_time}` : ''}
                    </span>
                  </div>
                </div>

                {/* Send via */}
                <div style={{ flexShrink: 0 }}>
                  <SendViaIcons methods={inv.send_via} />
                </div>

                {/* Host */}
                <div style={{ flexShrink: 0, minWidth: 100, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>Host</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text)' }}>{inv.host}</div>
                </div>

                {/* Sent */}
                <div style={{ flexShrink: 0, minWidth: 80, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 2 }}>Sent</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{formatRelative(inv.created_at)}</div>
                </div>

                {/* Status */}
                <div style={{ flexShrink: 0 }}>
                  <StatusChip status={inv.status} />
                </div>

                {/* Actions */}
                {(inv.status === 'pending' || inv.status === 'accepted') && (
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {inv.status === 'pending' && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleResend(inv)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        title="Resend invitation"
                      >
                        <RefreshCw size={12} />
                        Resend
                      </button>
                    )}
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setCancelTarget(inv)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--red)' }}
                      title="Cancel invitation"
                    >
                      <XCircle size={12} />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* ── Cancel confirm ── */}
      <ConfirmDialog
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
        title="Cancel Invitation"
        message={`Cancel the pre-registration invite sent to ${cancelTarget?.visitor_name ?? 'this visitor'}? They will no longer be able to use the link.`}
        confirmLabel="Cancel Invitation"
        variant="danger"
      />
    </div>
  )
}
