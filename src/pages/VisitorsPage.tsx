import { useState, useEffect } from 'react'
import { Modal, Alert, DataTable, FormField, StatusBadge, SearchInput, Pagination, EmptyState, ConfirmDialog, useToast } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { api } from '../lib/api'
import { formatDate, formatDateTime, formatRelative, initials } from '../lib/format'
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import {
  Users, UserCheck, UserX, Clock, Plus, X, ChevronRight, Home,
  Mail, Building2, Phone, Calendar, MapPin, User, LogIn, LogOut,
  CheckCircle, Circle, AlertCircle, XCircle
} from 'lucide-react'

const DEMO_VISITORS = [
  { id: '1', visitor_name: 'Emma Thompson', visitor_email: 'emma@acmecorp.com', visitor_company: 'Acme Corp', host_name: 'Sarah Chen', visit_type: 'Business Meeting', scheduled_at: new Date(Date.now() + 3600000).toISOString(), status: 'approved', site: 'HQ' },
  { id: '2', visitor_name: 'James Wilson', visitor_email: 'jwilson@techco.com', visitor_company: 'TechCo', host_name: 'Mike Rodriguez', visit_type: 'Interview', scheduled_at: new Date(Date.now() - 1800000).toISOString(), status: 'checked-in', site: 'HQ' },
  { id: '3', visitor_name: 'Priya Sharma', visitor_email: 'priya@designstudio.com', visitor_company: 'Design Studio', host_name: 'Lucy Park', visit_type: 'Contractor Meeting', scheduled_at: new Date(Date.now() - 7200000).toISOString(), status: 'checked-out', site: 'CBD Office' },
  { id: '4', visitor_name: 'David Koch', visitor_email: 'dkoch@logisticsinc.com', visitor_company: 'Logistics Inc', host_name: 'Tom Barrett', visit_type: 'Delivery', scheduled_at: new Date(Date.now() + 86400000).toISOString(), status: 'invited', site: 'Warehouse' },
  { id: '5', visitor_name: 'Olivia Chen', visitor_email: 'ochen@consulting.com', visitor_company: 'OC Consulting', host_name: 'Sarah Chen', visit_type: 'Business Meeting', scheduled_at: new Date(Date.now() + 172800000).toISOString(), status: 'pending', site: 'HQ' },
]

type Visitor = typeof DEMO_VISITORS[0]

type InviteFormData = {
  full_name: string
  email: string
  company: string
  phone: string
  host_name: string
  visit_type: string
  scheduled_date: string
  scheduled_time: string
  site: string
  purpose: string
}

const EMPTY_FORM: InviteFormData = {
  full_name: '',
  email: '',
  company: '',
  phone: '',
  host_name: '',
  visit_type: 'Business Meeting',
  scheduled_date: '',
  scheduled_time: '',
  site: 'HQ',
  purpose: '',
}

const STATUS_TABS = [
  { label: 'All', value: '' },
  { label: 'Approved', value: 'approved' },
  { label: 'Checked In', value: 'checked-in' },
  { label: 'Checked Out', value: 'checked-out' },
  { label: 'Pending', value: 'pending' },
  { label: 'Invited', value: 'invited' },
]

const TIMELINE_STEPS = [
  { key: 'invited', label: 'Invited' },
  { key: 'approved', label: 'Approved' },
  { key: 'checked-in', label: 'Checked In' },
  { key: 'checked-out', label: 'Checked Out' },
]

const STEP_ORDER: Record<string, number> = {
  invited: 0,
  pending: 0,
  approved: 1,
  'checked-in': 2,
  'checked-out': 3,
}

function AvatarCircle({ name }: { name: string }) {
  return (
    <div style={{
      background: 'var(--navy)',
      color: '#fff',
      borderRadius: '50%',
      width: 36,
      height: 36,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: 13,
      fontWeight: 600,
      flexShrink: 0,
    }}>
      {initials(name)}
    </div>
  )
}

function SkeletonRow() {
  return (
    <tr>
      {[1, 2, 3, 4, 5, 6].map(i => (
        <td key={i} style={{ padding: '12px 16px' }}>
          <div className="skeleton" style={{ height: 16, borderRadius: 4, width: i === 1 ? 160 : i === 6 ? 80 : 100 }} />
        </td>
      ))}
    </tr>
  )
}

