import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronLeft,
  MapPin,
  Mail,
  MessageSquare,
  X,
  UserPlus,
  Clock,
  Users,
  Plus,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExternalVisitor {
  id: string
  name: string
  email: string    // mandatory
  mobile?: string  // optional
  status: 'pending'
}

type SendVia = 'email' | 'sms'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function avatarColor(name: string) {
  const colors = [
    '#0a1f44', '#2563eb', '#7c3aed', '#059669',
    '#d97706', '#dc2626', '#0891b2', '#be185d',
  ]
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return colors[Math.abs(h) % colors.length]
}

function calcDuration(start: string, end: string) {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  const mins = (eh * 60 + em) - (sh * 60 + sm)
  if (mins <= 0) return ''
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m} mins`
  if (m === 0) return `${h} hour${h > 1 ? 's' : ''}`
  return `${h}.${Math.round(m / 60 * 10)} hours`
}

function formatDisplayDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function fmt12(time24: string) {
  const [h, m] = time24.split(':').map(Number)
  const ampm = h >= 12 ? 'PM' : 'AM'
  const h12 = h % 12 || 12
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`
}

// Deterministic mock availability — consistent for the same person + date + time slot
function mockAvailability(
  email: string,
  date: string,
  time: string,
): 'available' | 'busy' | 'tentative' {
  let h = 0
  const key = email + date + time
  for (let i = 0; i < key.length; i++) h = key.charCodeAt(i) + ((h << 5) - h)
  const opts = ['available', 'available', 'available', 'busy', 'tentative'] as const
  return opts[Math.abs(h) % opts.length]
}

