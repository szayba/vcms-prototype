/**
 * WatchlistPage — name screening and watchlist management
 */
import { useState, useEffect, useRef } from 'react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { Card, Btn, Alert, SearchInput, Modal, ConfirmDialog, Badge, useToast } from '../components/ui'
import { formatDate } from '../lib/format'
import { api } from '../lib/api'
import { AlertOctagon, Plus, Search, Trash2, CheckCircle, Clock } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface WatchlistEntry {
  id: string
  name: string
  reason: string
  notes: string
  added_by: string
  added_at: string
}

interface ScreenResult {
  name: string
  match: boolean
  matches: WatchlistEntry[]
  checkedAt: string
}

// ── Demo data ──────────────────────────────────────────────────────────────────

const DEMO_ENTRIES: WatchlistEntry[] = [
  {
    id: 'w1',
    name: 'John Doe',
    reason: 'Trespass order',
    notes: 'Court order dated 2025-03-01',
    added_by: 'J. Smith',
    added_at: '2025-03-01T00:00:00Z',
  },
  {
    id: 'w2',
    name: 'Jane Smith',
    reason: 'Fraud investigation',
    notes: 'Pending police investigation',
    added_by: 'Admin',
    added_at: '2025-06-15T00:00:00Z',
  },
]

// ── Page ───────────────────────────────────────────────────────────────────────