export default function VisitorsPage() {
  usePageTitle('Visitors')
  const { showToast } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()

  const [visitors, setVisitors] = useState<Visitor[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteStep, setInviteStep] = useState(1)
  const [formData, setFormData] = useState<InviteFormData>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (searchParams.get('action') === 'invite') {
      setShowInviteModal(true)
    }
  }, [searchParams])

  async function fetchVisitors() {
    setLoading(true)
    try {
      const res = await api.get('/api/v1/visits')
      setVisitors(res.data ?? DEMO_VISITORS)
    } catch {
      setVisitors(DEMO_VISITORS)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisitors()
  }, [])

  const filtered = visitors.filter(v => {
    const matchesSearch =
      !search ||
      v.visitor_name.toLowerCase().includes(search.toLowerCase()) ||
      v.visitor_email.toLowerCase().includes(search.toLowerCase()) ||
      v.visitor_company.toLowerCase().includes(search.toLowerCase()) ||
      v.host_name.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = !statusFilter || v.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalCount = visitors.length
  const checkedInCount = visitors.filter(v => v.status === 'checked-in').length
  const approvedCount = visitors.filter(v => v.status === 'approved').length
  const pendingCount = visitors.filter(v => v.status === 'pending').length

  function handleCheckIn(visitor: Visitor, e: React.MouseEvent) {
    e.stopPropagation()
    const updated = { ...visitor, status: 'checked-in' }
    setVisitors(prev => prev.map(v => v.id === visitor.id ? updated : v))
    if (selectedVisitor?.id === visitor.id) setSelectedVisitor(updated)
    showToast(`${visitor.visitor_name} has been checked in.`, 'success')
  }

  function handleCheckOut(visitor: Visitor, e: React.MouseEvent) {
    e.stopPropagation()
    const updated = { ...visitor, status: 'checked-out' }
    setVisitors(prev => prev.map(v => v.id === visitor.id ? updated : v))
    if (selectedVisitor?.id === visitor.id) setSelectedVisitor(updated)
    showToast(`${visitor.visitor_name} has been checked out.`, 'success')
  }

  function handleCancelVisit(visitor: Visitor) {
    setVisitors(prev => prev.map(v => v.id === visitor.id ? { ...v, status: 'cancelled' } : v))
    setSelectedVisitor(null)
    showToast(`Visit for ${visitor.visitor_name} has been cancelled.`, 'info')
  }

  function closeDrawer() {
    setSelectedVisitor(null)
  }

  function openInviteModal() {
    setShowInviteModal(true)
    setInviteStep(1)
    setFormData(EMPTY_FORM)
  }

  function closeInviteModal() {
    setShowInviteModal(false)
    setInviteStep(1)
    setFormData(EMPTY_FORM)
    if (searchParams.get('action') === 'invite') {
      const next = new URLSearchParams(searchParams)
      next.delete('action')
      setSearchParams(next)
    }
  }

  function updateForm(field: keyof InviteFormData, value: string) {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  async function handleInviteSubmit() {
    setSubmitting(true)
    try {
      await api.post('/api/v1/visits', {
        visitor_name: formData.full_name,
        visitor_email: formData.email,
        visitor_company: formData.company,
        phone: formData.phone,
        host_name: formData.host_name,
        visit_type: formData.visit_type,
        scheduled_at:
          formData.scheduled_date && formData.scheduled_time
            ? new Date(`${formData.scheduled_date}T${formData.scheduled_time}`).toISOString()
            : new Date().toISOString(),
        site: formData.site,
        purpose: formData.purpose,
        status: 'invited',
      })
      showToast(`Invitation sent to ${formData.full_name}.`, 'success')
    } catch {
      const newVisitor: Visitor = {
        id: String(Date.now()),
        visitor_name: formData.full_name,
        visitor_email: formData.email,
        visitor_company: formData.company,
        host_name: formData.host_name,
        visit_type: formData.visit_type,
        scheduled_at:
          formData.scheduled_date && formData.scheduled_time
            ? new Date(`${formData.scheduled_date}T${formData.scheduled_time}`).toISOString()
            : new Date().toISOString(),
        status: 'invited',
        site: formData.site,
      }
      setVisitors(prev => [newVisitor, ...prev])
      showToast(`Invitation created for ${formData.full_name}.`, 'success')
    } finally {
      setSubmitting(false)
      closeInviteModal()
    }
  }

  const currentStepIndex = selectedVisitor ? (STEP_ORDER[selectedVisitor.status] ?? 0) : -1
  const hasFilters = search || statusFilter

  return (
    <div className="page">

      {/* Page Header */}
      <div className="page-head">
        <div className="page-head-left">
          <nav style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>
            <Link to="/" style={{ color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Home size={13} /> Home
            </Link>
            <ChevronRight size={13} />
            <span style={{ color: 'var(--text)' }}>Visitors</span>
          </nav>
          <h1 className="page-title">Visitors</h1>
          <p className="page-sub">Manage visitor invitations, check-ins and check-outs</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={openInviteModal} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Plus size={16} /> Invite Visitor
          </button>
        </div>
      </div>

      <div className="page-body">

        {/* KPI Stats Row */}
        <div className="kpi-grid" style={{ marginBottom: 24 }}>
          <div
            className="kpi-card"
            style={{ cursor: 'pointer', outline: !statusFilter ? '2px solid var(--brand)' : 'none', outlineOffset: 2 }}
            onClick={() => setStatusFilter('')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Users size={20} color="var(--brand)" />
              <div>
                <div className="kpi-value">{totalCount}</div>
                <div className="kpi-label">Total Visitors</div>
              </div>
            </div>
          </div>
          <div
            className="kpi-card"
            style={{ cursor: 'pointer', outline: statusFilter === 'checked-in' ? '2px solid #16a34a' : 'none', outlineOffset: 2 }}
            onClick={() => setStatusFilter('checked-in')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCheck size={20} color="#16a34a" />
              <div>
                <div className="kpi-value">{checkedInCount}</div>
                <div className="kpi-label">Checked In</div>
              </div>
            </div>
          </div>
          <div
            className="kpi-card"
            style={{ cursor: 'pointer', outline: statusFilter === 'approved' ? '2px solid #2563eb' : 'none', outlineOffset: 2 }}
            onClick={() => setStatusFilter('approved')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={20} color="#2563eb" />
              <div>
                <div className="kpi-value">{approvedCount}</div>
                <div className="kpi-label">Approved</div>
              </div>
            </div>
          </div>
          <div
            className="kpi-card"
            style={{ cursor: 'pointer', outline: statusFilter === 'pending' ? '2px solid #d97706' : 'none', outlineOffset: 2 }}
            onClick={() => setStatusFilter('pending')}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Clock size={20} color="#d97706" />
              <div>
                <div className="kpi-value">{pendingCount}</div>
                <div className="kpi-label">Pending</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div className="filter-row" style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <SearchInput
              value={search}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
              placeholder="Search visitors, hosts, companies..."
              style={{ minWidth: 240 }}
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STATUS_TABS.map(tab => (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 20,
                    border: '1px solid var(--border)',
                    background: statusFilter === tab.value ? 'var(--navy)' : 'transparent',
                    color: statusFilter === tab.value ? '#fff' : 'var(--text-sub)',
                    fontSize: 13,
                    cursor: 'pointer',
                    fontWeight: statusFilter === tab.value ? 600 : 400,
                    transition: 'all 0.15s',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {hasFilters && (
              <button
                onClick={() => { setSearch(''); setStatusFilter('') }}
                style={{ fontSize: 13, color: 'var(--brand)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
              >
                <XCircle size={14} /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Visitors Table */}
        <div className="card">
          <div className="tbl-wrap">
            <table className="tbl" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Visitor', 'Host', 'Visit Type', 'Scheduled', 'Status', 'Actions'].map(col => (
                    <th key={col} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <>
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                  </>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 40 }}>
                      <EmptyState
                        icon={<Users size={32} color="var(--text-muted)" />}
                        title="No visitors found"
                        description={hasFilters ? 'Try adjusting your search or filters.' : 'Invite a visitor to get started.'}
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.map(visitor => (
                    <tr
                      key={visitor.id}
                      onClick={() => setSelectedVisitor(visitor)}
                      style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.1s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <AvatarCircle name={visitor.visitor_name} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{visitor.visitor_name}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{visitor.visitor_company}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{visitor.visitor_email}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: 'var(--text)' }}>{visitor.host_name}</td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: 'var(--text-sub)' }}>{visitor.visit_type}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-sub)' }}>{formatDateTime(visitor.scheduled_at)}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <StatusBadge status={visitor.status as any} />
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                          {visitor.status === 'approved' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={e => handleCheckIn(visitor, e)}
                              style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                            >
                              <LogIn size={13} /> Check In
                            </button>
                          )}
                          {visitor.status === 'checked-in' && (
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={e => handleCheckOut(visitor, e)}
                              style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}
                            >
                              <LogOut size={13} /> Check Out
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detail Drawer */}
      <AnimatePresence>
        {selectedVisitor && (
          <>
            <div
              className="drawer-overlay"
              onClick={closeDrawer}
              style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 40 }}
            />
            <motion.div
              className="drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              style={{
                position: 'fixed',
                top: 0,
                right: 0,
                height: '100vh',
                width: 420,
                background: 'var(--surface)',
                zIndex: 50,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '-4px 0 24px rgba(0,0,0,0.12)',
              }}
            >
              {/* Drawer Header */}
              <div className="drawer-header" style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>{selectedVisitor.visitor_name}</h2>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>{selectedVisitor.visitor_company}</p>
                </div>
                <button
                  onClick={closeDrawer}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, borderRadius: 6, display: 'flex' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="drawer-body" style={{ flex: 1, overflowY: 'auto', padding: 24 }}>

                {/* Visitor Info Card */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24, padding: 16, background: 'var(--bg)', borderRadius: 10 }}>
                  <div style={{
                    background: 'var(--navy)',
                    color: '#fff',
                    borderRadius: '50%',
                    width: 52,
                    height: 52,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}>
                    {initials(selectedVisitor.visitor_name)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>{selectedVisitor.visitor_name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-sub)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Building2 size={12} /> {selectedVisitor.visitor_company}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Mail size={12} /> {selectedVisitor.visitor_email}
                    </div>
                  </div>
                </div>

                {/* Visit Details */}
                <div style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, marginTop: 0 }}>
                    Visit Details
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}><User size={13} /> Host</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{selectedVisitor.host_name}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}><AlertCircle size={13} /> Visit Type</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{selectedVisitor.visit_type}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={13} /> Site</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{selectedVisitor.site}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}><Calendar size={13} /> Scheduled</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{formatDateTime(selectedVisitor.scheduled_at)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, alignItems: 'center' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Status</span>
                      <StatusBadge status={selectedVisitor.status as any} />
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div style={{ marginBottom: 24 }}>
                  <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 14, marginTop: 0 }}>
                    Timeline
                  </h3>
                  <div className="timeline" style={{ display: 'flex', flexDirection: 'column' }}>
                    {TIMELINE_STEPS.map((step, idx) => {
                      const isDone = idx < currentStepIndex
                      const isActive = idx === currentStepIndex
                      const isLast = idx === TIMELINE_STEPS.length - 1
                      return (
                        <div key={step.key} className="tl-item" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, paddingBottom: isLast ? 0 : 16, position: 'relative' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <div style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              background: isDone ? '#16a34a' : isActive ? 'var(--brand)' : 'var(--border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              transition: 'background 0.2s',
                            }}>
                              {isDone
                                ? <CheckCircle size={14} color="#fff" />
                                : isActive
                                  ? <Circle size={14} color="#fff" fill="#fff" />
                                  : <Circle size={14} color="var(--text-muted)" />
                              }
                            </div>
                            {!isLast && (
                              <div style={{ width: 2, flex: 1, minHeight: 20, background: isDone ? '#16a34a' : 'var(--border)', margin: '4px 0' }} />
                            )}
                          </div>
                          <div style={{ paddingTop: 3 }}>
                            <div style={{
                              fontSize: 14,
                              fontWeight: isActive ? 700 : isDone ? 600 : 400,
                              color: isDone || isActive ? 'var(--text)' : 'var(--text-muted)',
                            }}>
                              {step.label}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
                {selectedVisitor.status === 'approved' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={e => handleCheckIn(selectedVisitor, e)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}
                  >
                    <LogIn size={14} /> Check In
                  </button>
                )}
                {selectedVisitor.status === 'checked-in' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={e => handleCheckOut(selectedVisitor, e)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, justifyContent: 'center' }}
                  >
                    <LogOut size={14} /> Check Out
                  </button>
                )}
                {['approved', 'invited', 'pending'].includes(selectedVisitor.status) && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleCancelVisit(selectedVisitor)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <XCircle size={14} /> Cancel Visit
                  </button>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Invite Visitor Modal — 3-step wizard */}
      <AnimatePresence>
        {showInviteModal && (
          <Modal onClose={closeInviteModal} title="Invite Visitor">

            {/* Step Indicator */}
            <div className="steps" style={{ display: 'flex', alignItems: 'center', marginBottom: 28 }}>
              {['Visitor Info', 'Visit Details', 'Review & Send'].map((label, idx) => {
                const stepNum = idx + 1
                const isDone = inviteStep > stepNum
                const isActive = inviteStep === stepNum
                return (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                    <div
                      className={`step${isActive ? ' active' : ''}${isDone ? ' done' : ''}`}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}
                    >
                      <div style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: isDone ? '#16a34a' : isActive ? 'var(--brand)' : 'var(--border)',
                        color: isDone || isActive ? '#fff' : 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 13,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}>
                        {isDone ? <CheckCircle size={14} /> : stepNum}
                      </div>
                      <span style={{
                        fontSize: 13,
                        fontWeight: isActive ? 700 : 400,
                        color: isActive ? 'var(--text)' : 'var(--text-sub)',
                      }}>
                        {label}
                      </span>
                    </div>
                    {idx < 2 && (
                      <div style={{ flex: 1, height: 2, background: isDone ? '#16a34a' : 'var(--border)', margin: '0 8px' }} />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Step 1: Visitor Info */}
            {inviteStep === 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Full Name *</label>
                    <input
                      className="field-input"
                      type="text"
                      placeholder="Jane Smith"
                      value={formData.full_name}
                      onChange={e => updateForm('full_name', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Email *</label>
                    <input
                      className="field-input"
                      type="email"
                      placeholder="jane@company.com"
                      value={formData.email}
                      onChange={e => updateForm('email', e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Company</label>
                    <input
                      className="field-input"
                      type="text"
                      placeholder="Acme Corp"
                      value={formData.company}
                      onChange={e => updateForm('company', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Phone</label>
                    <input
                      className="field-input"
                      type="tel"
                      placeholder="+1 555 000 0000"
                      value={formData.phone}
                      onChange={e => updateForm('phone', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Visit Details */}
            {inviteStep === 2 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Host Name *</label>
                    <input
                      className="field-input"
                      type="text"
                      placeholder="Sarah Chen"
                      value={formData.host_name}
                      onChange={e => updateForm('host_name', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Visit Type</label>
                    <select
                      className="field-select"
                      value={formData.visit_type}
                      onChange={e => updateForm('visit_type', e.target.value)}
                    >
                      <option>Business Meeting</option>
                      <option>Interview</option>
                      <option>Contractor Meeting</option>
                      <option>Delivery</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>
                <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field">
                    <label className="field-label">Scheduled Date</label>
                    <input
                      className="field-input"
                      type="date"
                      value={formData.scheduled_date}
                      onChange={e => updateForm('scheduled_date', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label">Scheduled Time</label>
                    <input
                      className="field-input"
                      type="time"
                      value={formData.scheduled_time}
                      onChange={e => updateForm('scheduled_time', e.target.value)}
                    />
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">Site</label>
                  <select
                    className="field-select"
                    value={formData.site}
                    onChange={e => updateForm('site', e.target.value)}
                  >
                    <option>HQ</option>
                    <option>CBD Office</option>
                    <option>Warehouse</option>
                  </select>
                </div>
                <div className="field">
                  <label className="field-label">Purpose / Notes</label>
                  <textarea
                    className="field-textarea"
                    rows={3}
                    placeholder="Brief description of visit purpose..."
                    value={formData.purpose}
                    onChange={e => updateForm('purpose', e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Step 3: Review & Send */}
            {inviteStep === 3 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 10 }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Visitor Information
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      { label: 'Name', value: formData.full_name || '—' },
                      { label: 'Email', value: formData.email || '—' },
                      { label: 'Company', value: formData.company || '—' },
                      { label: 'Phone', value: formData.phone || '—' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                        <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                        <span style={{ color: 'var(--text)', fontWeight: 500 }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ padding: 16, background: 'var(--bg)', borderRadius: 10 }}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Visit Details
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[
                      { label: 'Host', value: formData.host_name || '—' },
                      { label: 'Visit Type', value: formData.visit_type },
                      { label: 'Date', value: formData.scheduled_date ? formatDate(new Date(formData.scheduled_date).toISOString()) : '—' },
                      { label: 'Time', value: formData.scheduled_time || '—' },
                      { label: 'Site', value: formData.site },
                      { label: 'Purpose', value: formData.purpose || '—' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, gap: 16 }}>
                        <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>{row.label}</span>
                        <span style={{ color: 'var(--text)', fontWeight: 500, textAlign: 'right' }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 28, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
              <button
                className="btn btn-ghost"
                onClick={inviteStep === 1 ? closeInviteModal : () => setInviteStep(s => s - 1)}
              >
                {inviteStep === 1 ? 'Cancel' : '← Back'}
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                {inviteStep < 3 ? (
                  <button
                    className="btn btn-primary"
                    onClick={() => setInviteStep(s => s + 1)}
                    disabled={inviteStep === 1 && (!formData.full_name || !formData.email)}
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    className="btn btn-primary"
                    onClick={handleInviteSubmit}
                    disabled={submitting}
                  >
                    {submitting ? 'Sending...' : 'Send Invitation'}
                  </button>
                )}
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}
