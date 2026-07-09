/**
 * UsersPage — user account and role management
 */
import { useState, useEffect } from 'react'
import {
  Badge,
  Btn,
  Card,
  Modal,
  StatusBadge,
  SearchInput,
  EmptyState,
  ConfirmDialog,
  useToast,
} from '../components/ui'
import type { StatusValue } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { formatRelative } from '../lib/format'
import { UserPlus, ShieldCheck } from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

type Role = 'admin' | 'manager' | 'security' | 'host' | 'viewer'
type UserStatus = 'active' | 'inactive'

interface VcmUser {
  id: string
  name: string
  email: string
  role: Role
  status: UserStatus
  last_login: string
  avatar_initials: string
}

// ─── Demo data ────────────────────────────────────────────────────────────────

const DEMO_USERS: VcmUser[] = [
  {
    id: 'u1',
    name: 'Jordan Smith',
    email: 'admin@vcm.local',
    role: 'admin',
    status: 'active',
    last_login: new Date(Date.now() - 3600000).toISOString(),
    avatar_initials: 'JS',
  },
  {
    id: 'u2',
    name: 'Taylor Lee',
    email: 'manager@vcm.local',
    role: 'manager',
    status: 'active',
    last_login: new Date(Date.now() - 86400000).toISOString(),
    avatar_initials: 'TL',
  },
  {
    id: 'u3',
    name: 'Sam Parker',
    email: 'reception@vcm.local',
    role: 'security',
    status: 'active',
    last_login: new Date(Date.now() - 172800000).toISOString(),
    avatar_initials: 'SP',
  },
  {
    id: 'u4',
    name: 'Casey Wong',
    email: 'lead.host@vcm.local',
    role: 'host',
    status: 'active',
    last_login: new Date(Date.now() - 259200000).toISOString(),
    avatar_initials: 'CW',
  },
  {
    id: 'u5',
    name: 'Morgan Davis',
    email: 'jane.host@vcm.local',
    role: 'host',
    status: 'active',
    last_login: new Date(Date.now() - 604800000).toISOString(),
    avatar_initials: 'MD',
  },
]

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'security', label: 'Security' },
  { value: 'host', label: 'Host' },
  { value: 'viewer', label: 'Viewer' },
]

