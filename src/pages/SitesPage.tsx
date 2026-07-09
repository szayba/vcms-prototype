import { useState } from 'react'
import {
  Modal,
  Alert,
  SearchInput,
  EmptyState,
  useToast,
} from '../components/ui'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import {
  MapPin,
  Users,
  HardHat,
  Building2,
  Plus,
  Pencil,
  ToggleLeft,
  ToggleRight,
  Loader2,
} from 'lucide-react'

interface Site {
  id: string
  name: string
  address: string
  timezone: string
  capacity: number
  active_visitors: number
  active_contractors: number
  status: 'active' | 'inactive'
  default_visit_duration?: string
}

const DEMO_SITES: Site[] = [
  {
    id: 's1',
    name: 'Headquarters',
    address: '400 George St, Sydney NSW 2000',
    timezone: 'Australia/Sydney',
    capacity: 500,
    active_visitors: 3,
    active_contractors: 7,
    status: 'active',
    default_visit_duration: '1hr',
  },
  {
    id: 's2',
    name: 'CBD Office',
    address: '1 Martin Place, Sydney NSW 2000',
    timezone: 'Australia/Sydney',
    capacity: 200,
    active_visitors: 1,
    active_contractors: 2,
    status: 'active',
    default_visit_duration: '30min',
  },
  {
    id: 's3',
    name: 'Parramatta Hub',
    address: '10 Smith St, Parramatta NSW 2150',
    timezone: 'Australia/Sydney',
    capacity: 300,
    active_visitors: 0,
    active_contractors: 4,
    status: 'active',
    default_visit_duration: '2hr',
  },
  {
    id: 's4',
    name: 'Chatswood Office',
    address: '67 Albert Ave, Chatswood NSW 2067',
    timezone: 'Australia/Sydney',
    capacity: 150,
    active_visitors: 0,
    active_contractors: 0,
    status: 'inactive',
    default_visit_duration: '1hr',
  },
]

const TIMEZONES = [
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AEDT)' },
  { value: 'Australia/Melbourne', label: 'Australia/Melbourne (AEDT)' },
  { value: 'Australia/Brisbane', label: 'Australia/Brisbane (AEST)' },
  { value: 'Australia/Perth', label: 'Australia/Perth (AWST)' },
  { value: 'Australia/Adelaide', label: 'Australia/Adelaide (ACDT)' },
]

const VISIT_DURATIONS = [
  { value: '30min', label: '30 Minutes' },
  { value: '1hr', label: '1 Hour' },
  { value: '2hr', label: '2 Hours' },
  { value: '4hr', label: '4 Hours' },
  { value: '8hr', label: '8 Hours (Full Day)' },
]

const EMPTY_FORM = {
  name: '',
  address: '',
  timezone: 'Australia/Sydney',
  capacity: 100,
  status: 'active' as 'active' | 'inactive',
  default_visit_duration: '1hr',
}

