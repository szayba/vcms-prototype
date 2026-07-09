import { useState } from 'react'
import { Badge, Btn, Card, Modal, Alert, useToast, ToastContainer } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { formatDate } from '../lib/format'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, AlertTriangle, Trash2, Edit2, CheckCircle2, Shield } from 'lucide-react'

interface RetentionPolicy {
  id: string
  dataType: string
  retentionYears?: number
  retentionDays?: number
  autoPurge: boolean
  lastPurge: string
  nextScheduled: string | null
  category: string
}

interface PurgeHistoryEntry {
  id: string
  date: string
  dataType: string
  recordsPurged: number
  initiatedBy: string
  status: string
}

const RETENTION_POLICIES: RetentionPolicy[] = [
  { id: '1', dataType: 'Visitor Records', retentionYears: 7, autoPurge: true, lastPurge: '2026-01-15', nextScheduled: '2027-01-15', category: 'visitor' },
  { id: '2', dataType: 'Contractor Records', retentionYears: 10, autoPurge: true, lastPurge: '2026-01-15', nextScheduled: '2027-01-15', category: 'contractor' },
  { id: '3', dataType: 'Audit Logs', retentionYears: 10, autoPurge: false, lastPurge: '2025-12-01', nextScheduled: null, category: 'audit' },
  { id: '4', dataType: 'Documents', retentionYears: 5, autoPurge: true, lastPurge: '2026-03-01', nextScheduled: '2027-03-01', category: 'document' },
  { id: '5', dataType: 'QR Tokens', retentionYears: 0, retentionDays: 90, autoPurge: true, lastPurge: '2026-06-01', nextScheduled: '2026-07-01', category: 'qr' },
]

const INITIAL_PURGE_HISTORY: PurgeHistoryEntry[] = [
  { id: '1', date: '2026-06-01', dataType: 'QR Tokens', recordsPurged: 1247, initiatedBy: 'System (Auto)', status: 'completed' },
  { id: '2', date: '2026-03-01', dataType: 'Documents', recordsPurged: 89, initiatedBy: 'Admin User', status: 'completed' },
  { id: '3', date: '2026-01-15', dataType: 'Visitor Records', recordsPurged: 3412, initiatedBy: 'System (Auto)', status: 'completed' },
]

function getRetentionLabel(policy: RetentionPolicy): string {
  if (policy.retentionDays && policy.retentionDays > 0) {
    return `${policy.retentionDays} days`
  }
  if (policy.retentionYears && policy.retentionYears > 0) {
    return `${policy.retentionYears} ${policy.retentionYears === 1 ? 'year' : 'years'}`
  }
  return '--'
}

