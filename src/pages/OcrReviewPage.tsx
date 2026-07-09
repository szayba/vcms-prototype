/**
 * OcrReviewPage — document verification review at /documents/:jobId
 */
import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Badge,
  Btn,
  Card,
  Modal,
  Alert,
  useToast,
} from '../components/ui'
import { api, DEMO_MODE } from '../lib/api'
import { formatRelative } from '../lib/format'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText,
  ChevronRight,
  Check,
  X,
  Edit2,
  RotateCcw,
  Building2,
  User,
  Save,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

type OcrStatus = 'queued' | 'processing' | 'done' | 'failed'

interface OcrJobSummary {
  license_number?: string
  license_type?: string
  issue_date?: string
  expiry_date?: string
  issuing_authority?: string
  holder_name?: string
  abn?: string
  endorsements?: string
  [key: string]: string | undefined
}

interface OcrJob {
  id: string
  contractor_name: string
  contractor_company: string
  document_type: string
  submitted_at: string
  status: OcrStatus
  summary: OcrJobSummary
}

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_JOB: OcrJob = {
  id: 'j1',
  contractor_name: 'Alex Patel',
  contractor_company: 'Patel Plumbing Pty Ltd',
  document_type: 'Trade License',
  submitted_at: new Date(Date.now() - 3600000).toISOString(),
  status: 'done',
  summary: {
    license_number: 'PB-2024-001847',
    license_type: 'Plumbing and Draining',
    issue_date: '2024-01-15',
    expiry_date: '2026-01-14',
    issuing_authority: 'NSW Fair Trading',
    holder_name: 'Alexander Patel',
    abn: '53 111 222 333',
    endorsements: 'Water supply, drainage and sanitary plumbing',
  },
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const FIELD_LABELS: Record<string, string> = {
  license_number:     'License Number',
  license_type:       'License Type',
  issue_date:         'Issue Date',
  expiry_date:        'Expiry Date',
  issuing_authority:  'Issuing Authority',
  holder_name:        'Holder Name',
  abn:                'ABN',
  endorsements:       'Endorsements',
}

function humanise(key: string): string {
  return FIELD_LABELS[key] ?? key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

function StatusBadgeInline({ status }: { status: OcrStatus }) {
  const map: Record<OcrStatus, { variant: 'amber' | 'blue' | 'green' | 'red' | 'ghost'; label: string }> = {
    queued:     { variant: 'amber', label: 'Queued' },
    processing: { variant: 'blue',  label: 'Processing' },
    done:       { variant: 'green', label: 'Verified' },
    failed:     { variant: 'red',   label: 'Failed' },
  }
  const { variant, label } = map[status] ?? { variant: 'ghost', label: status }
  return <Badge variant={variant} showDot>{label}</Badge>
}

// ─── Editable field row ───────────────────────────────────────────────────────

function EditableField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  function commit() {
    onChange(draft)
    setEditing(false)
  }

  function cancel() {
    setDraft(value)
    setEditing(false)
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1.5fr',
        alignItems: 'center',
        gap: '8px',
        padding: '10px 0',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontWeight: 500 }}>{label}</span>
      {editing ? (
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <input
            autoFocus
            className="field-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') cancel() }}
            style={{ flex: 1, fontSize: '0.875rem' }}
          />
          <button
            onClick={commit}
            title="Save"
            style={{ color: 'var(--green)', display: 'flex', alignItems: 'center', padding: '2px' }}
          >
            <Check size={15} />
          </button>
          <button
            onClick={cancel}
            title="Cancel"
            style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: '2px' }}
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 500, flex: 1, wordBreak: 'break-word' }}>{value || '—'}</span>
          <button
            onClick={() => { setDraft(value); setEditing(true) }}
            title="Edit field"
            style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', padding: '2px', opacity: 0.6, flexShrink: 0 }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.6')}
          >
            <Edit2 size={12} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Success overlay ──────────────────────────────────────────────────────────

