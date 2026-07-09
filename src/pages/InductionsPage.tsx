/**
 * InductionsPage — site induction tracking and management
 */
import { useState, useEffect, useMemo } from 'react'
import {
  Badge,
  Btn,
  Card,
  Modal,
  SearchInput,
  Pagination,
  EmptyState,
  useToast,
} from '../components/ui'
import { api, DEMO_MODE } from '../lib/api'
import { formatDate } from '../lib/format'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { motion } from 'framer-motion'
import {
  GraduationCap,
  CheckCircle,
  Clock,
  AlertTriangle,
  Send,
  Eye,
  RefreshCw,
  Plus,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

type InductionStatus = 'complete' | 'pending' | 'overdue'

interface Induction {
  id: string
  contractor_name: string
  contractor_company: string
  site: string
  sent_at: string
  completed_at: string | null
  status: InductionStatus
  expiry: string | null
}

interface InductionsResponse {
  items: Induction[]
  total: number
  page: number
  page_size: number
}

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_INDUCTIONS: Induction[] = [
  { id: 'i1', contractor_name: 'Alex Patel', contractor_company: 'Patel Plumbing', site: 'HQ', sent_at: '2026-06-01T00:00:00Z', completed_at: '2026-06-05T00:00:00Z', status: 'complete', expiry: '2027-06-05T00:00:00Z' },
  { id: 'i2', contractor_name: 'Sophie Anderson', contractor_company: 'Anderson Civil', site: 'HQ', sent_at: '2026-06-10T00:00:00Z', completed_at: '2026-06-12T00:00:00Z', status: 'complete', expiry: '2027-06-12T00:00:00Z' },
  { id: 'i3', contractor_name: 'Grace Wilson', contractor_company: 'Wilson Fire Safety', site: 'CBD Office', sent_at: '2026-06-20T00:00:00Z', completed_at: null, status: 'pending', expiry: null },
  { id: 'i4', contractor_name: 'Chloe Edwards', contractor_company: 'Edwards HVAC', site: 'Warehouse', sent_at: '2026-05-15T00:00:00Z', completed_at: null, status: 'overdue', expiry: null },
  { id: 'i5', contractor_name: 'Daniel Hughes', contractor_company: 'Hughes Fire', site: 'HQ', sent_at: '2026-06-25T00:00:00Z', completed_at: null, status: 'pending', expiry: null },
]

const SITES = ['All Sites', 'HQ', 'CBD Office', 'Warehouse']
const PAGE_SIZE = 10

// ─── Status badge ─────────────────────────────────────────────────────────────

function InductionStatusBadge({ status }: { status: InductionStatus }) {
  if (status === 'complete') return <Badge variant="green" showDot>Complete</Badge>
  if (status === 'pending')  return <Badge variant="amber" showDot>Pending</Badge>
  if (status === 'overdue')  return <Badge variant="red"   showDot>Overdue</Badge>
  return <Badge variant="ghost">{status}</Badge>
}

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string
  value: number
  icon: React.ReactNode
  color: string
}) {
  return (
    <Card padding="sm">
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ color }} aria-hidden="true">{icon}</span>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, whiteSpace: 'nowrap' }}>{label}</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color, lineHeight: 1.2 }}>{value}</div>
        </div>
      </div>
    </Card>
  )
}

// ─── Batch send modal ─────────────────────────────────────────────────────────

interface BatchSendModalProps {
  open: boolean
  onClose: () => void
  onSent: () => void
}

