import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  HardHat,
  Mail,
  Phone,
  Building2,
  MapPin,
  Calendar,
  FileText,
  ShieldCheck,
  Clock,
  ChevronLeft,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Download,
  Send,
  ExternalLink,
} from 'lucide-react'
import { Badge, Card, Btn, Modal, Alert, useToast } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { formatDate, formatRelative } from '../lib/format'

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_CONTRACTORS: Record<string, DemoContractor> = {
  '1': {
    id: '1',
    name: 'Mitchell Corp Pty Ltd',
    contact_name: 'Daniel Mitchell',
    email: 'daniel@mitchellcorp.com.au',
    phone: '+61 2 9876 5432',
    abn: '51 824 753 556',
    license_number: 'BLD-2024-0441',
    trade: 'Electrical',
    risk_level: 'low',
    status: 'active',
    induction_status: 'complete',
    site: 'HQ — Sydney CBD',
    onboarded_at: new Date(Date.now() - 86400000 * 45).toISOString(),
    last_active: new Date(Date.now() - 86400000 * 2).toISOString(),
    documents: [
      { id: 'd1', name: 'Public Liability Insurance', type: 'insurance', status: 'approved', expiry: new Date(Date.now() + 86400000 * 180).toISOString(), uploaded_at: new Date(Date.now() - 86400000 * 44).toISOString() },
      { id: 'd2', name: 'Electrical Contractor Licence', type: 'licence', status: 'approved', expiry: new Date(Date.now() + 86400000 * 320).toISOString(), uploaded_at: new Date(Date.now() - 86400000 * 44).toISOString() },
      { id: 'd3', name: 'Safe Work Method Statement', type: 'swms', status: 'approved', expiry: null, uploaded_at: new Date(Date.now() - 86400000 * 30).toISOString() },
    ],
    visits: [
      { id: 'v1', date: new Date(Date.now() - 86400000 * 2).toISOString(), site: 'HQ', purpose: 'Panel board maintenance', duration: '4h 20m' },
      { id: 'v2', date: new Date(Date.now() - 86400000 * 9).toISOString(), site: 'HQ', purpose: 'Emergency lighting test', duration: '2h 05m' },
      { id: 'v3', date: new Date(Date.now() - 86400000 * 18).toISOString(), site: 'HQ', purpose: 'Annual safety inspection', duration: '6h 00m' },
    ],
    activity: [
      { id: 'a1', event: 'Document approved', detail: 'Public Liability Insurance', at: new Date(Date.now() - 86400000 * 44).toISOString() },
      { id: 'a2', event: 'Induction completed', detail: 'Site safety induction — HQ', at: new Date(Date.now() - 86400000 * 43).toISOString() },
      { id: 'a3', event: 'Checked in', detail: 'HQ — Panel board maintenance', at: new Date(Date.now() - 86400000 * 2).toISOString() },
    ],
  },
  '2': {
    id: '2',
    name: 'SafeBuild Group',
    contact_name: 'Aisha Nkosi',
    email: 'aisha@safebuild.com.au',
    phone: '+61 3 8765 4321',
    abn: '33 917 482 604',
    license_number: 'BLD-2024-0339',
    trade: 'Structural',
    risk_level: 'medium',
    status: 'active',
    induction_status: 'complete',
    site: 'Parramatta Office',
    onboarded_at: new Date(Date.now() - 86400000 * 12).toISOString(),
    last_active: new Date(Date.now() - 86400000).toISOString(),
    documents: [
      { id: 'd4', name: 'Public Liability Insurance', type: 'insurance', status: 'approved', expiry: new Date(Date.now() + 86400000 * 90).toISOString(), uploaded_at: new Date(Date.now() - 86400000 * 11).toISOString() },
      { id: 'd5', name: 'Builder Licence', type: 'licence', status: 'pending', expiry: new Date(Date.now() + 86400000 * 210).toISOString(), uploaded_at: new Date(Date.now() - 86400000 * 11).toISOString() },
    ],
    visits: [
      { id: 'v4', date: new Date(Date.now() - 86400000).toISOString(), site: 'Parramatta', purpose: 'Structural assessment', duration: '3h 15m' },
    ],
    activity: [
      { id: 'a4', event: 'Onboarding started', detail: 'Documents requested via email', at: new Date(Date.now() - 86400000 * 12).toISOString() },
      { id: 'a5', event: 'Document uploaded', detail: 'Builder Licence — pending review', at: new Date(Date.now() - 86400000 * 11).toISOString() },
    ],
  },
}

