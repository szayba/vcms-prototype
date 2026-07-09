/**
 * DocumentsPage — OCR processing queue and document verification
 */
import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Badge,
  Btn,
  Card,
  SearchInput,
  Pagination,
  EmptyState,
  useToast,
} from '../components/ui'
import { api, DEMO_MODE } from '../lib/api'
import { formatRelative } from '../lib/format'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { motion } from 'framer-motion'
import {
  FileText,
  RefreshCw,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

type OcrStatus = 'queued' | 'processing' | 'done' | 'failed'

interface OcrJob {
  id: string
  contractor_name: string
  contractor_company: string
  document_type: string
  submitted_at: string
  status: OcrStatus
  reviewer: string | null
}

interface OcrJobsResponse {
  items: OcrJob[]
  total: number
  page: number
  page_size: number
}

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_JOBS: OcrJob[] = [
  { id: 'j1', contractor_name: 'Alex Patel', contractor_company: 'Patel Plumbing', document_type: 'Trade License', submitted_at: new Date(Date.now() - 3600000).toISOString(), status: 'done', reviewer: null },
  { id: 'j2', contractor_name: 'Grace Wilson', contractor_company: 'Wilson Fire Safety', document_type: 'Public Liability Insurance', submitted_at: new Date(Date.now() - 7200000).toISOString(), status: 'queued', reviewer: null },
  { id: 'j3', contractor_name: 'Ryan Mitchell', contractor_company: 'Mitchell HVAC', document_type: 'Safety Management Plan', submitted_at: new Date(Date.now() - 14400000).toISOString(), status: 'processing', reviewer: null },
  { id: 'j4', contractor_name: 'Chloe Edwards', contractor_company: 'Edwards HVAC', document_type: 'Trade License', submitted_at: new Date(Date.now() - 86400000).toISOString(), status: 'failed', reviewer: null },
  { id: 'j5', contractor_name: 'Daniel Hughes', contractor_company: 'Hughes Fire', document_type: 'Public Liability Insurance', submitted_at: new Date(Date.now() - 172800000).toISOString(), status: 'done', reviewer: 'J. Smith' },
]

const DOC_TYPES = ['All Types', 'Trade License', 'Public Liability Insurance', 'Safety Management Plan']
const PAGE_SIZE = 10

// ─── Inline status badge ──────────────────────────────────────────────────────

function OcrStatusBadge({ status }: { status: OcrStatus }) {
  if (status === 'queued') return <Badge variant="amber" showDot>Queued</Badge>
  if (status === 'processing') {
    return (
      <Badge variant="blue">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Loader2 size={11} style={{ animation: 'spin 1s linear infinite' }} aria-hidden="true" />
          Processing
        </span>
      </Badge>
    )
  }
  if (status === 'done') return <Badge variant="green" showDot>Done</Badge>
  if (status === 'failed') return <Badge variant="red" showDot>Failed</Badge>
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DocumentsPage() {
  usePageTitle('Documents')
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [jobs, setJobs] = useState<OcrJob[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [docTypeFilter, setDocTypeFilter] = useState('All Types')

  async function loadJobs() {
    setLoading(true)
    try {
      if (DEMO_MODE) {
        await new Promise((r) => setTimeout(r, 350))
        setJobs(DEMO_JOBS)
        setTotal(DEMO_JOBS.length)
      } else {
        const res = await api.get<OcrJobsResponse>('/api/v1/ocr/jobs', {
          page,
          page_size: PAGE_SIZE,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: search || undefined,
        })
        setJobs(res.items)
        setTotal(res.total)
      }
    } catch {
      showToast('Failed to load document jobs', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadJobs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter])

  // Client-side filtering for demo mode
  const filtered = useMemo(() => {
    if (!DEMO_MODE) return jobs
    return jobs.filter((j) => {
      const q = search.toLowerCase()
      const matchSearch =
        !search ||
        j.contractor_name.toLowerCase().includes(q) ||
        j.contractor_company.toLowerCase().includes(q) ||
        j.document_type.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'all' || j.status === statusFilter
      const matchType = docTypeFilter === 'All Types' || j.document_type === docTypeFilter
      return matchSearch && matchStatus && matchType
    })
  }, [jobs, search, statusFilter, docTypeFilter])

  // Stats computed from full demo set or live jobs
  const stats = useMemo(() => {
    const src = DEMO_MODE ? DEMO_JOBS : jobs
    return {
      pending:    src.filter((j) => j.status === 'queued').length,
      processing: src.filter((j) => j.status === 'processing').length,
      approved:   src.filter((j) => j.status === 'done').length,
      failed:     src.filter((j) => j.status === 'failed').length,
    }
  }, [jobs])

  const displayRows = DEMO_MODE
    ? filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    : filtered
  const totalPages = Math.max(1, Math.ceil((DEMO_MODE ? filtered.length : total) / PAGE_SIZE))

  return (
    <div className="page">
      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Documents</h1>
          <p className="page-sub">OCR processing queue and document verification</p>
        </div>
        <div className="page-actions">
          <Btn
            variant="ghost"
            size="sm"
            icon={<RefreshCw size={14} />}
            onClick={loadJobs}
            disabled={loading}
          >
            Refresh
          </Btn>
        </div>
      </div>

      <div className="page-body">
        {/* ── Stats row ── */}
        <div className="kpi-grid" style={{ marginBottom: '20px' }}>
          <StatCard label="Pending Review"  value={stats.pending}    icon={<Clock size={18} />}        color="var(--amber)" />
          <StatCard label="Processing"      value={stats.processing} icon={<Loader2 size={18} />}      color="var(--blue)" />
          <StatCard label="Approved"        value={stats.approved}   icon={<CheckCircle size={18} />}  color="var(--green)" />
          <StatCard label="Failed"          value={stats.failed}     icon={<XCircle size={18} />}      color="var(--red)" />
        </div>

        {/* ── Filters ── */}
        <div className="filter-row" style={{ marginBottom: '16px' }}>
          <SearchInput
            value={search}
            onChange={(v) => { setSearch(v); setPage(1) }}
            placeholder="Search contractor or document…"
          />
          <select
            className="field-input"
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            style={{ width: 'auto', minWidth: '140px' }}
          >
            <option value="all">All Statuses</option>
            <option value="queued">Queued</option>
            <option value="processing">Processing</option>
            <option value="done">Done</option>
            <option value="failed">Failed</option>
          </select>
          <select
            className="field-input"
            value={docTypeFilter}
            onChange={(e) => { setDocTypeFilter(e.target.value); setPage(1) }}
            style={{ width: 'auto', minWidth: '185px' }}
          >
            {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* ── Table ── */}
        <Card padding="none">
          {loading ? (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Contractor</th><th>Document Type</th><th>Submitted</th>
                    <th>Status</th><th>Reviewer</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} aria-hidden="true">
                      {Array.from({ length: 6 }).map((__, j) => (
                        <td key={j}><div className="skeleton skeleton-text" style={{ width: `${50 + (i + j) * 7 % 35}%` }} /></td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : displayRows.length === 0 ? (
            <div style={{ padding: '20px' }}>
              <EmptyState
                icon={<FileText size={22} />}
                title="No document jobs found"
                subtitle="Try adjusting your search or status filter."
              />
            </div>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Contractor</th>
                    <th>Document Type</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Reviewer</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((job, idx) => (
                    <motion.tr
                      key={job.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.12, delay: idx * 0.03 }}
                    >
                      <td>
                        <div style={{ fontWeight: 500, lineHeight: 1.3 }}>{job.contractor_name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{job.contractor_company}</div>
                      </td>
                      <td>{job.document_type}</td>
                      <td style={{ color: 'var(--text-sub)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                        {formatRelative(job.submitted_at)}
                      </td>
                      <td><OcrStatusBadge status={job.status} /></td>
                      <td style={{ color: job.reviewer ? 'var(--text)' : 'var(--text-muted)' }}>
                        {job.reviewer ?? '—'}
                      </td>
                      <td>
                        <Btn
                          variant="ghost"
                          size="sm"
                          onClick={() => navigate(`/documents/${job.id}`)}
                        >
                          Review
                        </Btn>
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
    </div>
  )
}