function AvailabilityBadge({ status }: { status: 'available' | 'busy' | 'tentative' }) {
  const map = {
    available: { color: '#16a34a', bg: '#f0fdf4', label: 'Available' },
    busy:      { color: '#dc2626', bg: '#fef2f2', label: 'Busy' },
    tentative: { color: '#d97706', bg: '#fffbeb', label: 'Tentative' },
  }
  const { color, bg, label } = map[status]
  return (
    <span style={{
      fontSize: '0.6875rem',
      fontWeight: 600,
      color,
      background: bg,
      borderRadius: 99,
      padding: '2px 8px',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      whiteSpace: 'nowrap',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: color, display: 'inline-block' }} />
      {label}
    </span>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InviteVisitorPage() {
  usePageTitle('Invite Visitor')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()

  // Form state
  const today = new Date().toISOString().split('T')[0]
  const [title, setTitle] = useState('Visitor Meeting')
  const [date, setDate] = useState(today)
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('11:00')
  const [location, setLocation] = useState('HQ — Meeting Room 4, Level 2')
  const [purpose, setPurpose] = useState('')
  const [notes, setNotes] = useState('')

  // Internal attendees
  const [internalInput, setInternalInput] = useState('')
  const [internalAttendees, setInternalAttendees] = useState<{ name: string; email: string; role: 'organiser' | 'invited' }[]>([])

  // External visitors — separate mandatory/optional fields
  const [visitorName, setVisitorName] = useState('')
  const [visitorEmail, setVisitorEmail] = useState('')
  const [visitorMobile, setVisitorMobile] = useState('')
  const [visitors, setVisitors] = useState<ExternalVisitor[]>([])
  const [sendVia, setSendVia] = useState<SendVia[]>(['email'])

  // Submit / success
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [sentVisitors, setSentVisitors] = useState<ExternalVisitor[]>([])
  const [sentTitle, setSentTitle] = useState('')
  const [sentVia, setSentVia] = useState<SendVia[]>([])

  const duration = calcDuration(startTime, endTime)
  const displayDate = formatDisplayDate(date)

  function addInternal() {
    const val = internalInput.trim()
    if (!val) return
    setInternalAttendees((prev) => [
      ...prev,
      { name: val.includes('@') ? val.split('@')[0] : val, email: val, role: 'invited' },
    ])
    setInternalInput('')
  }

  function addVisitor() {
    if (!visitorName.trim()) { showToast('Full name is required', 'warning'); return }
    if (!visitorEmail.trim() || !visitorEmail.includes('@')) {
      showToast('A valid email address is required', 'warning'); return
    }
    setVisitors((prev) => [
      ...prev,
      {
        id: `v-${Date.now()}`,
        name: visitorName.trim(),
        email: visitorEmail.trim(),
        mobile: visitorMobile.trim() || undefined,
        status: 'pending',
      },
    ])
    setVisitorName('')
    setVisitorEmail('')
    setVisitorMobile('')
  }

  function removeVisitor(id: string) {
    setVisitors((prev) => prev.filter((v) => v.id !== id))
  }

  function toggleSendVia(method: SendVia) {
    setSendVia((prev) =>
      prev.includes(method)
        ? prev.length > 1 ? prev.filter((m) => m !== method) : prev
        : [...prev, method],
    )
  }

  async function handleSubmit() {
    if (!title.trim()) { showToast('Please enter a meeting title', 'warning'); return }
    if (!date) { showToast('Please select a date', 'warning'); return }
    if (visitors.length === 0) { showToast('Please add at least one external visitor', 'warning'); return }

    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 1200))
    setSubmitting(false)

    // Store in sessionStorage so InvitationsPage can show it
    const existing = JSON.parse(sessionStorage.getItem('vcms_invitations') ?? '[]')
    const newInvites = visitors.map((v) => ({
      id: `inv-${Date.now()}-${v.id}`,
      visitor_name: v.name,
      visitor_email: v.email,
      visitor_mobile: v.mobile,
      meeting_title: title,
      meeting_purpose: purpose,
      location,
      date,
      start_time: startTime,
      end_time: endTime,
      send_via: sendVia,
      status: 'pending',
      created_at: new Date().toISOString(),
      host: user?.name ?? 'Jordan Smith',
    }))
    sessionStorage.setItem('vcms_invitations', JSON.stringify([...newInvites, ...existing]))

    setSentVisitors([...visitors])
    setSentTitle(title)
    setSentVia([...sendVia])
    setSubmitted(true)
  }

  const organiser = { name: user?.name ?? 'Jordan Smith', email: user?.email ?? 'admin@vcm.local', role: 'organiser' as const }
  const allInternal = [organiser, ...internalAttendees]

  // ── Success state ────────────────────────────────────────────────────────
  if (submitted) {
    const methodLabel = sentVia.map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')
    return (
      <div
        style={{
          minHeight: 'calc(100vh - 56px)',
          background: 'var(--bg)',
          padding: '24px 16px 48px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25 }}
          style={{
            width: '100%',
            maxWidth: 480,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg)',
            padding: '40px 32px',
            textAlign: 'center',
          }}
        >
          {/* Icon */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%',
              background: '#dcfce7',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <CheckCircle2 size={28} color="#16a34a" />
            </div>
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text)', marginBottom: 6, letterSpacing: '-0.02em' }}>
            Pre-registration invites sent!
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: 24, lineHeight: 1.5 }}>
            {sentVisitors.length} visitor{sentVisitors.length > 1 ? 's' : ''} will receive a link to complete their pre-registration for <strong>{sentTitle}</strong>.
          </p>

          {/* Visitor list */}
          <div style={{
            background: 'var(--surface-alt)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 16px',
            marginBottom: 8,
            textAlign: 'left',
          }}>
            {sentVisitors.map((v) => (
              <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: avatarColor(v.name),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.625rem', fontWeight: 700, color: 'white', flexShrink: 0,
                }}>
                  {initials(v.name)}
                </div>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>{v.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.email}{v.mobile ? ` · ${v.mobile}` : ''}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 28 }}>
            Sent via {methodLabel}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              onClick={() => navigate('/invitations')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                width: '100%', padding: '11px 20px',
                background: 'var(--navy)', color: 'white',
                border: 'none', borderRadius: 'var(--radius-sm)',
                fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
              }}
            >
              Go to Visitor Management
              <ArrowRight size={15} />
            </button>
            <button
              onClick={() => {
                setSubmitted(false)
                setVisitors([])
                setTitle('Visitor Meeting')
                setPurpose('')
                setNotes('')
              }}
              className="btn btn-ghost"
              style={{ width: '100%' }}
            >
              Invite another visitor
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 56px)',
        background: 'var(--bg)',
        padding: '24px 16px 48px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {/* Back link → Home */}
      <div style={{ width: '100%', maxWidth: 580, marginBottom: 12 }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigate('/')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--brand)', fontWeight: 500 }}
        >
          <ChevronLeft size={15} />
          Home
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        style={{
          width: '100%',
          maxWidth: 580,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
        }}
      >
        {/* ── Title ── */}
        <div style={{ padding: '24px 24px 0' }}>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Meeting title…"
            style={{
              width: '100%',
              fontSize: '1.375rem',
              fontWeight: 700,
              color: 'var(--text)',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              letterSpacing: '-0.02em',
              padding: 0,
              marginBottom: 10,
            }}
          />

          {/* ── Purpose of Meeting ── */}
          <input
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Purpose of meeting…"
            style={{
              width: '100%',
              fontSize: '0.9375rem',
              color: 'var(--text)',
              border: 'none',
              borderBottom: '1px solid var(--border)',
              outline: 'none',
              background: 'transparent',
              padding: '0 0 10px',
              marginBottom: 14,
            }}
          />

          {/* Date / time row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <Clock size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{
                fontSize: '0.875rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '5px 8px',
                color: 'var(--text)',
                background: 'var(--surface)',
                cursor: 'pointer',
              }}
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              style={{
                fontSize: '0.875rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '5px 8px',
                color: 'var(--text)',
                background: 'var(--surface)',
                cursor: 'pointer',
              }}
            />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>to</span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              style={{
                fontSize: '0.875rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '5px 8px',
                color: 'var(--text)',
                background: 'var(--surface)',
                cursor: 'pointer',
              }}
            />
          </div>

          {/* Duration / date label */}
          {displayDate && (
            <div style={{ fontSize: '0.8125rem', color: 'var(--brand)', fontWeight: 500, marginBottom: 16, paddingLeft: 23 }}>
              {displayDate}{duration ? ` · ${duration}` : ''}
            </div>
          )}

          {/* Location */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
            <MapPin size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Add location…"
              style={{
                flex: 1,
                fontSize: '0.875rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '6px 10px',
                color: 'var(--text)',
                background: 'var(--surface)',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border)', marginBottom: 20 }} />

          {/* ── Internal attendees ── */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 20 }}>
            <Users size={15} color="var(--text-muted)" style={{ marginTop: 3, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                Internal Attendees
              </div>

              {allInternal.map((a) => {
                const avail = a.role !== 'organiser' && date && startTime
                  ? mockAvailability(a.email, date, startTime)
                  : null
                return (
                  <div
                    key={a.email}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '50%',
                          background: avatarColor(a.name),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.6875rem',
                          fontWeight: 700,
                          color: 'white',
                          flexShrink: 0,
                        }}
                      >
                        {initials(a.name)}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)' }}>
                          {a.name}
                          {a.role === 'organiser' && (
                            <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}> (you)</span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{a.email}</div>
                      </div>
                    </div>
                    {a.role === 'organiser' ? (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Organiser</span>
                    ) : avail ? (
                      <AvailabilityBadge status={avail} />
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Invited</span>
                    )}
                  </div>
                )
              })}

              {/* Availability legend — shown once a date+time are set and there are invited attendees */}
              {internalAttendees.length > 0 && date && startTime && (
                <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: 4, paddingLeft: 2 }}>
                  Availability shown for {fmt12(startTime)}{endTime ? ` – ${fmt12(endTime)}` : ''} on {formatDisplayDate(date)}
                </div>
              )}

              {/* Add internal */}
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  type="email"
                  value={internalInput}
                  onChange={(e) => setInternalInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addInternal() } }}
                  placeholder="Add internal attendee email"
                  style={{
                    flex: 1,
                    fontSize: '0.8125rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '7px 10px',
                    color: 'var(--text)',
                    background: 'var(--surface)',
                    outline: 'none',
                  }}
                />
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={addInternal}
                  style={{ fontWeight: 600 }}
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', marginBottom: 20 }} />
        </div>

        {/* ── External Visitors VMS section ── */}
        <div style={{ padding: '0 24px 20px' }}>
          <div
            style={{
              background: '#f0f4ff',
              border: '1px solid #c7d7fd',
              borderRadius: 'var(--radius-md)',
              padding: 16,
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 3,
                  border: '2px solid var(--navy)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <UserPlus size={10} color="var(--navy)" />
              </div>
              <span style={{ fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--navy)' }}>
                External Visitors — VMS Auto Pre-Registration
              </span>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', margin: '0 0 14px', lineHeight: 1.5 }}>
              Add visitor emails or mobile numbers. Each visitor will automatically receive a pre-registration form to complete before their visit.
            </p>

            {/* Visitor list */}
            {visitors.map((v) => (
              <div
                key={v.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'white',
                  border: '1px solid #c7d7fd',
                  borderRadius: 'var(--radius-sm)',
                  padding: '9px 12px',
                  marginBottom: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: avatarColor(v.name),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.625rem',
                      fontWeight: 700,
                      color: 'white',
                      flexShrink: 0,
                    }}
                  >
                    {initials(v.name)}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>{v.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.contact}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--amber)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--amber)', display: 'inline-block' }} />
                    Invite pending
                  </span>
                  <button
                    onClick={() => removeVisitor(v.id)}
                    style={{ color: 'var(--text-muted)', display: 'flex', lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                    aria-label="Remove visitor"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}

            {/* Add visitor — Full Name + Email (mandatory), Mobile (optional) */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('visitor-email-input')?.focus() } }}
                placeholder="Full name *"
                style={{
                  flex: 1,
                  fontSize: '0.875rem',
                  border: '1px solid #c7d7fd',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 12px',
                  background: 'white',
                  color: 'var(--text)',
                  outline: 'none',
                }}
              />
              <input
                id="visitor-email-input"
                type="email"
                value={visitorEmail}
                onChange={(e) => setVisitorEmail(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); document.getElementById('visitor-mobile-input')?.focus() } }}
                placeholder="Email *"
                style={{
                  flex: 1,
                  fontSize: '0.875rem',
                  border: '1px solid #c7d7fd',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 12px',
                  background: 'white',
                  color: 'var(--text)',
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                id="visitor-mobile-input"
                type="tel"
                value={visitorMobile}
                onChange={(e) => setVisitorMobile(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addVisitor() } }}
                placeholder="Mobile (optional)"
                style={{
                  flex: 1,
                  fontSize: '0.875rem',
                  border: '1px solid #c7d7fd',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 12px',
                  background: 'white',
                  color: 'var(--text)',
                  outline: 'none',
                }}
              />
              <button
                onClick={addVisitor}
                style={{
                  background: 'var(--navy)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  padding: '8px 14px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={13} />
                Add Visitor
              </button>
            </div>
            <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginBottom: 14 }}>* Required fields</div>

            {/* Send via */}
            <div>
              <div style={{ fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                Send Pre-Registration Via
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {([
                  { id: 'email' as SendVia, label: 'Email', icon: <Mail size={13} /> },
                  { id: 'sms' as SendVia, label: 'SMS', icon: <MessageSquare size={13} /> },
                ] as { id: SendVia; label: string; icon: React.ReactNode }[]).map(({ id, label, icon }) => {
                  const active = sendVia.includes(id)
                  return (
                    <button
                      key={id}
                      onClick={() => toggleSendVia(id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '6px 14px',
                        borderRadius: 99,
                        fontSize: '0.8125rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        background: active ? 'var(--navy)' : 'white',
                        color: active ? 'white' : 'var(--text-muted)',
                        border: `1px solid ${active ? 'var(--navy)' : 'var(--border)'}`,
                        transition: 'all 0.15s',
                      }}
                    >
                      {icon}
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── Notes ── */}
        <div style={{ padding: '0 24px 24px' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', paddingTop: 8, flexShrink: 0 }}>✏️</div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes or instructions for visitors (e.g. bring photo ID, park in Level B1)…"
              rows={3}
              style={{
                flex: 1,
                fontSize: '0.875rem',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px 10px',
                color: 'var(--text)',
                background: 'var(--surface)',
                outline: 'none',
                resize: 'vertical',
                lineHeight: 1.5,
                fontFamily: 'inherit',
              }}
            />
          </div>
        </div>

        {/* ── Footer buttons ── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
            padding: '16px 24px',
            borderTop: '1px solid var(--border)',
            background: 'var(--surface-alt)',
          }}
        >
          <button
            className="btn btn-ghost"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 20px',
              background: submitting ? '#374151' : 'var(--navy)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.875rem',
              fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {submitting ? (
              <>
                <span style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
                Sending…
              </>
            ) : (
              <>
                Save &amp; Send Pre-Registration Invites →
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  )
}
