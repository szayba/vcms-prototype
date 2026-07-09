import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  UserPlus,
  HardHat,
  Users,
  ClipboardList,
  Settings,
  GraduationCap,
  PlayCircle,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { usePageTitle } from '../lib/hooks/usePageTitle'

// ─── Action card definitions ──────────────────────────────────────────────────

const ACTION_CARDS = [
  {
    id: 'invite-visitor',
    title: 'Invite Visitor',
    description: 'Quickly invite a visitor and send an approval link via email.',
    icon: UserPlus,
    href: '/visitors/invite',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'onboard-contractor',
    title: 'Onboard Contractor',
    description: 'Start a contractor onboarding workflow and collect compliance documents.',
    icon: HardHat,
    href: '/contractors/onboard',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'visitor-invitations',
    title: 'Manage Visitor Invitations',
    description: 'Track invitations, approvals and arrivals across all your sites.',
    icon: Users,
    href: '/visitors',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'contractor-onboarding',
    title: 'Manage Contractor Onboarding',
    description: 'View onboarding status, outstanding tasks and compliance checks.',
    icon: ClipboardList,
    href: '/contractors',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'inductions',
    title: 'Manage Inductions',
    description: 'Track site induction status for verified contractors — online module and on-site sign-off.',
    icon: GraduationCap,
    href: '/inductions',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'start-induction',
    title: 'Start an Induction',
    description: 'Launch a site induction for a verified contractor — online module or on-site sign-off.',
    icon: PlayCircle,
    href: '#',
    roles: ['admin', 'manager', 'security', 'host', 'viewer'],
  },
  {
    id: 'administration',
    title: 'Administration',
    description: 'Manage users, roles, sites and system configuration.',
    icon: Settings,
    href: '/users',
    roles: ['admin', 'manager'],
  },
]

// ─── Component ────────────────────────────────────────────────────────────────

export default function LandingPage() {
  usePageTitle('Home')
  const navigate = useNavigate()
  const { user } = useAuth()

  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.name?.split(' ')[0] ?? 'there'

  // Filter cards by role
  const visibleCards = ACTION_CARDS.filter(
    (c) => !user?.role || c.roles.includes(user.role),
  )

  return (
    <div className="page" style={{ maxWidth: 1080 }}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 40 }}>
        <motion.p
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{
            fontSize: '0.8125rem',
            fontWeight: 500,
            color: 'var(--text-muted)',
            marginBottom: 6,
            letterSpacing: '0.01em',
          }}
        >
          {greeting}, {firstName}.
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06 }}
          style={{
            fontSize: '1.875rem',
            fontWeight: 700,
            color: 'var(--text)',
            letterSpacing: '-0.025em',
            lineHeight: 1.2,
          }}
        >
          What would you like to manage today?
        </motion.h1>
      </div>

      {/* ── Action cards ────────────────────────────────────────────────────── */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: 12,
        }}
      >
        {visibleCards.map((card, i) => {
          const Icon = card.icon
          return (
            <ActionCard
              key={card.id}
              index={i}
              icon={Icon}
              title={card.title}
              description={card.description}
              onClick={() => navigate(card.href)}
            />
          )
        })}
      </div>
    </div>
  )
}

// ─── ActionCard sub-component ─────────────────────────────────────────────────

interface ActionCardProps {
  index: number
  icon: React.ElementType
  title: string
  description: string
  onClick: () => void
}

function ActionCard({ index, icon: Icon, title, description, onClick }: ActionCardProps) {
  const [hovered, setHovered] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: 0.04 * index,
        ease: [0.4, 0, 0.2, 1],
      }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick()
      }}
      aria-label={title}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '18px 20px',
        background: 'var(--surface)',
        border: `1px solid ${hovered ? 'var(--navy)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-md)',
        cursor: 'pointer',
        boxShadow: hovered
          ? '0 4px 16px rgba(10, 31, 68, 0.10)'
          : '0 1px 3px rgba(15, 23, 42, 0.04)',
        transition: 'border-color 0.15s, box-shadow 0.15s',
        outline: 'none',
        userSelect: 'none',
      }}
    >
      {/* Icon */}
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: 'var(--radius-sm)',
          background: hovered ? 'var(--navy)' : 'var(--surface-alt)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'background 0.15s',
        }}
      >
        <Icon
          size={18}
          color={hovered ? '#ffffff' : 'var(--navy)'}
          style={{ transition: 'color 0.15s' }}
        />
      </div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: '0.9375rem',
            color: 'var(--text)',
            marginBottom: 3,
            lineHeight: 1.3,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: '0.8125rem',
            color: 'var(--text-muted)',
            lineHeight: 1.5,
          }}
        >
          {description}
        </div>
      </div>

      {/* Arrow */}
      <ChevronRight
        size={15}
        style={{
          flexShrink: 0,
          color: hovered ? 'var(--navy)' : 'var(--border)',
          transition: 'color 0.15s, transform 0.15s',
          transform: hovered ? 'translateX(2px)' : 'none',
        }}
      />
    </motion.div>
  )
}
