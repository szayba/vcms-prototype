import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2,
  Clock,
  XCircle,
  FileText,
  Search,
  ChevronRight,
} from 'lucide-react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { useToast } from '../components/ui'

// ─── Types ────────────────────────────────────────────────────────────────────

export type DocStatus = 'uploaded' | 'verification_pending' | 'not_verified'

export interface ContractorDoc {
  id: string
  name: string
  status: DocStatus
}

export interface OnboardingEntry {
  id: string
  contractor_name: string
  company: string
  trade_label: string
  email: string
  invite_sent_at: string
  overall_status: 'active' | 'pending' | 'expiring' | 'suspended'
  docs: ContractorDoc[]
}

// ─── Demo data ────────────────────────────────────────────────────────────────

export const DEMO_ENTRIES: OnboardingEntry[] = [
  {
    id: 'demo-1',
    contractor_name: 'Alex Patel',
    company: 'Patel Plumbing Pty Ltd',
    trade_label: 'Plumbing',
    email: 'alex.patel@patelplumbing.com.au',
    invite_sent_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    overall_status: 'active',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'uploaded' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'verification_pending' },
      { id: 'd5', name: "Workers' Compensation",               status: 'uploaded' },
      { id: 'd6', name: 'NSW Plumbing Contractor Licence',     status: 'verification_pending' },
      { id: 'd7', name: 'Backflow Prevention Accreditation',   status: 'not_verified' },
    ],
  },
  {
    id: 'demo-2',
    contractor_name: 'Sophie Anderson',
    company: 'Anderson Civil Engineering',
    trade_label: 'Civil Works',
    email: 'sophie@andersoncivil.com.au',
    invite_sent_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    overall_status: 'active',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'uploaded' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'uploaded' },
      { id: 'd5', name: "Workers' Compensation",               status: 'uploaded' },
      { id: 'd6', name: "Builder's / Contractor Licence",      status: 'uploaded' },
      { id: 'd7', name: 'Traffic Management Accreditation',    status: 'uploaded' },
      { id: 'd8', name: 'Plant & Equipment Registrations',     status: 'uploaded' },
    ],
  },
  {
    id: 'demo-3',
    contractor_name: 'Ryan Mitchell',
    company: 'Mitchell HVAC Solutions',
    trade_label: 'HVAC',
    email: 'ryan.mitchell@mitchellhvac.com',
    invite_sent_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    overall_status: 'expiring',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'uploaded' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'verification_pending' },
      { id: 'd5', name: "Workers' Compensation",               status: 'verification_pending' },
      { id: 'd6', name: 'ARC Refrigerant Handling Licence',    status: 'verification_pending' },
      { id: 'd7', name: 'Certificate of Compliance',           status: 'not_verified' },
    ],
  },
  {
    id: 'demo-4',
    contractor_name: 'Grace Wilson',
    company: 'Wilson Fire Safety',
    trade_label: 'Fire Services',
    email: 'grace@wilsonfire.com.au',
    invite_sent_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    overall_status: 'pending',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'not_verified' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'not_verified' },
      { id: 'd5', name: "Workers' Compensation",               status: 'not_verified' },
      { id: 'd6', name: 'Fire Protection Industry Licence',    status: 'not_verified' },
      { id: 'd7', name: 'FPAS Registration',                   status: 'not_verified' },
      { id: 'd8', name: 'Plumbing Licence (Fire)',             status: 'not_verified' },
    ],
  },
  {
    id: 'demo-5',
    contractor_name: 'Lucas Campbell',
    company: 'Campbell Electrical',
    trade_label: 'Electrical',
    email: 'lucas.campbell@campbellelec.com',
    invite_sent_at: new Date(Date.now() - 14 * 86400000).toISOString(),
    overall_status: 'suspended',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'uploaded' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'uploaded' },
      { id: 'd5', name: "Workers' Compensation",               status: 'uploaded' },
      { id: 'd6', name: 'Electrical Contractor Licence',       status: 'verification_pending' },
      { id: 'd7', name: 'Certificate of Compliance (CCEW)',    status: 'not_verified' },
      { id: 'd8', name: 'High Voltage Authorisation',          status: 'not_verified' },
    ],
  },
  {
    id: 'demo-6',
    contractor_name: 'Mike Ford',
    company: 'Ford Scaffolding',
    trade_label: 'Scaffolding',
    email: 'mike@fordscaffolding.com.au',
    invite_sent_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    overall_status: 'active',
    docs: [
      { id: 'd1', name: 'White Card (CPCCOHS1001A)',           status: 'uploaded' },
      { id: 'd2', name: 'Photo ID',                            status: 'uploaded' },
      { id: 'd3', name: 'ABN Registration',                    status: 'uploaded' },
      { id: 'd4', name: 'Public Liability Insurance',          status: 'uploaded' },
      { id: 'd5', name: "Workers' Compensation",               status: 'uploaded' },
      { id: 'd6', name: 'High Risk Work Licence — Scaffolding', status: 'uploaded' },
      { id: 'd7', name: 'Safe Work Method Statement (SWMS)',   status: 'verification_pending' },
      { id: 'd8', name: 'Fall Protection Plan',                status: 'verification_pending' },
    ],
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function initials(name: string) {
  return name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2)
}