function SuccessOverlay({ action }: { action: 'approved' | 'rejected' }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        padding: '48px 24px',
        textAlign: 'center',
      }}
    >
      <motion.div
        initial={{ scale: 0, rotate: -30 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: action === 'approved' ? 'var(--green)' : 'var(--red)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
        }}
      >
        {action === 'approved' ? <Check size={32} strokeWidth={3} /> : <X size={32} strokeWidth={3} />}
      </motion.div>
      <div>
        <div style={{ fontWeight: 700, fontSize: '1.125rem', marginBottom: '6px' }}>
          {action === 'approved' ? 'Document Approved' : 'Document Rejected'}
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          {action === 'approved'
            ? 'The contractor has been notified of the approval.'
            : 'The contractor has been notified and can resubmit.'}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function OcrReviewPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const { showToast } = useToast()

  usePageTitle('Review Document')

  const [job, setJob] = useState<OcrJob | null>(null)
  const [loading, setLoading] = useState(true)
  const [fields, setFields] = useState<OcrJobSummary>({})
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [actionResult, setActionResult] = useState<'approved' | 'rejected' | null>(null)

  // Reject modal state
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [rejecting, setRejecting] = useState(false)

  // Approve state
  const [approving, setApproving] = useState(false)

  async function loadJob() {
    setLoading(true)
    try {
      if (DEMO_MODE) {
        await new Promise((r) => setTimeout(r, 350))
        setJob(DEMO_JOB)
        setFields({ ...DEMO_JOB.summary })
      } else {
        const res = await api.get<OcrJob>(`/api/v1/ocr/jobs/${jobId}`)
        setJob(res)
        setFields({ ...res.summary })
      }
    } catch {
      showToast('Failed to load document', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadJob() }, [jobId]) // eslint-disable-line react-hooks/exhaustive-deps

  function updateField(key: string, value: string) {
    setFields((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  async function saveChanges() {
    setSaving(true)
    try {
      if (!DEMO_MODE) {
        await api.patch(`/api/v1/ocr/jobs/${jobId}`, { summary: fields })
      } else {
        await new Promise((r) => setTimeout(r, 500))
      }
      setDirty(false)
      showToast('Changes saved', 'success')
    } catch {
      showToast('Failed to save changes', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleApprove() {
    setApproving(true)
    try {
      if (!DEMO_MODE) {
        await api.patch(`/api/v1/ocr/jobs/${jobId}`, { status: 'approved' })
      } else {
        await new Promise((r) => setTimeout(r, 600))
      }
      setActionResult('approved')
      showToast('Document approved — contractor notified', 'success')
    } catch {
      showToast('Failed to approve document', 'error')
    } finally {
      setApproving(false)
    }
  }

  async function handleReject() {
    if (!rejectReason.trim()) return
    setRejecting(true)
    try {
      if (!DEMO_MODE) {
        await api.patch(`/api/v1/ocr/jobs/${jobId}`, { status: 'rejected', rejection_reason: rejectReason })
      } else {
        await new Promise((r) => setTimeout(r, 600))
      }
      setRejectOpen(false)
      setActionResult('rejected')
      showToast('Document rejected — contractor notified', 'info')
    } catch {
      showToast('Failed to reject document', 'error')
    } finally {
      setRejecting(false)
    }
  }

  if (loading) {
    return (
      <div className="page">
        <div className="page-head">
          <div className="page-head-left">
            <div className="skeleton skeleton-text" style={{ width: 220, height: 24 }} />
          </div>
        </div>
        <div className="page-body">
          <div style={{ display: 'grid', gridTemplateColumns: '55fr 45fr', gap: '20px' }}>
            <div className="skeleton" style={{ height: 480, borderRadius: 'var(--radius)' }} />
            <div className="skeleton" style={{ height: 480, borderRadius: 'var(--radius)' }} />
          </div>
        </div>
      </div>
    )
  }

  if (!job) {
    return (
      <div className="page">
        <div className="page-body">
          <Alert variant="danger" title="Job not found">
            Document job {jobId} could not be loaded.{' '}
            <Link to="/documents">Return to Documents</Link>
          </Alert>
        </div>
      </div>
    )
  }

  const summaryEntries = Object.entries(fields)

  return (
    <div className="page">
      {/* ── Header / Breadcrumb ── */}
      <div className="page-head">
        <div className="page-head-left">
          <nav aria-label="Breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <Link to="/documents" style={{ color: 'var(--text-muted)' }}>Documents</Link>
            <ChevronRight size={13} aria-hidden="true" />
            <span style={{ color: 'var(--text)' }}>Review: {job.document_type}</span>
          </nav>
          <h1 className="page-title">Document Review</h1>
          <p className="page-sub">{job.contractor_name} · {job.document_type}</p>
        </div>
        <div className="page-actions">
          <Btn variant="ghost" size="sm" onClick={() => navigate('/documents')}>
            Back to Queue
          </Btn>
        </div>
      </div>

      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,55fr) minmax(0,45fr)', gap: '20px', alignItems: 'start' }}>

          {/* ── Left panel: Document preview ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <Card>
              <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={16} style={{ color: 'var(--brand)' }} />
                Document Preview
              </div>

              {/* Preview placeholder */}
              <div
                style={{
                  background: 'var(--surface-2)',
                  border: '2px dashed var(--border)',
                  borderRadius: 'var(--radius)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  padding: '60px 24px',
                  textAlign: 'center',
                  color: 'var(--text-muted)',
                  minHeight: '320px',
                }}
              >
                <FileText size={40} style={{ opacity: 0.35 }} aria-hidden="true" />
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--text-sub)', marginBottom: '6px' }}>
                    Document preview will appear here once processed
                  </div>
                  <div style={{ fontSize: '0.8125rem', lineHeight: 1.5 }}>
                    The file is retrieved from S3 on demand.
                    <br />
                    Signed URL will be generated when document viewer is opened.
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '14px', display: 'flex', gap: '16px', fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                <span><strong>Type:</strong> {job.document_type}</span>
                <span><strong>Uploaded:</strong> {formatRelative(job.submitted_at)}</span>
              </div>
            </Card>
          </div>

          {/* ── Right panel: Info + fields ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Contractor info */}
            <Card>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <User size={15} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                    <span style={{ fontWeight: 600, fontSize: '1rem' }}>{job.contractor_name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)', fontSize: '0.8125rem', marginBottom: '8px' }}>
                    <Building2 size={13} aria-hidden="true" />
                    {job.contractor_company}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-sub)' }}>
                    Submitted {formatRelative(job.submitted_at)}
                  </div>
                </div>
                <StatusBadgeInline status={job.status} />
              </div>
            </Card>

            {/* Extracted fields */}
            <Card>
              <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: '14px' }}>
                Extracted Fields
              </div>

              {summaryEntries.length === 0 ? (
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>No fields extracted yet.</p>
              ) : (
                <div>
                  {summaryEntries.map(([key, val]) => (
                    <EditableField
                      key={key}
                      label={humanise(key)}
                      value={val ?? ''}
                      onChange={(v) => updateField(key, v)}
                    />
                  ))}
                </div>
              )}

              <AnimatePresence>
                {dirty && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    style={{ marginTop: '16px', display: 'flex', gap: '8px' }}
                  >
                    <Btn
                      variant="primary"
                      size="sm"
                      icon={<Save size={14} />}
                      loading={saving}
                      onClick={saveChanges}
                    >
                      Save Changes
                    </Btn>
                    <Btn
                      variant="ghost"
                      size="sm"
                      onClick={() => { setFields({ ...job.summary }); setDirty(false) }}
                      disabled={saving}
                    >
                      Discard
                    </Btn>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>

            {/* Verification actions or success */}
            <Card>
              <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: '14px' }}>
                Verification Actions
              </div>

              <AnimatePresence mode="wait">
                {actionResult ? (
                  <SuccessOverlay action={actionResult} key="success" />
                ) : (
                  <motion.div
                    key="actions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                  >
                    <Btn
                      variant="primary"
                      icon={<Check size={15} />}
                      loading={approving}
                      onClick={handleApprove}
                      style={{ width: '100%', justifyContent: 'center', background: 'var(--green)', borderColor: 'var(--green)' }}
                    >
                      Approve &amp; Notify Contractor
                    </Btn>
                    <Btn
                      variant="ghost"
                      icon={<RotateCcw size={14} />}
                      onClick={() => {
                        showToast('Resubmission request sent to contractor', 'info')
                      }}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      Request Resubmission
                    </Btn>
                    <Btn
                      variant="danger"
                      icon={<X size={14} />}
                      onClick={() => setRejectOpen(true)}
                      style={{ width: '100%', justifyContent: 'center' }}
                    >
                      Reject
                    </Btn>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </div>
        </div>
      </div>

      {/* ── Reject modal ── */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Reject Document"
        size="sm"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setRejectOpen(false)} disabled={rejecting}>Cancel</Btn>
            <Btn
              variant="danger"
              loading={rejecting}
              disabled={!rejectReason.trim()}
              onClick={handleReject}
            >
              Reject Document
            </Btn>
          </>
        }
      >
        <Alert variant="warning">
          The contractor will be notified of the rejection and asked to resubmit.
        </Alert>
        <div className="field" style={{ marginTop: '16px' }}>
          <label className="field-label" htmlFor="reject-reason">
            Rejection Reason <span aria-hidden="true" className="required"> *</span>
          </label>
          <textarea
            id="reject-reason"
            className="field-input"
            rows={4}
            placeholder="Explain why the document is being rejected…"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            style={{ resize: 'vertical', fontFamily: 'inherit', fontSize: '0.875rem' }}
          />
        </div>
      </Modal>
    </div>
  )
}