export default function DataLifecyclePage() {
  usePageTitle('Data Lifecycle')
  const { user } = useAuth()
  const { toast, toasts, dismiss } = useToast()

  const [selectedDataType, setSelectedDataType] = useState('')
  const [purgeBeforeDate, setPurgeBeforeDate] = useState('')
  const [showPurgeModal, setShowPurgeModal] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [purgeHistory, setPurgeHistory] = useState<PurgeHistoryEntry[]>(INITIAL_PURGE_HISTORY)
  const [isPurging, setIsPurging] = useState(false)

  function handleInitiatePurge() {
    if (!selectedDataType || !purgeBeforeDate) {
      toast({ type: 'error', message: 'Please select a data type and date before initiating a purge.' })
      return
    }
    setShowPurgeModal(true)
    setConfirmText('')
  }

  function handleClosePurgeModal() {
    setShowPurgeModal(false)
    setConfirmText('')
  }

  async function handleConfirmPurge() {
    if (confirmText !== 'CONFIRM') return

    setIsPurging(true)
    await new Promise(resolve => setTimeout(resolve, 800))

    const randomRecords = Math.floor(Math.random() * 2000) + 50
    const newEntry: PurgeHistoryEntry = {
      id: String(Date.now()),
      date: new Date().toISOString().split('T')[0],
      dataType: selectedDataType,
      recordsPurged: randomRecords,
      initiatedBy: (user as any)?.name ?? (user as any)?.email ?? 'Admin User',
      status: 'completed',
    }

    setPurgeHistory(prev => [newEntry, ...prev])
    setIsPurging(false)
    setShowPurgeModal(false)
    setConfirmText('')

    const capturedType = selectedDataType
    setSelectedDataType('')
    setPurgeBeforeDate('')

    toast({
      type: 'success',
      message: `Purge completed: ${randomRecords.toLocaleString()} ${capturedType} records permanently deleted.`,
    })
  }

  function handleEditPolicy() {
    toast({ type: 'info', message: 'Policy editing coming soon' })
  }

  const canConfirm = confirmText === 'CONFIRM'

  return (
    <div className="page">
      <ToastContainer toasts={toasts} dismiss={dismiss} />

      {/* Page Header */}
      <div className="page-head">
        <div className="page-head-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Database size={28} style={{ color: 'var(--color-primary, #4f46e5)' }} />
            <div>
              <h1 className="page-title">Data Lifecycle</h1>
              <p className="page-sub">Configure data retention policies and manage data purges</p>
            </div>
          </div>
        </div>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

        {/* Warning Alert */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderRadius: '0.5rem',
            backgroundColor: 'rgb(255 251 235)',
            border: '1px solid rgb(253 211 77)',
            color: 'rgb(146 64 14)',
          }}
        >
          <AlertTriangle size={20} style={{ marginTop: '0.1rem', flexShrink: 0, color: 'rgb(217 119 6)' }} />
          <div>
            <strong style={{ fontSize: '0.875rem' }}>Caution: Irreversible Operation</strong>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.875rem' }}>
              Data purge operations are irreversible. Ensure you have authorization before proceeding.
            </p>
          </div>
        </div>

        {/* Retention Policies Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
          <div className="card card-raised" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--color-border, #e5e7eb)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Shield size={18} style={{ color: 'var(--color-primary, #4f46e5)' }} />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Retention Policies</h2>
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--color-muted, #6b7280)' }}>
                Defines how long each data category is retained before it is eligible for purge.
              </p>
            </div>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Data Type</th>
                    <th>Retention Period</th>
                    <th>Auto-Purge</th>
                    <th>Last Purge</th>
                    <th>Next Scheduled</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {RETENTION_POLICIES.map(policy => (
                    <tr key={policy.id}>
                      <td style={{ fontWeight: 500 }}>{policy.dataType}</td>
                      <td>
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {getRetentionLabel(policy)}
                        </span>
                      </td>
                      <td>
                        {policy.autoPurge ? (
                          <Badge className="badge badge-green">Enabled</Badge>
                        ) : (
                          <Badge className="badge badge-ghost">Manual</Badge>
                        )}
                      </td>
                      <td style={{ color: 'var(--color-muted, #6b7280)', fontSize: '0.875rem' }}>
                        {formatDate(policy.lastPurge)}
                      </td>
                      <td style={{ color: 'var(--color-muted, #6b7280)', fontSize: '0.875rem' }}>
                        {policy.nextScheduled ? formatDate(policy.nextScheduled) : '—'}
                      </td>
                      <td>
                        <Btn
                          className="btn btn-ghost btn-sm"
                          onClick={handleEditPolicy}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}
                        >
                          <Edit2 size={13} />
                          Edit
                        </Btn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>

        {/* Manual Purge Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.08 }}>
          <div
            className="card card-raised"
            style={{ border: '1px solid rgb(253 211 77)', backgroundColor: 'rgb(255 253 245)' }}
          >
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid rgb(253 211 77)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Trash2 size={18} style={{ color: 'rgb(220 38 38)' }} />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Manual Data Purge</h2>
              </div>
              <p style={{ margin: '0.375rem 0 0', fontSize: '0.8125rem', color: 'rgb(185 28 28)', fontWeight: 500 }}>
                Warning: This action permanently removes records and cannot be undone.
              </p>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
                <div className="field">
                  <label className="field-label" htmlFor="purge-data-type">Data Type</label>
                  <select
                    id="purge-data-type"
                    className="field-select"
                    value={selectedDataType}
                    onChange={e => setSelectedDataType(e.target.value)}
                  >
                    <option value="">-- Select a data type --</option>
                    {RETENTION_POLICIES.map(p => (
                      <option key={p.id} value={p.dataType}>{p.dataType}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="purge-before-date">Purge records before</label>
                  <input
                    id="purge-before-date"
                    type="date"
                    className="field-input"
                    value={purgeBeforeDate}
                    onChange={e => setPurgeBeforeDate(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <Btn
                className="btn btn-danger"
                onClick={handleInitiatePurge}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <Trash2 size={15} />
                Initiate Purge
              </Btn>
            </div>
          </div>
        </motion.div>

        {/* Purge History Card */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.16 }}>
          <div className="card card-raised" style={{ overflow: 'hidden' }}>
            <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--color-border, #e5e7eb)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CheckCircle2 size={18} style={{ color: 'rgb(22 163 74)' }} />
                <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Purge History</h2>
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--color-muted, #6b7280)' }}>
                Audit trail of all data purge operations.
              </p>
            </div>

            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Data Type</th>
                    <th>Records Purged</th>
                    <th>Initiated By</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {purgeHistory.map(entry => (
                      <motion.tr
                        key={entry.id}
                        initial={{ opacity: 0, backgroundColor: 'rgb(240 253 244)' }}
                        animate={{ opacity: 1, backgroundColor: 'transparent' }}
                        transition={{ duration: 0.6 }}
                      >
                        <td style={{ color: 'var(--color-muted, #6b7280)', fontSize: '0.875rem' }}>
                          {formatDate(entry.date)}
                        </td>
                        <td style={{ fontWeight: 500 }}>{entry.dataType}</td>
                        <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {entry.recordsPurged.toLocaleString()}
                        </td>
                        <td style={{ fontSize: '0.875rem' }}>{entry.initiatedBy}</td>
                        <td>
                          <Badge className="badge badge-green">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                              <CheckCircle2 size={11} />
                              Completed
                            </span>
                          </Badge>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {purgeHistory.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--color-muted, #6b7280)', padding: '2rem', fontSize: '0.875rem' }}>
                        No purge operations recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Purge Confirmation Modal */}
      <Modal
        open={showPurgeModal}
        onClose={handleClosePurgeModal}
        title="Confirm Data Purge"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Danger banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              padding: '0.875rem 1rem',
              borderRadius: '0.375rem',
              backgroundColor: 'rgb(254 242 242)',
              border: '1px solid rgb(252 165 165)',
            }}
          >
            <AlertTriangle size={18} style={{ color: 'rgb(220 38 38)', flexShrink: 0, marginTop: '0.1rem' }} />
            <div>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.875rem', color: 'rgb(185 28 28)' }}>
                This operation is permanent and irreversible.
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'rgb(220 38 38)' }}>
                All matching records will be deleted from the database and cannot be recovered.
              </p>
            </div>
          </div>

          {/* Purge summary */}
          <div
            style={{
              padding: '0.875rem 1rem',
              borderRadius: '0.375rem',
              backgroundColor: 'var(--color-surface-raised, #f9fafb)',
              border: '1px solid var(--color-border, #e5e7eb)',
              fontSize: '0.875rem',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.375rem 1rem' }}>
              <span style={{ color: 'var(--color-muted, #6b7280)', fontWeight: 500 }}>Data Type:</span>
              <span style={{ fontWeight: 600 }}>{selectedDataType}</span>
              <span style={{ color: 'var(--color-muted, #6b7280)', fontWeight: 500 }}>Purge Before:</span>
              <span style={{ fontWeight: 600 }}>{purgeBeforeDate ? formatDate(purgeBeforeDate) : '—'}</span>
              <span style={{ color: 'var(--color-muted, #6b7280)', fontWeight: 500 }}>Initiated By:</span>
              <span style={{ fontWeight: 600 }}>{(user as any)?.name ?? (user as any)?.email ?? 'Admin User'}</span>
            </div>
          </div>

          {/* Confirm text input */}
          <div className="field">
            <label className="field-label" htmlFor="confirm-text" style={{ fontWeight: 600 }}>
              Type CONFIRM below to enable the delete button:
            </label>
            <input
              id="confirm-text"
              type="text"
              className="field-input"
              placeholder="Type CONFIRM here"
              value={confirmText}
              onChange={e => setConfirmText(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              style={{
                fontFamily: 'monospace',
                letterSpacing: '0.05em',
                borderColor: canConfirm ? 'rgb(22 163 74)' : undefined,
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', paddingTop: '0.25rem' }}>
            <Btn
              className="btn btn-ghost"
              onClick={handleClosePurgeModal}
              disabled={isPurging}
            >
              Cancel
            </Btn>
            <Btn
              className="btn btn-danger"
              onClick={handleConfirmPurge}
              disabled={!canConfirm || isPurging}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', opacity: (!canConfirm || isPurging) ? 0.5 : 1 }}
            >
              <Trash2 size={14} />
              {isPurging ? 'Deleting...' : 'Permanently Delete Records'}
            </Btn>
          </div>
        </div>
      </Modal>
    </div>
  )
}