export function formatInviteDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
}

function docSummary(docs: ContractorDoc[]) {
  const total = docs.length
  const uploaded = docs.filter(d => d.status === 'uploaded').length
  const pending = docs.filter(d => d.status === 'verification_pending').length
  return { total, uploaded, pending, missing: total - uploaded - pending }
}

export const STATUS_STYLE: Record<OnboardingEntry['overall_status'], { label: string; bg: string; color: string }> = {
  active:    { label: 'Active',    bg: '#f0fdf4', color: '#16a34a' },
  pending:   { label: 'Pending',   bg: '#fffbeb', color: '#d97706' },
  expiring:  { label: 'Expiring',  bg: '#fff7ed', color: '#ea580c' },
  suspended: { label: 'Suspended', bg: '#fef2f2', color: '#dc2626' },
}

export const DOC_STATUS: Record<DocStatus, { label: string; color: string; bg: string; icon: typeof CheckCircle2 }> = {
  uploaded:             { label: 'Approved',            color: '#16a34a', bg: '#f0fdf4', icon: CheckCircle2 },
  verification_pending: { label: 'Verification Pending', color: '#d97706', bg: '#fffbeb', icon: Clock },
  not_verified:         { label: 'Not Uploaded',         color: '#6b7280', bg: '#f9fafb', icon: XCircle },
}

// ─── Status chip ──────────────────────────────────────────────────────────────