export default function WatchlistPage() {
  usePageTitle('Watchlist')
  const { showToast } = useToast()

  // ── Watchlist entries state ──
  const [entries, setEntries] = useState<WatchlistEntry[]>(DEMO_ENTRIES)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // ── Add entry modal ──
  const [addOpen, setAddOpen] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', reason: '', notes: '' })
  const [addErrors, setAddErrors] = useState<{ name?: string; reason?: string }>({})
  const [addSaving, setAddSaving] = useState(false)

  // ── Remove confirm ──
  const [removeTarget, setRemoveTarget] = useState<WatchlistEntry | null>(null)
  const [removing, setRemoving] = useState(false)

  // ── Name check state ──
  const [checkName, setCheckName] = useState('')
  const [checkLoading, setCheckLoading] = useState(false)
  const [checkResult, setCheckResult] = useState<ScreenResult | null>(null)
  const [recentChecks, setRecentChecks] = useState<ScreenResult[]>([])
  const checkInputRef = useRef<HTMLInputElement>(null)

  // Fetch entries on mount
  useEffect(() => {
    setLoading(true)
    api
      .get<{ data: WatchlistEntry[] }>('/api/v1/watchlist/entries')
      .then((res) => {
        if (res?.data?.length) setEntries(res.data)
      })
      .catch(() => {
        // Keep demo data
      })
      .finally(() => setLoading(false))
  }, [])

  // Filtered entries
  const filtered = entries.filter((e) =>
    !search ||
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.reason.toLowerCase().includes(search.toLowerCase())
  )

  // ── Add entry handlers ──
  function openAdd() {
    setAddForm({ name: '', reason: '', notes: '' })
    setAddErrors({})
    setAddOpen(true)
  }

  async function handleAdd() {
    const errs: { name?: string; reason?: string } = {}
    if (!addForm.name.trim()) errs.name = 'Name is required'
    if (!addForm.reason.trim()) errs.reason = 'Reason is required'
    if (Object.keys(errs).length) { setAddErrors(errs); return }

    setAddSaving(true)
    try {
      const res = await api.post<WatchlistEntry>('/api/v1/watchlist/entries', {
        name: addForm.name.trim(),
        reason: addForm.reason.trim(),
        notes: addForm.notes.trim(),
      })
      const newEntry: WatchlistEntry = res ?? {
        id: `w${Date.now()}`,
        name: addForm.name.trim(),
        reason: addForm.reason.trim(),
        notes: addForm.notes.trim(),
        added_by: 'You',
        added_at: new Date().toISOString(),
      }
      setEntries((prev) => [newEntry, ...prev])
      setAddOpen(false)
      showToast(`"${newEntry.name}" added to watchlist`, 'success')
    } catch {
      // Optimistic add with demo entry
      const newEntry: WatchlistEntry = {
        id: `w${Date.now()}`,
        name: addForm.name.trim(),
        reason: addForm.reason.trim(),
        notes: addForm.notes.trim(),
        added_by: 'You',
        added_at: new Date().toISOString(),
      }
      setEntries((prev) => [newEntry, ...prev])
      setAddOpen(false)
      showToast(`"${newEntry.name}" added to watchlist`, 'success')
    } finally {
      setAddSaving(false)
    }
  }

  // ── Remove handlers ──
  async function handleRemove() {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await api.delete(`/api/v1/watchlist/entries/${removeTarget.id}`)
    } catch {
      // Ignore
    } finally {
      setEntries((prev) => prev.filter((e) => e.id !== removeTarget.id))
      showToast(`"${removeTarget.name}" removed from watchlist`, 'info')
      setRemoveTarget(null)
      setRemoving(false)
    }
  }

  // ── Name check handler ──
  async function handleCheck() {
    const name = checkName.trim()
    if (!name) return

    setCheckLoading(true)
    setCheckResult(null)

    try {
      const res = await api.post<{ match: boolean; matches: WatchlistEntry[] }>(
        '/api/v1/watchlist/check',
        { name }
      )
      const result: ScreenResult = {
        name,
        match: res?.match ?? false,
        matches: res?.matches ?? [],
        checkedAt: new Date().toISOString(),
      }
      setCheckResult(result)
      setRecentChecks((prev) => [result, ...prev].slice(0, 5))
    } catch {
      // Demo: check against local entries
      const matches = entries.filter(
        (e) => e.name.toLowerCase().includes(name.toLowerCase())
      )
      const result: ScreenResult = {
        name,
        match: matches.length > 0,
        matches,
        checkedAt: new Date().toISOString(),
      }
      setCheckResult(result)
      setRecentChecks((prev) => [result, ...prev].slice(0, 5))
    } finally {
      setCheckLoading(false)
    }
  }

  return (
    <div className="page">
      {/* ── Header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Watchlist</h1>
          <p className="page-sub">Name screening and access restriction management</p>
        </div>
        <div className="page-actions">
          <Btn variant="primary" icon={<Plus size={15} />} onClick={openAdd}>
            Add Entry
          </Btn>
        </div>
      </div>

      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '55fr 45fr', gap: 20, alignItems: 'start' }}>
          {/* ── Left panel: Watchlist entries ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card padding="none">
              {/* Panel header */}
              <div
                style={{
                  padding: '14px 16px',
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AlertOctagon size={16} style={{ color: 'var(--red, #dc2626)' }} />
                  <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Watchlist Entries</h2>
                  <Badge variant="red" showDot={false}>{entries.length}</Badge>
                </div>
              </div>

              {/* Search */}
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)' }}>
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search by name or reason…"
                />
              </div>

              {/* Table */}
              <div className="tbl-wrap">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Reason</th>
                      <th>Added By</th>
                      <th>Added</th>
                      <th style={{ width: 48 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading
                      ? Array.from({ length: 3 }).map((_, i) => (
                          <tr key={i} aria-hidden="true">
                            {Array.from({ length: 5 }).map((__, j) => (
                              <td key={j}><div className="skeleton skeleton-text" style={{ width: '70%' }} /></td>
                            ))}
                          </tr>
                        ))
                      : filtered.length === 0
                      ? (
                        <tr>
                          <td colSpan={5}>
                            <div style={{ padding: '32px', textAlign: 'center' }}>
                              <div style={{ color: 'var(--text-muted)', marginBottom: 8 }}>
                                <AlertOctagon size={24} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                              </div>
                              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                                {search ? 'No entries match your search.' : 'The watchlist is currently empty.'}
                              </p>
                            </div>
                          </td>
                        </tr>
                      )
                      : filtered.map((entry) => (
                        <tr key={entry.id}>
                          <td>
                            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{entry.name}</span>
                            {entry.notes && (
                              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                {entry.notes}
                              </p>
                            )}
                          </td>
                          <td>
                            <Badge variant="red" showDot={false}>{entry.reason}</Badge>
                          </td>
                          <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                            {entry.added_by}
                          </td>
                          <td style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {formatDate(entry.added_at)}
                          </td>
                          <td>
                            <button
                              onClick={() => setRemoveTarget(entry)}
                              style={{
                                padding: '4px 6px',
                                borderRadius: 6,
                                color: 'var(--text-muted)',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                              }}
                              aria-label={`Remove ${entry.name} from watchlist`}
                              title="Remove entry"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          {/* ── Right panel: Quick name check ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Panel header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Search size={16} style={{ color: 'var(--brand)' }} />
                  <h2 style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Quick Name Check</h2>
                </div>

                {/* Input + button */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    ref={checkInputRef}
                    type="text"
                    className="field-input"
                    value={checkName}
                    onChange={(e) => setCheckName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleCheck() }}
                    placeholder="Enter name to screen…"
                    style={{ flex: 1 }}
                    aria-label="Name to screen against watchlist"
                  />
                  <Btn
                    variant="primary"
                    onClick={handleCheck}
                    loading={checkLoading}
                    disabled={!checkName.trim()}
                  >
                    Check Now
                  </Btn>
                </div>

                {/* Result area */}
                <div
                  style={{
                    minHeight: 120,
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  {checkLoading ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 12,
                        padding: 32,
                        color: 'var(--text-muted)',
                      }}
                    >
                      <svg
                        className="animate-spin"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        width={24}
                        height={24}
                        aria-hidden="true"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span style={{ fontSize: '0.875rem' }}>Screening name…</span>
                    </div>
                  ) : !checkResult ? (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: 32,
                        color: 'var(--text-muted)',
                        textAlign: 'center',
                      }}
                    >
                      <Search size={22} style={{ opacity: 0.35 }} />
                      <p style={{ fontSize: '0.875rem' }}>
                        Enter a name above to screen against the watchlist
                      </p>
                    </div>
                  ) : checkResult.match ? (
                    /* Match found */
                    <div style={{ background: '#fff1f2', padding: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <AlertOctagon size={16} style={{ color: '#dc2626', flexShrink: 0 }} />
                        <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#b91c1c' }}>
                          Watchlist match found
                        </span>
                      </div>
                      {checkResult.matches.map((m) => (
                        <div
                          key={m.id}
                          style={{
                            background: '#fff',
                            border: '1px solid #fca5a5',
                            borderRadius: 6,
                            padding: '10px 12px',
                            marginBottom: 8,
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#b91c1c', marginBottom: 4 }}>
                            {m.name}
                          </div>
                          <div style={{ fontSize: '0.8125rem', color: '#7f1d1d', marginBottom: 2 }}>
                            <strong>Reason:</strong> {m.reason}
                          </div>
                          {m.notes && (
                            <div style={{ fontSize: '0.8125rem', color: '#7f1d1d', marginBottom: 2 }}>
                              <strong>Notes:</strong> {m.notes}
                            </div>
                          )}
                          <div style={{ fontSize: '0.75rem', color: '#9f1239', marginTop: 4 }}>
                            Added {formatDate(m.added_at)} by {m.added_by}
                          </div>
                        </div>
                      ))}
                      <p style={{ fontSize: '0.75rem', color: '#9f1239', marginTop: 4 }}>
                        Do not grant site access. Notify your site manager immediately.
                      </p>
                    </div>
                  ) : (
                    /* Clear */
                    <div
                      style={{
                        background: '#f0fdf4',
                        padding: 24,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 8,
                        textAlign: 'center',
                      }}
                    >
                      <CheckCircle size={28} style={{ color: '#16a34a' }} />
                      <p style={{ fontWeight: 600, color: '#15803d', fontSize: '0.9375rem' }}>
                        No watchlist matches found
                      </p>
                      <p style={{ fontSize: '0.8125rem', color: '#166534' }}>
                        for &ldquo;{checkResult.name}&rdquo;
                      </p>
                    </div>
                  )}
                </div>

                {/* Recent checks history */}
                {recentChecks.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                      Recent Checks
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {recentChecks.map((r, i) => (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            borderRadius: 6,
                            background: 'var(--surface-raised, var(--surface))',
                            border: '1px solid var(--border)',
                            cursor: 'pointer',
                          }}
                          onClick={() => { setCheckName(r.name); setCheckResult(r) }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter') { setCheckName(r.name); setCheckResult(r) } }}
                          aria-label={`Re-screen ${r.name}`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Clock size={12} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                            <span style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{r.name}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {r.match ? (
                              <Badge variant="red" showDot={false}>Match</Badge>
                            ) : (
                              <Badge variant="green" showDot={false}>Clear</Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Info alert */}
            <Alert variant="info">
              Name screening checks against all active watchlist entries. Partial name matches are flagged.
              Results are not stored and are for operational use only.
            </Alert>
          </div>
        </div>
      </div>

      {/* ── Add Entry modal ── */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Watchlist Entry"
        size="sm"
        footer={
          <>
            <Btn variant="ghost" onClick={() => setAddOpen(false)} disabled={addSaving}>
              Cancel
            </Btn>
            <Btn variant="danger" loading={addSaving} onClick={handleAdd}>
              Add to Watchlist
            </Btn>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Alert variant="warning">
            Only add individuals with a documented security or legal justification.
          </Alert>

          <div className="field">
            <label className="field-label" htmlFor="wl-name">
              Full Name <span aria-hidden="true" style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              id="wl-name"
              type="text"
              className="field-input"
              value={addForm.name}
              onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. John Doe"
              aria-required="true"
              aria-invalid={!!addErrors.name}
            />
            {addErrors.name && (
              <span style={{ fontSize: '0.75rem', color: 'var(--red)', marginTop: 4, display: 'block' }}>
                {addErrors.name}
              </span>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="wl-reason">
              Reason <span aria-hidden="true" style={{ color: 'var(--red)' }}>*</span>
            </label>
            <input
              id="wl-reason"
              type="text"
              className="field-input"
              value={addForm.reason}
              onChange={(e) => setAddForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="e.g. Trespass order, Fraud investigation"
              aria-required="true"
              aria-invalid={!!addErrors.reason}
            />
            {addErrors.reason && (
              <span style={{ fontSize: '0.75rem', color: 'var(--red)', marginTop: 4, display: 'block' }}>
                {addErrors.reason}
              </span>
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="wl-notes">
              Notes <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              id="wl-notes"
              className="field-textarea"
              rows={3}
              value={addForm.notes}
              onChange={(e) => setAddForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Additional context, reference numbers, etc."
            />
          </div>
        </div>
      </Modal>

      {/* ── Remove confirm dialog ── */}
      <ConfirmDialog
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove}
        title="Remove from Watchlist"
        message={
          removeTarget
            ? `Are you sure you want to remove "${removeTarget.name}" from the watchlist? They will no longer be flagged during name screening.`
            : ''
        }
        confirmLabel={removing ? 'Removing…' : 'Remove Entry'}
        variant="danger"
      />
    </div>
  )
}
