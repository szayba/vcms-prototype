import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, Upload, AlertCircle, XCircle } from 'lucide-react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { useToast } from '../components/ui'
import {
  type DocStatus,
  type ContractorDoc,
  type OnboardingEntry,
  DEMO_ENTRIES,
  initials,
} from './ContractorsPage'

// ─── Constants ────────────────────────────────────────────────────────────────

const NAVY      = '#0a1f44'
const BLUE      = '#2563eb'
const SLATE_MID = '#e8ecf1'
const TEXT      = '#0f172a'
const TEXT_MID  = '#374151'
const MUTED     = '#64748b'
const GREEN_BG  = '#dcfce7'
const AMBER_BG  = '#fef3c7'
const RED_BG    = '#fee2e2'

type LocalStatus = DocStatus | 'rejected'

const CHIP: Record<LocalStatus, { bg: string; color: string; label: string }> = {
  not_verified:         { bg: '#f1f5f9',  color: '#64748b', label: 'Not Uploaded' },
  uploaded:             { bg: '#f0fdf4',  color: '#15803d', label: 'Verified' },
  verification_pending: { bg: '#eff6ff',  color: '#2563eb', label: 'Under Review' },
  rejected:             { bg: '#fef2f2',  color: '#dc2626', label: 'Rejected' },
}

const CARD_SHADOW = '0 1px 4px rgba(15,23,42,0.06), 0 0 0 1px rgba(15,23,42,0.05)'

function getABN(company: string) {
  const map: [string, string][] = [
    ['Patel', '12 345 678 901'], ['Anderson', '49 234 567 890'],
    ['Mitchell', '27 890 123 456'], ['Wilson', '91 567 890 123'],
    ['Campbell', '63 456 789 012'], ['Hughes', '36 777 888 999'],
  ]
  for (const [k, v] of map) if (company.includes(k)) return v
  return '00 000 000 000'
}

function getDocDesc(name: string) {
  const map: [string, string][] = [
    ['White Card',       'Issued by a registered training organisation — must be valid'],
    ['CPCCOHS',          'Issued by a registered training organisation — must be valid'],
    ['Photo ID',         'Valid government-issued photo ID — passport or driver licence'],
    ['ABN',              'ABN confirmation letter or Australian Business Register extract'],
    ['Public Liability', 'Minimum $20M coverage — must name Transport for NSW'],
    ['Workers',          'Current certificate of currency from your insurer'],
    ['Compensation',     'Current certificate of currency from your insurer'],
    ['Fire Protection',  "NSW Fair Trading — must be current and in contractor's name"],
    ['Plumbing',         "NSW Fair Trading — must be current and in contractor's name"],
    ['Police',           'Must be dated within 3 months — from an ACIC-accredited provider'],
    ['FPAS',             'Fire Protection Association Australia — current registration'],
    ['ARC',              'Australian Refrigeration Council — must be current'],
    ['Traffic',          'Currently valid traffic management accreditation'],
    ['Plant',            'Current registration for all plant and equipment on site'],
    ['Builder',          'NSW Fair Trading contractor licence — must be current'],
    ['Certificate',      'Certificate of compliance for relevant work type'],
    ['Backflow',         'Backflow prevention accreditation from a registered authority'],
  ]
  for (const [k, v] of map) if (name.includes(k)) return v
  return 'Required compliance document — must be current and valid'
}

function shortName(name: string) {
  if (name.includes('White Card') || name.includes('CPCCOHS')) return 'White Card'
  if (name.includes('Public Liability')) return 'Public Liability'
  if (name.includes('Workers') || name.includes('Compensation')) return "Workers' Comp"
  if (name.includes('Fire Protection')) return 'Fire Licence'
  if (name.includes('Police')) return 'Police Check'
  if (name.includes('Photo ID')) return 'Photo ID'
  if (name.includes('ABN')) return 'ABN'
  if (name.includes('Plumbing')) return 'Plumbing Lic.'
  if (name.includes('Traffic')) return 'Traffic Mgmt'
  if (name.includes('Plant')) return 'Plant & Equip.'
  if (name.includes('ARC')) return 'ARC Licence'
  if (name.includes('FPAS')) return 'FPAS Reg.'
  if (name.includes('Backflow')) return 'Backflow'
  if (name.includes('Certificate')) return 'Certificate'
  if (name.includes('Builder')) return 'Builder Lic.'
  return name.split(' ').slice(0, 2).join(' ')
}

