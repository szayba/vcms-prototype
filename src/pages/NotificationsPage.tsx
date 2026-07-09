import { useState } from 'react'
import { EmptyState, useToast } from '../components/ui'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle,
  AlertTriangle,
  UserCheck,
  GraduationCap,
  Clock,
  Info,
  BellOff,
} from 'lucide-react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { formatRelative } from '../lib/format'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type NotificationType =
  | 'contractor_approved'
  | 'document_expiring'
  | 'visitor_checked_in'
  | 'induction_complete'
  | 'visitor_overdue'
  | 'system'

interface Notification {
  id: string
  type: NotificationType
  title: string
  body: string
  read: boolean
  created_at: string
  link: string
}

type FilterTab = 'all' | 'unread' | 'system'
type DateGroup = 'Today' | 'Yesterday' | 'This Week' | 'Earlier'

// ---------------------------------------------------------------------------
// Demo data
// ---------------------------------------------------------------------------

const DEMO_NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'contractor_approved',
    title: 'Contractor Approved',
    body: 'Alex Patel from Patel Plumbing has been approved and activated.',
    read: false,
    created_at: new Date(Date.now() - 1800000).toISOString(),
    link: '/contractors/1',
  },
  {
    id: 'n2',
    type: 'document_expiring',
    title: 'Document Expiring Soon',
    body: "Ryan Mitchell's Public Liability Insurance expires in 7 days.",
    read: false,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    link: '/contractors/3',
  },
  {
    id: 'n3',
    type: 'visitor_checked_in',
    title: 'Visitor Arrived',
    body: 'James Wilson has checked in for the 2:00 PM meeting with Mike Rodriguez.',
    read: true,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    link: '/visitors',
  },
  {
    id: 'n4',
    type: 'induction_complete',
    title: 'Induction Completed',
    body: 'Sophie Anderson has completed the site safety induction.',
    read: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    link: '/inductions',
  },
  {
    id: 'n5',
    type: 'visitor_overdue',
    title: 'Visitor Overdue',
    body: 'Emma Thompson was scheduled to check out at 3:00 PM but has not yet departed.',
    read: false,
    created_at: new Date(Date.now() - 3900000).toISOString(),
    link: '/visitors',
  },
]

// ---------------------------------------------------------------------------
// Icon + colour config
// ---------------------------------------------------------------------------

interface TypeConfig {
  Icon: React.ElementType
  color: string
  bgColor: string
}

const TYPE_CONFIG: Record<NotificationType, TypeConfig> = {
  contractor_approved: {
    Icon: CheckCircle,
    color: '#16a34a',
    bgColor: 'rgba(22,163,74,0.12)',
  },
  document_expiring: {
    Icon: AlertTriangle,
    color: '#d97706',
    bgColor: 'rgba(217,119,6,0.12)',
  },
  visitor_checked_in: {
    Icon: UserCheck,
    color: '#2563eb',
    bgColor: 'rgba(37,99,235,0.12)',
  },
  induction_complete: {
    Icon: GraduationCap,
    color: '#16a34a',
    bgColor: 'rgba(22,163,74,0.12)',
  },
  visitor_overdue: {
    Icon: Clock,
    color: '#ea580c',
    bgColor: 'rgba(234,88,12,0.12)',
  },
  system: {
    Icon: Info,
    color: '#6b7280',
    bgColor: 'rgba(107,114,128,0.12)',
  },
}

// ---------------------------------------------------------------------------
// Date grouping helpers
// ---------------------------------------------------------------------------

function getDateGroup(isoString: string): DateGroup {
  const now = new Date()
  const date = new Date(isoString)

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday.getTime() - 86400000)
  const startOfWeek = new Date(startOfToday.getTime() - 6 * 86400000)

  if (date >= startOfToday) return 'Today'
  if (date >= startOfYesterday) return 'Yesterday'
  if (date >= startOfWeek) return 'This Week'
  return 'Earlier'
}