function StatusChip({ status, active, count, onClick }: {
  status: string; active: boolean; count: number; onClick: () => void
}) {
  const colors: Record<string, string> = { all: '#2563eb', active: '#16a34a', pending: '#d97706', expiring: '#ea580c', suspended: '#dc2626' }
  const bgs: Record<string, string> = { all: '#eff6ff', active: '#f0fdf4', pending: '#fffbeb', expiring: '#fff7ed', suspended: '#fef2f2' }
  const c = colors[status] ?? 'var(--text-muted)'
  const bg = bgs[status] ?? 'var(--surface-alt)'
  const label = status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)

  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        padding: '5px 14px', borderRadius: 999,
        border: active ? `2px solid ${c}` : '2px solid var(--border)',
        background: active ? bg : 'var(--surface)',
        cursor: 'pointer', fontSize: '0.8125rem', fontWeight: active ? 600 : 400,
        color: active ? c : 'var(--text-muted)', transition: 'all 0.15s',
      }}
    >
      <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: c }}>{count}</span>
      {label}
    </button>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ContractorsPage() {
  usePageTitle('Manage Contractor Onboarding')
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [entries, setEntries] = useState<OnboardingEntry[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    const raw = JSON.parse(sessionStorage.getItem('vcms_onboardings') ?? '[]')
    const fromWizard: OnboardingEntry[] = raw.map((r: {
      id: string; contractor_name: string; company: string; trade_label: string;
      email: string; created_at: string; doc_count: number;
    }) => ({
      id: r.id,
      contractor_name: r.contractor_name,
      company: r.company,
      trade_label: r.trade_label,
      email: r.email,
      invite_sent_at: r.created_at,
      overall_status: 'pending' as const,
      docs: Array.from({ length: r.doc_count }, (_, i) => ({
        id: `wd-${i}`,
        name: `Document ${i + 1}`,
        status: 'not_verified' as DocStatus,
      })),
    }))
    setEntries([...fromWizard, ...DEMO_ENTRIES])
  }, [])

  const stats = {
    all: entries.length,
    active: entries.filter(e => e.overall_status === 'active').length,
    pending: entries.filter(e => e.overall_status === 'pending').length,
    expiring: entries.filter(e => e.overall_status === 'expiring').length,
    suspended: entries.filter(e => e.overall_status === 'suspended').length,
  }

  const filtered = entries.filter(e => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      e.contractor_name.toLowerCase().includes(q) ||
      e.company.toLowerCase().includes(q) ||
      e.trade_label.toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' || e.overall_status === statusFilter
    return matchSearch && matchStatus
  })

  useEffect(() => {
    const raw = JSON.parse(sessionStorage.getItem('vcms_onboardings') ?? '[]')
    if (raw.length > 0) {
      showToast(`${raw.length} new pre-registration${raw.length > 1 ? 's' : ''} received`, 'success')
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function openPortal(entry: OnboardingEntry) {
    sessionStorage.setItem('vcms_portal_contractor', JSON.stringify(entry))
    navigate(`/contractors/${entry.id}/portal`)
  }

  return (
    <div className="page" style={{ maxWidth: 900 }}>
      {/* Header */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Contractor Onboarding</h1>
          <p className="page-sub">Review pre-registration submissions and verify compliance documents.</p>
        </div>
        <div className="page-actions" />
      </div>

      <div className="page-body">
        {/* Stat chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
          {(['all', 'active', 'pending', 'expiring', 'suspended'] as const).map(s => (
            <StatusChip key={s} status={s} active={statusFilter === s} count={stats[s]} onClick={() => setStatusFilter(s)} />
          ))}
        </div>

        {/* Search */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 12px', marginBottom: 16, maxWidth: 340 }}>
          <Search size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, company, trade…"
            style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', color: 'var(--text)', width: '100%' }}
          />
        </div>

        {/* List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {/* Header row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 160px 120px 100px', gap: 8, padding: '0 16px', marginBottom: 4 }}>
            {['Contractor', 'Trade', 'Invite Sent', 'Documents', ''].map((h, i) => (
              <div key={i} style={{ fontSize: '0.6875rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>{h}</div>
            ))}
          </div>

          <AnimatePresence initial={false}>
            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                No contractors match your filters.
              </div>
            ) : (
              filtered.map((entry, i) => {
                const st = STATUS_STYLE[entry.overall_status]
                const summary = docSummary(entry.docs)
                const docsColor = summary.uploaded === summary.total ? '#16a34a' : summary.missing > 0 ? '#dc2626' : '#d97706'

                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, delay: i * 0.03 }}
                    style={{
                      display: 'grid', gridTemplateColumns: '1fr 120px 160px 120px 100px',
                      gap: 8, alignItems: 'center',
                      padding: '14px 16px',
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      transition: 'border-color 0.12s, box-shadow 0.12s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--navy)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 2px 8px rgba(10,31,68,0.08)' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}
                  >
                    {/* Contractor */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                        background: 'var(--navy)', color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.75rem', fontWeight: 700,
                      }}>
                        {initials(entry.contractor_name)}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {entry.contractor_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {entry.company}
                        </div>
                      </div>
                    </div>

                    {/* Trade */}
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>{entry.trade_label}</div>

                    {/* Invite date + status */}
                    <div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text)', fontWeight: 500 }}>{formatInviteDate(entry.invite_sent_at)}</div>
                      <span style={{ fontSize: '0.6875rem', fontWeight: 700, background: st.bg, color: st.color, padding: '1px 7px', borderRadius: 99, display: 'inline-block', marginTop: 3 }}>
                        {st.label}
                      </span>
                    </div>

                    {/* Docs summary */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <FileText size={13} color={docsColor} />
                      <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: docsColor }}>
                        {summary.uploaded}/{summary.total}
                      </span>
                    </div>

                    {/* View button */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => openPortal(entry)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4,
                          padding: '6px 12px',
                          background: 'var(--surface-alt)', border: '1px solid var(--border)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.8125rem', fontWeight: 600, color: 'var(--navy)',
                          cursor: 'pointer', transition: 'background 0.12s',
                          whiteSpace: 'nowrap',
                        }}
                        onMouseEnter={e => (e.currentTarget.style.background = '#eff6ff')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'var(--surface-alt)')}
                      >
                        View <ChevronRight size={13} />
                      </button>
                    </div>
                  </motion.div>
                )
              })
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