// ---------------------------------------------------------------------------
// Skeleton card shown while loading
// ---------------------------------------------------------------------------
function SkeletonCard() {
  return (
    <div
      className="card"
      style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div
            className="skeleton"
            style={{ height: '1.25rem', width: '60%', borderRadius: '4px', marginBottom: '0.5rem' }}
          />
          <div className="skeleton" style={{ height: '0.875rem', width: '80%', borderRadius: '4px' }} />
        </div>
        <div className="skeleton" style={{ height: '1.25rem', width: '4rem', borderRadius: '999px' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <div className="skeleton" style={{ height: '1.25rem', width: '5rem', borderRadius: '999px' }} />
        <div className="skeleton" style={{ height: '1.25rem', width: '6rem', borderRadius: '999px' }} />
      </div>
      <div>
        <div className="skeleton" style={{ height: '6px', width: '100%', borderRadius: '999px' }} />
        <div
          className="skeleton"
          style={{ height: '0.75rem', width: '40%', borderRadius: '4px', marginTop: '0.375rem' }}
        />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', paddingTop: '0.25rem' }}>
        <div className="skeleton" style={{ height: '2rem', width: '4rem', borderRadius: '6px' }} />
        <div className="skeleton" style={{ height: '2rem', width: '6.5rem', borderRadius: '6px' }} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Individual site card
// ---------------------------------------------------------------------------
interface SiteCardProps {
  site: Site
  onEdit: (site: Site) => void
  onToggle: (site: Site) => void
}

function SiteCard({ site, onEdit, onToggle }: SiteCardProps) {
  const occupancy = site.active_visitors + site.active_contractors
  const capacityPct = site.capacity > 0 ? Math.min(100, Math.round((occupancy / site.capacity) * 100)) : 0

  const barColor =
    capacityPct >= 90 ? '#ef4444' : capacityPct >= 70 ? '#f59e0b' : '#22c55e'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{ height: '100%' }}
    >
      <div
        className="card"
        style={{
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          height: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* Header row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600, lineHeight: 1.3 }}>
              {site.name}
            </h3>
            <p
              style={{
                margin: '0.25rem 0 0',
                fontSize: '0.8125rem',
                color: 'var(--color-text-muted, #6b7280)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
              }}
            >
              <MapPin size={12} style={{ flexShrink: 0 }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {site.address}
              </span>
            </p>
          </div>
          <span
            className={`badge ${site.status === 'active' ? 'badge-green' : 'badge-ghost'}`}
            style={{ flexShrink: 0 }}
          >
            {site.status === 'active' ? 'Active' : 'Inactive'}
          </span>
        </div>

        {/* Metrics chips */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span
            className="badge badge-blue"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
          >
            <Users size={11} />
            {site.active_visitors} visitor{site.active_visitors !== 1 ? 's' : ''}
          </span>
          <span
            className="badge badge-green"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem' }}
          >
            <HardHat size={11} />
            {site.active_contractors} contractor{site.active_contractors !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Capacity bar */}
        <div>
          <div
            style={{
              background: 'var(--color-border, #e5e7eb)',
              borderRadius: '999px',
              height: '6px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${capacityPct}%`,
                background: barColor,
                borderRadius: '999px',
                transition: 'width 0.4s ease',
              }}
            />
          </div>
          <p
            style={{
              margin: '0.3rem 0 0',
              fontSize: '0.75rem',
              color: 'var(--color-text-muted, #6b7280)',
            }}
          >
            {occupancy} / {site.capacity} capacity ({capacityPct}%)
          </p>
        </div>

        {/* Footer actions — pushed to bottom */}
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: 'auto', paddingTop: '0.25rem' }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onEdit(site)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            <Pencil size={13} />
            Edit
          </button>
          <button
            className={`btn btn-sm ${site.status === 'active' ? 'btn-ghost' : 'btn-primary'}`}
            onClick={() => onToggle(site)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            {site.status === 'active' ? (
              <>
                <ToggleLeft size={13} />
                Deactivate
              </>
            ) : (
              <>
                <ToggleRight size={13} />
                Activate
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default function SitesPage() {
  usePageTitle('Sites')

  const { showToast } = useToast()

  const [sites, setSites] = useState<Site[]>(DEMO_SITES)
  const [loading] = useState(false)
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingSite, setEditingSite] = useState<Site | null>(null)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState<typeof EMPTY_FORM>({ ...EMPTY_FORM })
  const [formError, setFormError] = useState<string | null>(null)

  const filtered = sites.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.address.toLowerCase().includes(search.toLowerCase()),
  )

  // Open modal for adding a new site
  function openAdd() {
    setEditingSite(null)
    setForm({ ...EMPTY_FORM })
    setFormError(null)
    setModalOpen(true)
  }

  // Open modal pre-filled with existing site data
  function openEdit(site: Site) {
    setEditingSite(site)
    setForm({
      name: site.name,
      address: site.address,
      timezone: site.timezone,
      capacity: site.capacity,
      status: site.status,
      default_visit_duration: site.default_visit_duration ?? '1hr',
    })
    setFormError(null)
    setModalOpen(true)
  }

  // Toggle active/inactive without opening the modal
  function handleToggle(site: Site) {
    const next: 'active' | 'inactive' = site.status === 'active' ? 'inactive' : 'active'
    setSites((prev) => prev.map((s) => (s.id === site.id ? { ...s, status: next } : s)))
    showToast(`${site.name} marked as ${next}.`, 'success')
  }

  function handleField<K extends keyof typeof EMPTY_FORM>(key: K, value: (typeof EMPTY_FORM)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  // Validate and persist the form
  async function handleSave() {
    setFormError(null)

    if (!form.name.trim()) {
      setFormError('Site name is required.')
      return
    }
    if (!form.address.trim()) {
      setFormError('Address is required.')
      return
    }
    if (!form.capacity || Number(form.capacity) < 1) {
      setFormError('Capacity must be at least 1.')
      return
    }

    setSaving(true)
    // Simulate network latency
    await new Promise((r) => setTimeout(r, 500))

    if (editingSite) {
      setSites((prev) =>
        prev.map((s) =>
          s.id === editingSite.id
            ? { ...s, ...form, capacity: Number(form.capacity) }
            : s,
        ),
      )
      showToast(`${form.name} updated successfully.`, 'success')
    } else {
      const newSite: Site = {
        id: `s${Date.now()}`,
        ...form,
        capacity: Number(form.capacity),
        active_visitors: 0,
        active_contractors: 0,
      }
      setSites((prev) => [newSite, ...prev])
      showToast(`${form.name} added successfully.`, 'success')
    }

    setSaving(false)
    setModalOpen(false)
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="page">
      {/* ── Page header ── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1
            className="page-title"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Building2 size={22} />
            Sites
          </h1>
          <p className="page-sub">Manage physical sites and locations</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-primary"
            onClick={openAdd}
            style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}
          >
            <Plus size={15} />
            Add Site
          </button>
        </div>
      </div>

      {/* ── Page body ── */}
      <div className="page-body">
        {/* Search / filter row */}
        <div
          className="filter-row"
          style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}
        >
          <div style={{ maxWidth: '22rem' }}>
            <SearchInput
              value={search}
              onChange={(v) => setSearch(v)}
              placeholder="Search by name or address…"
            />
          </div>
          <span
            style={{
              marginLeft: 'auto',
              fontSize: '0.875rem',
              color: 'var(--color-text-muted, #6b7280)',
              whiteSpace: 'nowrap',
            }}
          >
            {filtered.length} site{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Skeleton state */}
        {loading && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '1rem',
            }}
          >
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <EmptyState
            icon={<Building2 size={40} />}
            title={search ? 'No sites match your search' : 'No sites yet'}
            subtitle={
              search
                ? 'Try a different search term or clear the filter.'
                : 'Add your first site to get started with site management.'
            }
            action={
              !search
                ? { label: 'Add Site', onClick: openAdd }
                : undefined
            }
          />
        )}

        {/* Site grid */}
        {!loading && filtered.length > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '1rem',
            }}
          >
            {filtered.map((site) => (
              <SiteCard key={site.id} site={site} onEdit={openEdit} onToggle={handleToggle} />
            ))}
          </div>
        )}
      </div>

      {/* ── Add / Edit modal ── */}
      <Modal
        open={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingSite ? `Edit Site — ${editingSite.name}` : 'Add Site'}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {formError && (
            <Alert variant="danger" onDismiss={() => setFormError(null)}>{formError}</Alert>
          )}

          {/* Site name */}
          <div className="field">
            <label className="field-label">Site Name *</label>
            <input
              className="field-input"
              type="text"
              placeholder="e.g. Headquarters"
              value={form.name}
              onChange={(e) => handleField('name', e.target.value)}
              disabled={saving}
            />
          </div>

          {/* Address */}
          <div className="field">
            <label className="field-label">Address *</label>
            <input
              className="field-input"
              type="text"
              placeholder="e.g. 400 George St, Sydney NSW 2000"
              value={form.address}
              onChange={(e) => handleField('address', e.target.value)}
              disabled={saving}
            />
          </div>

          {/* Timezone + Capacity */}
          <div
            className="form-row"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}
          >
            <div className="field">
              <label className="field-label">Timezone</label>
              <select
                className="field-select"
                value={form.timezone}
                onChange={(e) => handleField('timezone', e.target.value)}
                disabled={saving}
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">Capacity *</label>
              <input
                className="field-input"
                type="number"
                min={1}
                placeholder="e.g. 200"
                value={form.capacity}
                onChange={(e) =>
                  handleField('capacity', parseInt(e.target.value, 10) || 0)
                }
                disabled={saving}
              />
            </div>
          </div>

          {/* Default visit duration + Status */}
          <div
            className="form-row"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}
          >
            <div className="field">
              <label className="field-label">Default Visit Duration</label>
              <select
                className="field-select"
                value={form.default_visit_duration}
                onChange={(e) => handleField('default_visit_duration', e.target.value)}
                disabled={saving}
              >
                {VISIT_DURATIONS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label">Status</label>
              <select
                className="field-select"
                value={form.status}
                onChange={(e) =>
                  handleField('status', e.target.value as 'active' | 'inactive')
                }
                disabled={saving}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Modal footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.5rem',
              paddingTop: '0.5rem',
              borderTop: '1px solid var(--color-border, #e5e7eb)',
              marginTop: '0.25rem',
            }}
          >
            <button
              className="btn btn-ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.375rem',
                minWidth: '7rem',
                justifyContent: 'center',
              }}
            >
              {saving ? (
                <>
                  <Loader2 size={14} className="spin" />
                  Saving…
                </>
              ) : editingSite ? (
                'Save Changes'
              ) : (
                'Add Site'
              )}
            </button>
          </div>
        </div>
      </Modal>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        .spin { animation: spin 0.9s linear infinite; }
      `}</style>
    </div>
  )
}