function roleBadgeClass(role: Role): string {
  switch (role) {
    case 'admin':    return 'badge badge-navy'
    case 'manager':  return 'badge badge-blue'
    case 'security': return 'badge badge-amber'
    case 'host':     return 'badge badge-green'
    case 'viewer':
    default:         return 'badge badge-ghost'
  }
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

function UserAvatar({ initials }: { initials: string }) {
  return (
    <div
      style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        background: '#1e293b',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 600,
        fontSize: 13,
        letterSpacing: '0.04em',
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      {initials}
    </div>
  )
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="skeleton"
            style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0 }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="skeleton" style={{ width: 130, height: 13, borderRadius: 4 }} />
            <div className="skeleton" style={{ width: 170, height: 11, borderRadius: 4 }} />
          </div>
        </div>
      </td>
      <td>
        <div className="skeleton" style={{ width: 72, height: 20, borderRadius: 4 }} />
      </td>
      <td>
        <div className="skeleton" style={{ width: 60, height: 20, borderRadius: 4 }} />
      </td>
      <td>
        <div className="skeleton" style={{ width: 90, height: 13, borderRadius: 4 }} />
      </td>
      <td>
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="skeleton" style={{ width: 96, height: 28, borderRadius: 4 }} />
          <div className="skeleton" style={{ width: 82, height: 28, borderRadius: 4 }} />
        </div>
      </td>
    </tr>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function UsersPage() {
  usePageTitle('Users')

  const { showToast } = useToast()

  // Data
  const [users, setUsers] = useState<VcmUser[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'' | Role>('')

  // Invite modal
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<Role>('host')
  const [inviteSend, setInviteSend] = useState(true)
  const [inviteSubmitting, setInviteSubmitting] = useState(false)

  // Change role modal
  const [changeRoleUser, setChangeRoleUser] = useState<VcmUser | null>(null)
  const [pendingRole, setPendingRole] = useState<Role>('host')
  const [roleSubmitting, setRoleSubmitting] = useState(false)

  // Deactivate confirm
  const [deactivateUser, setDeactivateUser] = useState<VcmUser | null>(null)

  // Simulate API fetch with skeleton
  useEffect(() => {
    const timer = setTimeout(() => {
      setUsers(DEMO_USERS)
      setLoading(false)
    }, 800)
    return () => clearTimeout(timer)
  }, [])

  // Filtered list
  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    const matchRole = !roleFilter || u.role === roleFilter
    return matchSearch && matchRole
  })

  // ── Invite submit ──────────────────────────────────────────────────────────

  function handleInviteSubmit(e: React.FormEvent) {
    e.preventDefault()
    setInviteSubmitting(true)
    setTimeout(() => {
      showToast(`Invitation sent to ${inviteEmail}`, 'success')
      setInviteOpen(false)
      setInviteName('')
      setInviteEmail('')
      setInviteRole('host')
      setInviteSend(true)
      setInviteSubmitting(false)
    }, 600)
  }

  function closeInvite() {
    if (inviteSubmitting) return
    setInviteOpen(false)
    setInviteName('')
    setInviteEmail('')
    setInviteRole('host')
    setInviteSend(true)
  }

  // ── Change role submit ────────────────────────────────────────────────────

  function openChangeRole(user: VcmUser) {
    setChangeRoleUser(user)
    setPendingRole(user.role)
  }

  function handleRoleSave() {
    if (!changeRoleUser) return
    setRoleSubmitting(true)
    setTimeout(() => {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === changeRoleUser.id ? { ...u, role: pendingRole } : u
        )
      )
      showToast(`Role updated to "${pendingRole}" for ${changeRoleUser.name}`, 'success')
      setChangeRoleUser(null)
      setRoleSubmitting(false)
    }, 500)
  }

  // ── Deactivate confirm ────────────────────────────────────────────────────

  function handleDeactivate() {
    if (!deactivateUser) return
    setUsers((prev) =>
      prev.map((u) =>
        u.id === deactivateUser.id ? { ...u, status: 'inactive' } : u
      )
    )
    showToast(`${deactivateUser.name} has been deactivated`, 'warning')
    setDeactivateUser(null)
  }

  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="page">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Users</h1>
          <p className="page-sub">Manage platform users and access roles</p>
        </div>
        <div className="page-actions">
          <Btn
            variant="primary"
            icon={<UserPlus size={15} />}
            onClick={() => setInviteOpen(true)}
          >
            Invite User
          </Btn>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      <div className="page-body">
        <Card>
          {/* Filters */}
          <div
            className="filter-row"
            style={{ display: 'flex', gap: 12, padding: '16px 16px 0' }}
          >
            <div style={{ flex: 1, maxWidth: 320 }}>
              <SearchInput
                value={search}
                onChange={(v: string) => setSearch(v)}
                placeholder="Search by name or email…"
              />
            </div>
            <select
              className="field-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as '' | Role)}
              style={{ minWidth: 150 }}
            >
              <option value="">All Roles</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Table */}
          <div className="tbl-wrap" style={{ marginTop: 16 }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Last Login</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <>
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                  </>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: '40px 0' }}>
                      <EmptyState
                        icon={<UserPlus size={32} />}
                        title="No users found"
                        subtitle={
                          search || roleFilter
                            ? 'Try adjusting your search or role filter.'
                            : 'Invite your first user to get started.'
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  filtered.map((user) => (
                    <tr key={user.id}>
                      {/* User */}
                      <td>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <UserAvatar initials={user.avatar_initials} />
                          <div>
                            <div
                              style={{
                                fontWeight: 500,
                                fontSize: 14,
                                lineHeight: '1.3',
                              }}
                            >
                              {user.name}
                            </div>
                            <div
                              style={{
                                fontSize: 12,
                                color: 'var(--color-text-muted, #64748b)',
                              }}
                            >
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td>
                        <span
                          className={roleBadgeClass(user.role)}
                          style={{ textTransform: 'capitalize' }}
                        >
                          {user.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        {user.status === 'inactive'
                          ? <Badge variant="ghost">Inactive</Badge>
                          : <StatusBadge status={user.status as StatusValue} />}
                      </td>

                      {/* Last login */}
                      <td
                        style={{
                          fontSize: 13,
                          color: 'var(--color-text-muted, #64748b)',
                        }}
                      >
                        {formatRelative(user.last_login)}
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => openChangeRole(user)}
                          >
                            <ShieldCheck
                              size={13}
                              style={{ marginRight: 4, flexShrink: 0 }}
                            />
                            Change Role
                          </button>
                          {user.status === 'active' && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => setDeactivateUser(user)}
                            >
                              Deactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* ── Invite User modal ───────────────────────────────────────────────── */}
      <Modal
        open={inviteOpen}
        onClose={closeInvite}
        title="Invite User"
      >
        <form onSubmit={handleInviteSubmit}>
          <div
            className="form-row"
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div className="field">
              <label className="field-label">Full Name</label>
              <input
                className="field-input"
                type="text"
                placeholder="e.g. Alex Johnson"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Email Address</label>
              <input
                className="field-input"
                type="email"
                placeholder="e.g. alex@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label className="field-label">Role</label>
              <select
                className="field-select"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Role)}
              >
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={inviteSend}
                onChange={(e) => setInviteSend(e.target.checked)}
              />
              Send invitation email immediately
            </label>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              marginTop: 24,
            }}
          >
            <button
              type="button"
              className="btn btn-ghost"
              onClick={closeInvite}
              disabled={inviteSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={inviteSubmitting}
            >
              {inviteSubmitting ? 'Sending…' : 'Send Invitation'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Change Role modal ───────────────────────────────────────────────── */}
      <Modal
        open={!!changeRoleUser}
        onClose={() => !roleSubmitting && setChangeRoleUser(null)}
        title={
          changeRoleUser
            ? `Change Role — ${changeRoleUser.name}`
            : 'Change Role'
        }
      >
        <div className="field" style={{ marginBottom: 24 }}>
          <label className="field-label">New Role</label>
          <select
            className="field-select"
            value={pendingRole}
            onChange={(e) => setPendingRole(e.target.value as Role)}
          >
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div
          style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}
        >
          <button
            className="btn btn-ghost"
            onClick={() => setChangeRoleUser(null)}
            disabled={roleSubmitting}
          >
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={handleRoleSave}
            disabled={roleSubmitting}
          >
            {roleSubmitting ? 'Saving…' : 'Save'}
          </button>
        </div>
      </Modal>

      {/* ── Deactivate ConfirmDialog ────────────────────────────────────────── */}
      {deactivateUser && (
        <ConfirmDialog
          open={!!deactivateUser}
          title={`Deactivate ${deactivateUser.name}?`}
          message="This will revoke their access immediately."
          confirmLabel="Deactivate"
          variant="danger"
          onConfirm={handleDeactivate}
          onClose={() => setDeactivateUser(null)}
        />
      )}
    </div>
  )
}