const FALLBACK_CONTRACTOR: DemoContractor = {
  id: 'unknown',
  name: 'Contractor',
  contact_name: 'Unknown',
  email: 'contractor@example.com',
  phone: '—',
  abn: '—',
  license_number: '—',
  trade: 'General',
  risk_level: 'low',
  status: 'active',
  induction_status: 'pending',
  site: '—',
  onboarded_at: new Date().toISOString(),
  last_active: new Date().toISOString(),
  documents: [],
  visits: [],
  activity: [],
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface DemoDocument {
  id: string
  name: string
  type: string
  status: 'approved' | 'pending' | 'rejected'
  expiry: string | null
  uploaded_at: string
}

interface DemoVisit {
  id: string
  date: string
  site: string
  purpose: string
  duration: string
}

interface DemoActivity {
  id: string
  event: string
  detail: string
  at: string
}

interface DemoContractor {
  id: string
  name: string
  contact_name: string
  email: string
  phone: string
  abn: string
  license_number: string
  trade: string
  risk_level: 'low' | 'medium' | 'high'
  status: 'active' | 'pending' | 'suspended'
  induction_status: 'complete' | 'pending' | 'not_started'
  site: string
  onboarded_at: string
  last_active: string
  documents: DemoDocument[]
  visits: DemoVisit[]
  activity: DemoActivity[]
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function RiskPill({ level }: { level: 'low' | 'medium' | 'high' }) {
  const map = {
    low: { label: 'Low Risk', variant: 'green' as const },
    medium: { label: 'Medium Risk', variant: 'amber' as const },
    high: { label: 'High Risk', variant: 'red' as const },
  }
  const { label, variant } = map[level]
  return <Badge variant={variant} showDot>{label}</Badge>
}

function InductionPill({ status }: { status: string }) {
  if (status === 'complete') return <Badge variant="green" showDot>Induction Complete</Badge>
  if (status === 'pending') return <Badge variant="amber" showDot>Induction Pending</Badge>
  return <Badge variant="ghost" showDot>Not Started</Badge>
}

function DocStatusIcon({ status }: { status: string }) {
  if (status === 'approved') return <CheckCircle size={15} color="var(--green)" />
  if (status === 'pending') return <AlertTriangle size={15} color="var(--amber)" />
  return <XCircle size={15} color="var(--red)" />
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type TabId = 'documents' | 'visits' | 'activity'

export default function ContractorProfilePage() {
  const { contractorId } = useParams<{ contractorId: string }>()
  usePageTitle('Contractor Profile')
  const navigate = useNavigate()
  const { showToast } = useToast()

  const contractor = DEMO_CONTRACTORS[contractorId ?? ''] ?? FALLBACK_CONTRACTOR

  const [activeTab, setActiveTab] = useState<TabId>('documents')
  const [sendInductionOpen, setSendInductionOpen] = useState(false)
  const [sendingInduction, setSendingInduction] = useState(false)

  async function handleSendInduction() {
    setSendingInduction(true)
    await new Promise((r) => setTimeout(r, 900))
    setSendingInduction(false)
    setSendInductionOpen(false)
    showToast(`Induction email sent to ${contractor.contact_name}`, 'success')
  }

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: 'documents', label: 'Documents', count: contractor.documents.length },
    { id: 'visits', label: 'Visit History', count: contractor.visits.length },
    { id: 'activity', label: 'Activity Log', count: contractor.activity.length },
  ]

  const pendingDocs = contractor.documents.filter((d) => d.status === 'pending').length
  const approvedDocs = contractor.documents.filter((d) => d.status === 'approved').length

  return (
    <div className="page" style={{ maxWidth: 980 }}>

      {/* ── Breadcrumb ─────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 20 }}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => navigate('/contractors')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 12 }}
        >
          <ChevronLeft size={14} />
          Back to Contractors
        </button>

        {/* ── Profile header ─────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '24px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          {/* Avatar */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 'var(--radius-md)',
              background: 'var(--navy)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <HardHat size={28} color="white" />
          </div>

          {/* Name + meta */}
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
              <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                {contractor.name}
              </h1>
              <RiskPill level={contractor.risk_level} />
              <InductionPill status={contractor.induction_status} />
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 20px',
                fontSize: '0.8125rem',
                color: 'var(--text-muted)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Building2 size={13} /> {contractor.trade}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={13} /> {contractor.site}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={13} /> Onboarded {formatDate(contractor.onboarded_at)}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Clock size={13} /> Last active {formatRelative(contractor.last_active)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
            {contractor.induction_status !== 'complete' && (
              <Btn
                variant="primary"
                size="sm"
                icon={<Send size={13} />}
                onClick={() => setSendInductionOpen(true)}
              >
                Send Induction
              </Btn>
            )}
            <Btn
              variant="ghost"
              size="sm"
              icon={<ExternalLink size={13} />}
              onClick={() => showToast('Opening contractor portal…', 'info')}
            >
              Portal Link
            </Btn>
          </div>
        </motion.div>
      </div>

      {/* ── Info cards row ──────────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.08 }}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 12,
          marginBottom: 24,
        }}
      >
        {[
          { icon: Mail, label: 'Email', value: contractor.email },
          { icon: Phone, label: 'Phone', value: contractor.phone },
          { icon: ShieldCheck, label: 'ABN', value: contractor.abn },
          { icon: FileText, label: 'Licence', value: contractor.license_number },
        ].map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '14px 16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Icon size={13} color="var(--text-muted)" />
              <span style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {label}
              </span>
            </div>
            <div style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text)', wordBreak: 'break-all' }}>
              {value}
            </div>
          </div>
        ))}
      </motion.div>

      {/* ── Document summary bar ────────────────────────────────────────────── */}
      {pendingDocs > 0 && (
        <Alert variant="warning" title="Documents pending review">
          {pendingDocs} document{pendingDocs > 1 ? 's' : ''} uploaded by this contractor {pendingDocs > 1 ? 'are' : 'is'} awaiting verification. Go to the{' '}
          <a href="/documents" style={{ color: 'inherit', textDecoration: 'underline' }}>Documents page</a> to review.
        </Alert>
      )}

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <div style={{ marginTop: 20 }}>
        <div
          style={{
            display: 'flex',
            gap: 0,
            borderBottom: '1px solid var(--border)',
            marginBottom: 20,
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 18px',
                fontSize: '0.875rem',
                fontWeight: activeTab === tab.id ? 600 : 400,
                color: activeTab === tab.id ? 'var(--navy)' : 'var(--text-muted)',
                borderBottom: activeTab === tab.id ? '2px solid var(--navy)' : '2px solid transparent',
                marginBottom: -1,
                background: 'none',
                border: 'none',
                borderRadius: 0,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'color 0.15s',
              }}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  style={{
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    background: activeTab === tab.id ? 'var(--navy)' : 'var(--surface-alt)',
                    color: activeTab === tab.id ? 'white' : 'var(--text-muted)',
                    borderRadius: 99,
                    padding: '1px 6px',
                    transition: 'background 0.15s, color 0.15s',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Documents tab ──────────────────────────────────────────────── */}
        {activeTab === 'documents' && (
          <Card padding="none">
            {contractor.documents.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No documents uploaded yet.
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Expiry</th>
                    <th>Uploaded</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {contractor.documents.map((doc) => {
                    const isExpiringSoon =
                      doc.expiry &&
                      new Date(doc.expiry).getTime() - Date.now() < 86400000 * 60
                    return (
                      <tr key={doc.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <DocStatusIcon status={doc.status} />
                            <span style={{ fontWeight: 500, color: 'var(--text)' }}>{doc.name}</span>
                          </div>
                        </td>
                        <td>
                          <span style={{ textTransform: 'uppercase', fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.05em', color: 'var(--text-muted)' }}>
                            {doc.type}
                          </span>
                        </td>
                        <td>
                          {doc.status === 'approved' && <Badge variant="green">Approved</Badge>}
                          {doc.status === 'pending' && <Badge variant="amber">Pending Review</Badge>}
                          {doc.status === 'rejected' && <Badge variant="red">Rejected</Badge>}
                        </td>
                        <td>
                          {doc.expiry ? (
                            <span style={{ color: isExpiringSoon ? 'var(--amber)' : 'var(--text-muted)', fontSize: '0.8125rem' }}>
                              {isExpiringSoon && <AlertTriangle size={12} style={{ marginRight: 3, verticalAlign: 'middle' }} />}
                              {formatDate(doc.expiry)}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>—</span>
                          )}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                          {formatRelative(doc.uploaded_at)}
                        </td>
                        <td>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => showToast('Downloading document…', 'info')}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Download size={13} />
                            Download
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </Card>
        )}

        {/* ── Visits tab ─────────────────────────────────────────────────── */}
        {activeTab === 'visits' && (
          <Card padding="none">
            {contractor.visits.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No visits recorded yet.
              </div>
            ) : (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Site</th>
                    <th>Purpose</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {contractor.visits.map((v) => (
                    <tr key={v.id}>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                        {formatRelative(v.date)}
                      </td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.875rem' }}>
                          <MapPin size={13} color="var(--text-muted)" />
                          {v.site}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text)', fontSize: '0.875rem' }}>{v.purpose}</td>
                      <td>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                          <Clock size={13} />
                          {v.duration}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        )}

        {/* ── Activity tab ───────────────────────────────────────────────── */}
        {activeTab === 'activity' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {contractor.activity.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No activity recorded yet.
              </div>
            ) : (
              contractor.activity.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: '14px 0',
                    borderBottom: i < contractor.activity.length - 1 ? '1px solid var(--border)' : undefined,
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: 'var(--navy-tint, #e8edf7)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 2,
                    }}
                  >
                    <ShieldCheck size={14} color="var(--navy)" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text)', marginBottom: 2 }}>
                      {item.event}
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{item.detail}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {formatRelative(item.at)}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ── Compliance summary footer ───────────────────────────────────────── */}
      <div
        style={{
          marginTop: 28,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 12,
        }}
      >
        {[
          {
            label: 'Documents',
            value: `${approvedDocs}/${contractor.documents.length} approved`,
            ok: pendingDocs === 0 && contractor.documents.length > 0,
          },
          {
            label: 'Induction',
            value: contractor.induction_status === 'complete' ? 'Complete' : 'Pending',
            ok: contractor.induction_status === 'complete',
          },
          {
            label: 'Site Access',
            value: contractor.status === 'active' ? 'Authorised' : 'Suspended',
            ok: contractor.status === 'active',
          },
        ].map(({ label, value, ok }) => (
          <div
            key={label}
            style={{
              background: ok ? 'var(--green-tint, #f0fdf4)' : 'var(--amber-tint, #fffbeb)',
              border: `1px solid ${ok ? 'var(--green-border, #bbf7d0)' : 'var(--amber-border, #fde68a)'}`,
              borderRadius: 'var(--radius-md)',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            {ok
              ? <CheckCircle size={16} color="var(--green)" />
              : <AlertTriangle size={16} color="var(--amber)" />
            }
            <div>
              <div style={{ fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: ok ? 'var(--green)' : 'var(--amber)', marginBottom: 2 }}>
                {label}
              </div>
              <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>{value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Send Induction modal ────────────────────────────────────────────── */}
      <Modal
        open={sendInductionOpen}
        onClose={() => setSendInductionOpen(false)}
        title="Send Induction Email"
        size="sm"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setSendInductionOpen(false)}>Cancel</Btn>
            <Btn variant="primary" loading={sendingInduction} onClick={handleSendInduction}>
              Send Email
            </Btn>
          </>
        }
      >
        <p style={{ fontSize: '0.875rem', color: 'var(--text-sub)', lineHeight: 1.6, margin: 0 }}>
          An induction email will be sent to <strong>{contractor.contact_name}</strong> at{' '}
          <strong>{contractor.email}</strong> with a link to complete the site safety induction for{' '}
          <strong>{contractor.site}</strong>.
        </p>
      </Modal>
    </div>
  )
}