function BatchSendModal({ open, onClose, onSent }: BatchSendModalProps) {
  const { showToast } = useToast()
  const [emails, setEmails] = useState('')
  const [site, setSite] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSend() {
    if (!emails.trim() || !site) return
    setSending(true)
    try {
      if (!DEMO_MODE) {
        await api.post('/api/v1/inductions', {
          emails: emails.split(',').map((e) => e.trim()).filter(Boolean),
          site,
          message: message || undefined,
        })
      } else {
        await new Promise((r) => setTimeout(r, 700))
      }
      showToast('Inductions sent successfully', 'success')
      setEmails('')
      setSite('')
      setMessage('')
      onSent()
      onClose()
    } catch {
      showToast('Failed to send inductions', 'error')
    } finally {
      setSending(false)
    }
  }

  const canSend = emails.trim().length > 0 && site.length > 0

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Batch Send Induction"
      size="default"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose} disabled={sending}>Cancel</Btn>
          <Btn
            variant="primary"
            icon={<Send size={14} />}
            loading={sending}
            disabled={!canSend}
            onClick={handleSend}
          >
            Send Inductions
          </Btn>
        </>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div className="field">
          <label className="field-label" htmlFor="induction-emails">
            Contractor Emails <span aria-hidden="true" className="required"> *</span>
          </label>
          <textarea
            id="induction-emails"
            className="field-input"
            rows={3}
            placeholder="Enter contractor emails separated by commas…"
            value={emails}
            onChange={(e) => setEmails(e.target.value)}
            style={{ resize: 'vertical', fontFamily: 'inherit', fontSize: '0.875rem' }}
          />
          <span className="field-hint" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
            e.g. alex@patel.com, grace@wilsonfire.com.au
          </span>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="induction-site">
            Site <span aria-hidden="true" className="required"> *</span>
          </label>
          <select
            id="induction-site"
            className="field-input"
            value={site}
            onChange={(e) => setSite(e.target.value)}
          >
            <option value="">Select a site…</option>
            {SITES.filter((s) => s !== 'All Sites').map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="induction-message">Custom Message</label>
          <textarea
            id="induction-message"
            className="field-input"
            rows={4}
            placeholder="Optional message to include with the induction email…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{ resize: 'vertical', fontFamily: 'inherit', fontSize: '0.875rem' }}
          />
        </div>
      </div>
    </Modal>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InductionsPage() {
  usePageTitle('Inductions')
  const { showToast } = useToast()

  const [inductions, setInductions] = useState<Induction[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [siteFilter, setSiteFilter] = useState('All Sites')
  const [batchOpen, setBatchOpen] = useState(false)

  async function loadInductions() {
    setLoading(true)
    try {
      if (DEMO_MODE) {
        await new Promise((r) => setTimeout(r, 350))
        setInductions(DEMO_INDUCTIONS)
        setTotal(DEMO_INDUCTIONS.length)
      } else {
        const res = await api.get<InductionsResponse>('/api/v1/inductions', {
          page,
          page_size: PAGE_SIZE,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          site: siteFilter !== 'All Sites' ? siteFilter : undefined,
          search: search || undefined,
        })
        setInductions(res.items)
        setTotal(res.total)
      }
    } catch {
      showToast('Failed to load inductions', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInductions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, siteFilter])

  // Client-side filtering for demo mode
  const filtered = useMemo(() => {
    if (!DEMO_MODE) return inductions
    const q = search.toLowerCase()
    return inductions.filter((i) => {
      const matchSearch =
        !search ||
        i.contractor_name.toLowerCase().includes(q) ||
        i.contractor_company.toLowerCase().includes(q) ||
        i.site.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'all' || i.status === statusFilter
      const matchSite = siteFilter === 'All Sites' || i.site === siteFilter
      return matchSearch && matchStatus && matchSite
    })
  }, [inductions, search, statusFilter, siteFilter])

  // Stats from full demo set or live data
  const stats = useMemo(() => {
    const src = DEMO_MODE ? DEMO_INDUCTIONS : inductions
    return {
      complete: src.filter((i) => i.status === 'complete').length,
      pending:  src.filter((i) => i.status === 'pending').length,
      overdue:  src.filter((i) => i.status === 'overdue').length,
    }
  }, [inductions])

  async function handleResend(induction: Induction) {
    try {
      if (!DEMO_MODE) {
        await api.patch(`/api/v1/inductions/${induction.id}`, { action: 'resend' })
      } else {
        await new Promise((r) => setTimeout(r, 400))
      }
      showToast(`Induction resent to ${induction.contractor_name}`, 'success')
    } catch {
      showToast('Failed to resend induction', 'error')
    }
  }

  const displayRows = DEMO_MODE
    ? filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filtered
  const totalPages = Math.max(1, Math.ceil((DEMO_MODE ? filtered.length : total) / PAGE_SIZE))

  return (
    <div className="page">
      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Inductions</h1>
          <p className="page-sub">Track site induction completion for all contractors</p>
        </div>
        <div className="page-actions">
          <Btn
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} />}
            onClick={loadInductions}
            disabled={loading}
          >
            Refresh
          </Btn>
          <Btn
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setBatchOpen(true)}
          >
            Batch Send Induction
          </Btn>
        </div>
      </div>

      <div className="page-body">
        {/* ── Stats row ── */}
        <div className="kpi-grid" style={{ marginBottom: '20px' }}>
          <StatCard label="Complete" value={stats.complete} icon={<CheckCircle size={18} />} color="var(--green)" />
          <StatCard label="Pending"  value={stats.pending}  icon={<Clock size={18} />}       color="var(--amber)" />
          <StatCard label="Overdue"  value={stats.overdue}  icon={<AlertTriangle size={18} />} color="var(--red)" />
        </div>

        {/* ── Filters ── */}
        <div className="filter-row" style={{ marginBottom: '16px' }}>
          <SearchInput
            value={search}
            onChange={(v) => { setSearch(v); setPage(1) }}
            placeholder="Search contractor or site…"
          />
          <select
            className="field-input"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            style={{ width: 'auto', minWidth: '140px' }}
          >
            <option value="all">All Statuses</option>
            <option value="complete">Complete</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
          <select
            className="field-input"
            value={siteFilter}
            onChange={(e) => { setSiteFilter(e.target.value); setPage(1) }}
            style={{ width: 'auto', minWidth: '140px' }}
          >
            {SITES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* ── Table ── */}
        <Card padding="none">
          {loading ? (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Contractor</th><th>Site</th><th>Sent Date</th>
                    <th>Completed</th><th>Expiry</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} aria-hidden="true">
                      {Array.from({ length: 7 }).map((__, j) => (
                        <td key={j}><div className="skeleton skeleton-text" style={{ width: `${48 + (i + j) * 9 % 38}%` }} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : displayRows.length === 0 ? (
            <div style={{ padding: '20px' }}>
              <EmptyState
                icon={<GraduationCap size={22} />}
                title="No inductions found"
                subtitle="Try adjusting your search or filters, or send a new batch induction."
                action={{ label: 'Batch Send Induction', onClick: () => setBatchOpen(true) }}
              />
            </div>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Contractor</th>
                    <th>Site</th>
                    <th>Sent Date</th>
                    <th>Completed</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((ind, idx) => (
                    <motion.tr
                      key={ind.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.12, delay: idx * 0.03 }}
                    >
                      <td>
                        <div style={{ fontWeight: 500, lineHeight: 1.3 }}>{ind.contractor_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ind.contractor_company}</div>
                      </td>
                      <td>{ind.site}</td>
                      <td style={{ fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>{formatDate(ind.sent_at)}</td>
                      <td style={{ fontSize: '0.8125rem', color: ind.completed_at ? 'var(--text)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {ind.completed_at ? formatDate(ind.completed_at) : '—'}
                      </td>
                      <td style={{ fontSize: '0.8125rem', color: ind.expiry ? 'var(--text)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {ind.expiry ? formatDate(ind.expiry) : '—'}
                      </td>
                      <td><InductionStatusBadge status={ind.status} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {(ind.status === 'pending' || ind.status === 'overdue') && (
                            <Btn
                              variant="ghost"
                              size="sm"
                              icon={<Send size={12} />}
                              onClick={() => handleResend(ind)}
                              title="Resend induction"
                            >
                              Resend
                            </Btn>
                          )}
                          <Btn
                            variant="ghost"
                            size="sm"
                            icon={<Eye size={12} />}
                            title="View induction details"
                          >
                            View
                          </Btn>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)' }}>
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={setPage}
                pageSize={PAGE_SIZE}
                total={DEMO_MODE ? filtered.length : total}
              />
            </div>
          )}
        </Card>
      </div>

      {/* ── Batch send modal ── */}
      <BatchSendModal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        onSent={loadInductions}
      />
    </div>
  )
}