const GROUP_ORDER: DateGroup[] = ['Today', 'Yesterday', 'This Week', 'Earlier']

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function NotificationsPage() {
  usePageTitle('Notifications')

  const navigate = useNavigate()
  const { showToast } = useToast()

  const [notifications, setNotifications] = useState<Notification[]>(DEMO_NOTIFICATIONS)
  const [activeTab, setActiveTab] = useState<FilterTab>('all')
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // ---------------------------------------------------------------------------
  // Derived state
  // ---------------------------------------------------------------------------

  const unreadCount = notifications.filter((n) => !n.read).length

  const filtered = notifications.filter((n) => {
    if (activeTab === 'unread') return !n.read
    if (activeTab === 'system') return n.type === 'system'
    return true
  })

  const grouped = GROUP_ORDER.reduce<Record<DateGroup, Notification[]>>(
    (acc, group) => {
      acc[group] = filtered.filter((n) => getDateGroup(n.created_at) === group)
      return acc
    },
    { Today: [], Yesterday: [], 'This Week': [], Earlier: [] },
  )

  const hasAnyResults = filtered.length > 0

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  function markAsRead(id: string) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    )
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    showToast('All notifications marked as read.', 'success')
  }

  function handleNotificationClick(notification: Notification) {
    markAsRead(notification.id)
    navigate(notification.link)
  }

  // ---------------------------------------------------------------------------
  // Render helpers
  // ---------------------------------------------------------------------------

  function renderGroupHeader(label: DateGroup) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          margin: '1.5rem 0 0.5rem',
        }}
      >
        <span
          style={{
            fontSize: '0.7rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--color-text-muted, #6b7280)',
            whiteSpace: 'nowrap',
          }}
        >
          {label}
        </span>
        <div
          style={{
            flex: 1,
            height: '1px',
            backgroundColor: 'var(--color-border, #e5e7eb)',
          }}
        />
      </div>
    )
  }

  function renderNotificationItem(notification: Notification) {
    const config = TYPE_CONFIG[notification.type] ?? TYPE_CONFIG.system
    const { Icon, color, bgColor } = config
    const isHovered = hoveredId === notification.id
    const isUnread = !notification.read

    return (
      <div
        key={notification.id}
        role="button"
        tabIndex={0}
        onClick={() => handleNotificationClick(notification)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleNotificationClick(notification)
          }
        }}
        onMouseEnter={() => setHoveredId(notification.id)}
        onMouseLeave={() => setHoveredId(null)}
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: '0.875rem',
          padding: '0.875rem 1rem',
          borderRadius: '0.5rem',
          cursor: 'pointer',
          backgroundColor: isHovered
            ? 'var(--color-surface-hover, rgba(0,0,0,0.04))'
            : 'transparent',
          transition: 'background-color 0.15s ease',
          outline: 'none',
        }}
      >
        {/* Icon circle */}
        <div
          style={{
            flexShrink: 0,
            width: 40,
            height: 40,
            borderRadius: '50%',
            backgroundColor: bgColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 2,
          }}
        >
          <Icon size={18} color={color} strokeWidth={2} />
        </div>

        {/* Text content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: isUnread ? 600 : 400,
              fontSize: '0.9rem',
              color: 'var(--color-text, #111827)',
              marginBottom: '0.2rem',
              lineHeight: 1.4,
            }}
          >
            {notification.title}
          </div>
          <div
            style={{
              fontSize: '0.825rem',
              color: 'var(--color-text-muted, #6b7280)',
              lineHeight: 1.45,
              marginBottom: '0.3rem',
            }}
          >
            {notification.body}
          </div>
          <div
            style={{
              fontSize: '0.75rem',
              color: 'var(--color-text-subtle, #9ca3af)',
            }}
          >
            {formatRelative(notification.created_at)}
          </div>
        </div>

        {/* Unread indicator dot */}
        <div
          style={{
            flexShrink: 0,
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: isUnread ? '#2563eb' : 'transparent',
            marginTop: 6,
            transition: 'background-color 0.2s ease',
          }}
          aria-hidden="true"
        />
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="page">
      {/* Page header */}
      <div className="page-head">
        <div className="page-head-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <h1 className="page-title">Notifications</h1>
            {unreadCount > 0 && (
              <span
                className="badge badge-blue"
                style={{
                  fontSize: '0.75rem',
                  minWidth: 22,
                  textAlign: 'center',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unreadCount}
              </span>
            )}
          </div>
          <p className="page-sub">Stay up to date with activity across your site.</p>
        </div>
        <div className="page-actions">
          <button
            className="btn btn-ghost btn-sm"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark All Read
          </button>
        </div>
      </div>

      {/* Page body */}
      <div className="page-body">
        <div className="card" style={{ padding: '1rem 1.25rem 1.25rem' }}>

          {/* Filter tabs */}
          <div
            style={{
              display: 'flex',
              gap: '0.375rem',
              marginBottom: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            {(
              [
                { key: 'all' as FilterTab, label: 'All' },
                { key: 'unread' as FilterTab, label: 'Unread' },
                { key: 'system' as FilterTab, label: 'System' },
              ]
            ).map(({ key, label }) => (
              <button
                key={key}
                className={`btn btn-sm ${activeTab === key ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setActiveTab(key)}
                style={{ borderRadius: '999px' }}
              >
                {label}
                {key === 'unread' && unreadCount > 0 && (
                  <span
                    style={{
                      marginLeft: '0.375rem',
                      background: activeTab === 'unread'
                        ? 'rgba(255,255,255,0.3)'
                        : '#2563eb',
                      color: '#fff',
                      borderRadius: '999px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '0 5px',
                      lineHeight: '1.6',
                      display: 'inline-block',
                    }}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Notifications feed */}
          {!hasAnyResults ? (
            <div style={{ padding: '2rem 0' }}>
              <EmptyState
                icon={<BellOff size={36} strokeWidth={1.5} />}
                title="No notifications"
                subtitle={
                  activeTab === 'unread'
                    ? "You're all caught up — no unread notifications."
                    : activeTab === 'system'
                      ? 'No system notifications to show.'
                      : 'No notifications yet.'
                }
              />
            </div>
          ) : (
            <div>
              {GROUP_ORDER.map((group) => {
                const items = grouped[group]
                if (items.length === 0) return null
                return (
                  <div key={group}>
                    {renderGroupHeader(group)}
                    <div>
                      {items.map((notification) =>
                        renderNotificationItem(notification),
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