// ─── Doc card ─────────────────────────────────────────────────────────────────

function AdminButton({ label, color, border, hoverBg, onClick }: {
  label: string
  color: string
  border: string
  hoverBg: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        fontSize: '0.72rem', fontWeight: 500, color,
        background: 'transparent', border: `1px solid ${border}`,
        borderRadius: 6, padding: '4px 11px', cursor: 'pointer',
        fontFamily: 'inherit', whiteSpace: 'nowrap',
        transition: 'background 0.12s',
      }}
      onMouseEnter={e => (e.currentTarget.style.background = hoverBg)}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      {label}
    </button>
  )
}

function DocCard({ doc, localStatus, index, onUpload, onRemind, onManualVerify, onReject, onNotifyReject }: {
  doc: ContractorDoc
  localStatus: LocalStatus
  index: number
  onUpload: (id: string) => void
  onRemind: (name: string) => void
  onManualVerify: (id: string, name: string) => void
  onReject: (id: string, name: string) => void
  onNotifyReject: (name: string) => void
}) {
  const [dragging, setDragging]   = useState(false)
  const [verifying, setVerifying] = useState(false)
  const chip       = CHIP[localStatus]
  const num        = String(index + 1).padStart(2, '0')
  const isApproved = localStatus === 'uploaded'
  const isPending  = localStatus === 'verification_pending'
  const isRejected = localStatus === 'rejected'

  return (
    <div style={{
      background: 'white',
      boxShadow: CARD_SHADOW,
      borderRadius: 14,
      marginBottom: 10,
      overflow: 'hidden',
    }}>
      {/* Header row */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px',
        borderBottom: `1px solid ${SLATE_MID}`,
      }}>
        {/* Number / tick badge */}
        <div style={{
          width: 34, height: 34, borderRadius: 9, flexShrink: 0,
          background: isApproved ? '#f0fdf4' : isPending ? '#eff6ff' : isRejected ? '#fef2f2' : '#f1f5f9',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {isApproved
            ? <CheckCircle2 size={17} color="#16a34a" strokeWidth={2.2} />
            : isPending
              ? <Clock size={15} color="#2563eb" strokeWidth={2.2} />
              : isRejected
                ? <XCircle size={16} color="#dc2626" strokeWidth={2.2} />
                : <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#94a3b8' }}>{num}</span>
          }
        </div>

        {/* Name + description */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 600, color: TEXT, letterSpacing: '-0.01em' }}>{doc.name}</div>
          <div style={{ fontSize: '0.8rem', color: MUTED, marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {getDocDesc(doc.name)}
          </div>
        </div>

        {/* Status chip */}
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.02em',
          padding: '3px 9px', borderRadius: 6, whiteSpace: 'nowrap', flexShrink: 0,
          background: chip.bg, color: chip.color,
        }}>
          {isApproved && <CheckCircle2 size={10} strokeWidth={2.5} />}
          {isRejected && <XCircle size={10} strokeWidth={2.5} />}
          {chip.label}
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '11px 16px' }}>
        {localStatus === 'not_verified' && (
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); onUpload(doc.id) }}
            onClick={() => onUpload(doc.id)}
            style={{
              border: `1.5px dashed ${dragging ? BLUE : '#cbd5e1'}`,
              borderRadius: 9, padding: '13px 12px', textAlign: 'center',
              cursor: 'pointer', background: dragging ? '#eff6ff' : '#fafbfc',
              transition: 'border-color 0.15s, background 0.15s',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <Upload size={13} color={dragging ? BLUE : '#94a3b8'} />
            <span style={{ fontSize: '0.8125rem', color: MUTED }}>
              <span style={{ color: BLUE, fontWeight: 600 }}>Choose file</span> or drag & drop
            </span>
            <span style={{ fontSize: '0.6875rem', color: '#94a3b8', marginLeft: 4 }}>PDF · JPG · PNG · 10 MB</span>
          </div>
        )}
        {isPending && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', color: MUTED }}>
            <Clock size={13} color="#93c5fd" />
            Submitted — awaiting compliance review
          </div>
        )}
        {isApproved && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', color: '#16a34a' }}>
            <CheckCircle2 size={13} color="#16a34a" strokeWidth={2.2} />
            Verified by Transport for NSW
          </div>
        )}
        {isRejected && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.8rem', color: '#dc2626', marginBottom: 10 }}>
              <XCircle size={13} color="#dc2626" strokeWidth={2.2} />
              Rejected — document did not meet compliance requirements
            </div>
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); onUpload(doc.id) }}
              onClick={() => onUpload(doc.id)}
              style={{
                border: `1.5px dashed ${dragging ? BLUE : '#fca5a5'}`,
                borderRadius: 9, padding: '13px 12px', textAlign: 'center',
                cursor: 'pointer', background: dragging ? '#eff6ff' : '#fff8f8',
                transition: 'border-color 0.15s, background 0.15s',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <Upload size={13} color={dragging ? BLUE : '#f87171'} />
              <span style={{ fontSize: '0.8125rem', color: MUTED }}>
                <span style={{ color: BLUE, fontWeight: 600 }}>Re-upload</span> corrected document
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Admin actions footer */}
      {!isApproved && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px',
          borderTop: `1px solid ${SLATE_MID}`, background: '#fafbfc',
        }}>
          <span style={{ fontSize: '0.6563rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#b0b9c6', marginRight: 'auto' }}>
            {verifying ? 'Manual Check — accept or reject this document' : 'Admin Actions'}
          </span>
          {isPending && verifying ? (
            <>
              <AdminButton label="✓ Accept" color="#15803d" border="#86efac" hoverBg="#f0fdf4" onClick={() => { setVerifying(false); onManualVerify(doc.id, doc.name) }} />
              <AdminButton label="✕ Reject" color="#dc2626" border="#fca5a5" hoverBg="#fef2f2" onClick={() => { setVerifying(false); onReject(doc.id, doc.name) }} />
              <AdminButton label="Cancel" color={MUTED} border={SLATE_MID} hoverBg="#f1f5f9" onClick={() => setVerifying(false)} />
            </>
          ) : (
            <>
              {!isRejected && <AdminButton label="Send Reminder" color={BLUE} border="#bfdbfe" hoverBg="#eff6ff" onClick={() => onRemind(doc.name)} />}
              {isPending && <AdminButton label="Manual Verify" color="#15803d" border="#86efac" hoverBg="#f0fdf4" onClick={() => setVerifying(true)} />}
              {isRejected && <AdminButton label="Notify Rejection" color="#dc2626" border="#fca5a5" hoverBg="#fef2f2" onClick={() => onNotifyReject(doc.name)} />}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Portal view ──────────────────────────────────────────────────────────────

function PortalView({ entry, onBack }: { entry: OnboardingEntry; onBack: () => void }) {
  const { showToast } = useToast()
  const [localStatuses, setLocalStatuses] = useState<Record<string, LocalStatus>>(
    () => Object.fromEntries(entry.docs.map(d => [d.id, d.status]))
  )

  function handleUpload(id: string) {
    setLocalStatuses(prev => ({ ...prev, [id]: 'verification_pending' }))
    showToast('Document uploaded — pending review', 'success')
  }

  function handleRemind(docName: string) {
    showToast(`Reminder sent to ${entry.contractor_name} for "${docName}"`, 'success')
  }

  function handleManualVerify(id: string, docName: string) {
    setLocalStatuses(prev => ({ ...prev, [id]: 'uploaded' }))
    showToast(`"${docName}" manually verified`, 'success')
  }

  function handleReject(id: string, docName: string) {
    setLocalStatuses(prev => ({ ...prev, [id]: 'rejected' }))
    showToast(`"${docName}" rejected — awaiting resubmission`, 'success')
  }

  function handleNotifyReject(docName: string) {
    showToast(`Rejection notice sent to ${entry.contractor_name} for "${docName}"`, 'success')
  }

  const docs        = entry.docs.map(d => ({ ...d, localStatus: localStatuses[d.id] ?? d.status }))
  const approved    = docs.filter(d => d.localStatus === 'uploaded').length
  const pending     = docs.filter(d => d.localStatus === 'verification_pending').length
  const complete    = approved + pending
  const total       = docs.length
  const pct         = Math.round((complete / total) * 100)
  const allApproved = docs.every(d => d.localStatus === 'uploaded')
  const hasAction   = docs.some(d => d.localStatus === 'not_verified' || d.localStatus === 'rejected')
  const canSendConfirmation = allApproved
  const abn         = getABN(entry.company)
  const ins         = initials(entry.contractor_name)

  const badge = allApproved
    ? { bg: GREEN_BG, color: '#14532d', label: '● Approved' }
    : hasAction
      ? { bg: RED_BG,   color: '#7f1d1d', label: '● Action Needed' }
      : { bg: AMBER_BG, color: '#92400e', label: '● In Progress' }

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: '#f4f6f9' }}>

      {/* Portal bar */}
      <div style={{ background: 'white', boxShadow: '0 1px 3px rgba(15,23,42,0.07)', padding: '0 32px', height: 54, display: 'flex', alignItems: 'center', gap: 16 }}>
        <button onClick={onBack} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8125rem', color: BLUE, fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0, letterSpacing: '-0.01em' }}>
          ← Back to Contractors
        </button>
        <div style={{ width: 1, height: 18, background: SLATE_MID }} />
        <div>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: TEXT, letterSpacing: '-0.02em' }}>Document Submission Portal</div>
          <div style={{ fontSize: '0.75rem', color: MUTED }}>Transport for NSW — Contractor Compliance</div>
        </div>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.02em', padding: '4px 11px', borderRadius: 7, background: badge.bg, color: badge.color }}>
          {badge.label}
        </span>
      </div>

      {/* Two-column grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, maxWidth: 1100, margin: '0 auto', padding: '28px 24px 60px' }}>

        {/* Left: doc cards */}
        <div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: TEXT, letterSpacing: '-0.02em' }}>Required Documents</div>
              <div style={{ fontSize: '0.78rem', color: MUTED, marginTop: 2 }}>PDF, JPG or PNG — max 10 MB per file.</div>
            </div>
            <div style={{ fontSize: '0.8rem', color: MUTED }}>
              <strong style={{ color: TEXT, fontWeight: 600 }}>{complete}</strong> of {total} uploaded
            </div>
          </div>

          {docs.map((doc, i) => (
            <DocCard
              key={doc.id}
              doc={doc}
              localStatus={doc.localStatus}
              index={i}
              onUpload={handleUpload}
              onRemind={handleRemind}
              onManualVerify={handleManualVerify}
              onReject={handleReject}
              onNotifyReject={handleNotifyReject}
            />
          ))}
        </div>

        {/* Right: sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Contractor info */}
          <div style={{ background: 'white', boxShadow: CARD_SHADOW, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '11px 16px', borderBottom: `1px solid ${SLATE_MID}`, fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#94a3b8' }}>Contractor</div>
            <div style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: NAVY, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem', fontWeight: 700, flexShrink: 0 }}>{ins}</div>
                <div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: TEXT }}>{entry.contractor_name}</div>
                  <div style={{ fontSize: '0.8125rem', color: MUTED, marginTop: 1 }}>{entry.company}</div>
                </div>
              </div>
              {[['Trade', entry.trade_label], ['ABN', abn], ['Site', 'TfNSW HQ'], ['Coordinator', 'Jordan Smith']].map(([l, v], i, arr) => (
                <div key={String(l)} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: TEXT_MID, padding: '5px 0', borderBottom: i < arr.length - 1 ? `1px solid ${SLATE_MID}` : 'none' }}>
                  <span style={{ color: MUTED }}>{l}</span>
                  <span style={{ fontWeight: 500, color: TEXT }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Verification status */}
          <div style={{ background: 'white', boxShadow: CARD_SHADOW, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: '11px 16px', borderBottom: `1px solid ${SLATE_MID}`, fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: '#94a3b8' }}>Verification Status</div>
            <div style={{ padding: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: TEXT }}>Overall Progress</span>
                <span style={{ fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', padding: '4px 10px', borderRadius: 99, background: badge.bg, color: badge.color }}>
                  {badge.label.replace('● ', '')}
                </span>
              </div>
              <div style={{ height: 6, background: SLATE_MID, borderRadius: 99, overflow: 'hidden', marginBottom: 5 }}>
                <motion.div
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  style={{ height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, #1d4ed8, #3b82f6)' }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: MUTED }}>
                <span>{complete} of {total} complete</span>
                <span>{pct}%</span>
              </div>
            </div>

            {/* Per-doc rows */}
            <div style={{ padding: '0 16px 16px' }}>
              {docs.map((doc, i) => {
                const c = CHIP[doc.localStatus]
                return (
                  <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: i < docs.length - 1 ? `1px solid ${SLATE_MID}` : 'none' }}>
                    {doc.localStatus === 'uploaded'
                      ? <CheckCircle2 size={11} color="#16a34a" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                      : doc.localStatus === 'verification_pending'
                        ? <Clock size={11} color="#2563eb" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                        : doc.localStatus === 'rejected'
                          ? <XCircle size={11} color="#dc2626" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                          : <AlertCircle size={11} color="#94a3b8" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                    }
                    <span style={{ flex: 1, fontSize: '0.8rem', color: TEXT_MID, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shortName(doc.name)}</span>
                    <span style={{ fontSize: '0.625rem', fontWeight: 600, padding: '2px 6px', borderRadius: 5, background: c.bg, color: c.color, whiteSpace: 'nowrap' }}>{c.label}</span>
                  </div>
                )
              })}
            </div>

            {/* Deadline */}
            <div style={{ padding: '14px 16px', borderTop: `1px solid ${SLATE_MID}`, background: '#fffbeb' }}>
              <div style={{ fontSize: '0.8125rem', color: '#92400e', lineHeight: 1.45 }}>
                Submission deadline:<br />
                <strong>Friday, 11 July 2026 at 5:00 PM AEST</strong>
              </div>
            </div>
          </div>

          {/* Send Confirmation */}
          <div style={{ background: 'white', boxShadow: CARD_SHADOW, borderRadius: 14, overflow: 'hidden' }}>
            <div style={{ padding: 16 }}>
              {!canSendConfirmation && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.78rem', color: '#94a3b8', marginBottom: 12 }}>
                  <AlertCircle size={13} color="#cbd5e1" />
                  All documents must be verified before sending confirmation.
                </div>
              )}
              <button
                disabled={!canSendConfirmation}
                onClick={() => showToast(`Confirmation email sent to ${entry.contractor_name}`, 'success')}
                style={{
                  width: '100%', border: 'none', borderRadius: 10, padding: '12px 16px',
                  fontSize: '0.875rem', fontWeight: 700, cursor: canSendConfirmation ? 'pointer' : 'not-allowed',
                  fontFamily: 'inherit', letterSpacing: '-0.01em',
                  background: canSendConfirmation ? 'linear-gradient(135deg, #0a1f44 0%, #1d4ed8 100%)' : '#f1f5f9',
                  color: canSendConfirmation ? 'white' : '#94a3b8',
                  boxShadow: canSendConfirmation ? '0 2px 8px rgba(29,78,216,0.25)' : 'none',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={e => { if (canSendConfirmation) e.currentTarget.style.opacity = '0.88' }}
                onMouseLeave={e => { e.currentTarget.style.opacity = '1' }}
              >
                Send Confirmation Email
              </button>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8', lineHeight: 1.5, textAlign: 'center', marginTop: 10 }}>
                Contractor receives an email confirming all documents are verified.
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ContractorPortalPage() {
  const { contractorId } = useParams<{ contractorId: string }>()
  const navigate         = useNavigate()
  const [entry, setEntry] = useState<OnboardingEntry | null>(null)

  useEffect(() => {
    const raw = sessionStorage.getItem('vcms_portal_contractor')
    if (raw) {
      const parsed = JSON.parse(raw) as OnboardingEntry
      if (parsed.id === contractorId) { setEntry(parsed); return }
    }
    const found = DEMO_ENTRIES.find(e => e.id === contractorId)
    if (found) setEntry(found)
  }, [contractorId])

  usePageTitle(entry ? `${entry.contractor_name} — Document Portal` : 'Document Portal')

  if (!entry) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 56px)' }}>
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)' }}>

      {/* Navy topnav */}
      <div style={{ background: NAVY, height: 48, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 12, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, background: 'rgba(255,255,255,0.12)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.625rem', fontWeight: 800, color: 'white' }}>VC</div>
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'white', letterSpacing: '0.01em' }}>VCMS</div>
            <div style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.5)' }}>Transport for NSW</div>
          </div>
        </div>
        <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.15)' }} />
        <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>Upload Portal</span>
        <div style={{ flex: 1 }} />
        <button onClick={() => navigate('/contractors')} style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.65)', fontWeight: 500, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>
          ← Back to Contractors
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <PortalView entry={entry} onBack={() => navigate('/contractors')} />
      </div>

    </div>
  )
}
