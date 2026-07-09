/**
 * GovernancePage — audit log and compliance governance
 */
import { useState, useEffect } from 'react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { Card, Btn, Badge, Alert, SearchInput, Pagination, Modal } from '../components/ui'
import { formatRelative } from '../lib/format'
import { api } from '../lib/api'
import { Download, Shield, RefreshCw, AlertTriangle } from 'lucide-react'

// ── Demo data ──────────────────────────────────────────────────────────────────

const DEMO_AUDIT = [
  {
    id: 'a1',
    event_type: 'visit_created',
    actor: 'J. Smith',
    actor_role: 'admin',
    entity_type: 'visit',
    entity_id: 'v-001',
    description: 'Visitor invitation created for Emma Thompson',
    ip: '10.0.0.1',
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'a2',
    event_type: 'contractor_approved',
    actor: 'J. Smith',
    actor_role: 'admin',
    entity_type: 'contractor',
    entity_id: 'c-001',
    description: 'Contractor Alex Patel approved and activated',
    ip: '10.0.0.1',
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'a3',
    event_type: 'document_uploaded',
    actor: 'Alex Patel',
    actor_role: 'contractor',
    entity_type: 'document',
    entity_id: 'd-001',
    description: 'Trade License uploaded for review',
    ip: '203.10.1.5',
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'a4',
    event_type: 'user_login',
    actor: 'reception@vcm.local',
    actor_role: 'security',
    entity_type: 'user',
    entity_id: 'u-003',
    description: 'User logged in from Sydney office',
    ip: '203.10.1.12',
    created_at: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: 'a5',
    event_type: 'visitor_checked_in',
    actor: 'System',
    actor_role: 'system',
    entity_type: 'visit',
    entity_id: 'v-003',
    description: 'Visitor James Wilson checked in via kiosk',
    ip: '192.168.1.10',
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
]

const DEMO_RETENTION = [
  { id: 'r1', dataType: 'Visitor Records', period: '2 years', autoDelete: true, lastPurge: '2026-01-01T00:00:00Z' },
  { id: 'r2', dataType: 'Contractor Documents', period: '7 years', autoDelete: false, lastPurge: null },
  { id: 'r3', dataType: 'Audit Logs', period: '5 years', autoDelete: true, lastPurge: '2026-01-01T00:00:00Z' },
  { id: 'r4', dataType: 'Induction Records', period: '3 years', autoDelete: true, lastPurge: '2026-03-15T00:00:00Z' },
  { id: 'r5', dataType: 'CCTV Footage Metadata', period: '90 days', autoDelete: true, lastPurge: '2026-06-01T00:00:00Z' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

type EventTypeKey =
  | 'visit_created'
  | 'contractor_approved'
  | 'document_uploaded'
  | 'user_login'
  | 'visitor_checked_in'
  | string

interface EventTypeMeta {
  label: string
  variant: 'blue' | 'green' | 'violet' | 'ghost' | 'amber' | 'red' | 'navy'
}

const EVENT_TYPE_MAP: Record<string, EventTypeMeta> = {
  visit_created:       { label: 'Visit Created',       variant: 'blue' },
  contractor_approved: { label: 'Contractor Approved', variant: 'green' },
  document_uploaded:   { label: 'Document Uploaded',   variant: 'violet' },
  user_login:          { label: 'User Login',           variant: 'ghost' },
  visitor_checked_in:  { label: 'Visitor Check-In',    variant: 'green' },
  visitor_checked_out: { label: 'Visitor Check-Out',   variant: 'ghost' },
  contractor_suspended:{ label: 'Contractor Suspended', variant: 'red' },
  document_rejected:   { label: 'Document Rejected',   variant: 'red' },
}

function getEventMeta(type: EventTypeKey): EventTypeMeta {
  return EVENT_TYPE_MAP[type] ?? { label: type.replace(/_/g, ' '), variant: 'ghost' }
}

const ROLE_VARIANT: Record<string, 'blue' | 'ghost' | 'navy' | 'amber' | 'red' | 'violet' | 'green'> = {
  admin:      'navy',
  contractor: 'amber',
  security:   'blue',
  system:     'ghost',
  user:       'ghost',
}

const ALL_EVENT_TYPES = [
  'visit_created',
  'contractor_approved',
  'document_uploaded',
  'user_login',
  'visitor_checked_in',
]

// ── Page ───────────────────────────────────────────────────────────────────────

type Tab = 'audit' | 'retention'

export default function GovernancePage() {
  usePageTitle('Governance')

  const [tab, setTab] = useState<Tab>('audit')

  // Audit log state
  const [search, setSearch] = useState('')
  const [eventTypeFilter, setEventTypeFilter] = useState('')
  const [page, setPage] = useState(1)
  const [auditRows, setAuditRows] = useState(DEMO_AUDIT)
  const [loading, setLoading] = useState(false)

  // Purge dialog state
  const [purgeOpen, setPurgeOpen] = useState(false)

  const PAGE_SIZE = 10

  useEffect(() => {
    // Attempt real fetch; fall back to demo silently
    setLoading(true)
    api
      .get<{ data: typeof DEMO_AUDIT }>('/api/v1/audit-log', {
        page, search, event_type: eventTypeFilter || undefined,
      })
      .then((res) => {
        if (res?.data?.length) setAuditRows(res.data)
      })
      .catch(() => {
        // Keep demo data
      })
      .finally(() => setLoading(false))
  }, [page, search, eventTypeFilter])

  // Client-side filter for demo
  const filtered = auditRows.filter((row) => {
    const matchSearch =
      !search ||
      row.actor.toLowerCase().includes(search.toLowerCase()) ||
      row.event_type.toLowerCase().includes(search.toLowerCase()) ||
      row.description.toLowerCase().includes(search.toLowerCase())
    const matchType = !eventTypeFilter || row.event_type === eventTypeFilter
    return matchSearch && matchType
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="page">
      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Governance</h1>
          <p className="page-sub">Compliance audit trail and data governance</p>
        </div>
        <div className="page-actions">
          {tab === 'audit' && (
            <Btn variant="ghost" icon={<Download size={15} />} size="sm">
              Export Audit Log
            </Btn>
          )}
        </div>
      </div>

      <div className="page-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* ── Tabs ── */}
        <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
          {(['audit', 'retention'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 18px',
                fontSize: '0.875rem',
                fontWeight: tab === t ? 600 : 400,
                color: tab === t ? 'var(--brand)' : 'var(--text-sub)',
                borderBottom: tab === t ? '2px solid var(--brand)' : '2px solid transparent',
                background: 'none',
                border: 'none',
                borderBottomWidth: 2,
                borderBottomStyle: 'solid',
                borderBottomColor: tab === t ? 'var(--brand)' : 'transparent',
                cursor: 'pointer',
                transition: 'color 0.15s, border-color 0.15s',
              }}
            >
              {t === 'audit' ? 'Audit Log' : 'Data Retention'}
            </button>
          ))}
        </div>

        {/* ── Audit Log tab ── */}
        {tab === 'audit' && (
          <Card padding="none">
            {/* Filter row */}
            <div
              className="filter-row"
              style={{ padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}
            >
              <SearchInput
                value={search}
                onChange={(v) => { setSearch(v); setPage(1) }}
                placeholder="Search actor or event…"
              />
              <select
                className="field-select"
                value={eventTypeFilter}
                onChange={(e) => { setEventTypeFilter(e.target.value); setPage(1) }}
                style={{ height: 34, fontSize: '0.8125rem' }}
              >
                <option value="">All event types</option>
                {ALL_EVENT_TYPES.map((et) => (
                  <option key={et} value={et}>
                    {getEventMeta(et).label}
                  </option>
                ))}
              </select>
              <Btn
                variant="ghost"
                size="sm"
                icon={<RefreshCw size={13} />}
                onClick={() => { setSearch(''); setEventTypeFilter(''); setPage(1) }}
              >
                Reset
              </Btn>
            </div>

            {/* Table */}
            <div className="tbl-wrap">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Event Type</th>
                    <th>Description</th>
                    <th>Entity</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {loading
                    ? Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i} aria-hidden="true">
                          {Array.from({ length: 6 }).map((__, j) => (
                            <td key={j}><div className="skeleton skeleton-text" style={{ width: '70%' }} /></td>
                          ))}
                        </tr>
                      ))
                    : paginated.length === 0
                    ? (
                      <tr>
                        <td colSpan={6}>
                          <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                            No audit log entries match your filters.
                          </div>
                        </td>
                      </tr>
                    )
                    : paginated.map((row) => {
                        const meta = getEventMeta(row.event_type)
                        const roleVariant = ROLE_VARIANT[row.actor_role] ?? 'ghost'
                        return (
                          <tr key={row.id}>
                            <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                              {formatRelative(row.created_at)}
                            </td>
                            <td>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{row.actor}</span>
                                <Badge variant={roleVariant} showDot={false}>
                                  {row.actor_role}
                                </Badge>
                              </div>
                            </td>
                            <td>
                              <Badge variant={meta.variant} showDot={false}>
                                {meta.label}
                              </Badge>
                            </td>
                            <td style={{ fontSize: '0.875rem', maxWidth: 280 }}>
                              {row.description}
                            </td>
                            <td>
                              <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                                {row.entity_type}/{row.entity_id}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                              {row.ip}
                            </td>
                          </tr>
                        )
                      })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  pageSize={PAGE_SIZE}
                  total={filtered.length}
                />
              </div>
            )}
          </Card>
        )}

        {/* ── Data Retention tab ── */}
        {tab === 'retention' && (
          <>
            <Alert variant="warning" title="Data governance notice">
              Retention policies are configured by your system administrator. Auto-delete is irreversible.
              Contact your administrator before requesting manual purges.
            </Alert>

            <Card padding="none">
              <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Current Retention Policies</h2>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Btn variant="ghost" size="sm" icon={<Shield size={13} />}>
                    View Audit
                  </Btn>
                  <Btn variant="danger" size="sm" icon={<AlertTriangle size={13} />} onClick={() => setPurgeOpen(true)}>
                    Request Manual Purge
                  </Btn>
                </div>
              </div>

              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Data Type</th>
                      <th>Retention Period</th>
                      <th>Auto-Delete</th>
                      <th>Last Purge</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DEMO_RETENTION.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 500 }}>{r.dataType}</td>
                        <td>
                          <Badge variant="ghost" showDot={false}>{r.period}</Badge>
                        </td>
                        <td>
                          {r.autoDelete ? (
                            <Badge variant="green" showDot>Enabled</Badge>
                          ) : (
                            <Badge variant="ghost" showDot={false}>Disabled</Badge>
                          )}
                        </td>
                        <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                          {r.lastPurge ? formatRelative(r.lastPurge) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Warning card */}
            <div
              style={{
                borderRadius: 8,
                border: '1px solid #fca5a5',
                background: '#fff1f2',
                padding: '14px 18px',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <AlertTriangle size={16} style={{ color: '#dc2626', marginTop: 1, flexShrink: 0 }} />
              <div>
                <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#b91c1c', marginBottom: 2 }}>
                  Data purge is irreversible.
                </p>
                <p style={{ fontSize: '0.8125rem', color: '#7f1d1d' }}>
                  Manually purging data cannot be undone. Contact your administrator and ensure all legal holds
                  are resolved before proceeding. An admin PIN is required to confirm any purge request.
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Purge confirmation modal ── */}
      <Modal
        open={purgeOpen}
        onClose={() => setPurgeOpen(false)}
        title="Request Manual Purge"
        size="sm"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setPurgeOpen(false)}>Cancel</Btn>
            <Btn variant="danger" onClick={() => setPurgeOpen(false)}>
              Submit Request
            </Btn>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Alert variant="danger" title="This action is irreversible">
            Purged data cannot be recovered. An administrator must approve this request with their PIN.
          </Alert>
          <div className="field">
            <label className="field-label" htmlFor="purge-data-type">Data Type</label>
            <select id="purge-data-type" className="field-select">
              {DEMO_RETENTION.map((r) => (
                <option key={r.id} value={r.id}>{r.dataType}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="purge-reason">Reason <span aria-hidden="true" style={{ color: 'var(--red)' }}>*</span></label>
            <textarea
              id="purge-reason"
              className="field-textarea"
              rows={3}
              placeholder="Provide justification for this purge request…"
            />
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            An administrator PIN will be required at the next step to authorise this request.
          </p>
        </div>
      </Modal>
    </div>
  )
}
