/**
 * components/AppShell.tsx
 * VCM Command Centre — Main layout shell
 *
 * Wraps all authenticated pages with:
 *  - Fixed sidebar (240px) with full nav tree
 *  - Fixed topbar (56px) with search, notifications, user menu
 *  - Scrollable content area
 *  - Mobile: off-canvas sidebar + bottom nav
 *
 * Usage:
 *   <AppShell>
 *     <Outlet />
 *   </AppShell>
 *
 * Or wrap with Outlet directly:
 *   <Route element={<AppShell />}>
 *     <Route path="/dashboard" element={<Dashboard />} />
 *   </Route>
 *
 * useShell() — update page title from any child page
 */

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell,
  ChevronDown,
  Home,
  LogOut,
  Search,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { CommandPalette } from './CommandPalette'

// ─────────────────────────────────────────────────────────────────────────────
// Shell context (page title updates, notification badge, sidebar state)
// ─────────────────────────────────────────────────────────────────────────────

interface ShellContextValue {
  pageTitle: string
  setPageTitle: (title: string) => void
  notifCount: number
  setNotifCount: (n: number) => void
  siteLabel: string
  setSiteLabel: (s: string) => void
}

const ShellContext = createContext<ShellContextValue | null>(null)

export function useShell() {
  const ctx = useContext(ShellContext)
  if (!ctx) throw new Error('useShell must be used inside AppShell')
  return ctx
}

// ─────────────────────────────────────────────────────────────────────────────
// Topbar
// ─────────────────────────────────────────────────────────────────────────────

interface TopbarProps {
  pageTitle: string
  siteLabel: string
  notifCount: number
  onSearchClick: () => void
}

function Topbar({ pageTitle, siteLabel, notifCount, onSearchClick }: TopbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)
  const initials = user?.avatar_initials ?? 'U'

  useEffect(() => {
    if (!userMenuOpen) return
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [userMenuOpen])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="topbar" role="banner">
      {/* Left: brand home link + page title */}
      <div className="topbar-left">
        {/* VCMS home brand */}
        <Link
          to="/"
          aria-label="Go to home"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            flexShrink: 0,
            marginRight: 4,
          }}
        >
          <div style={{
            width: 30,
            height: 30,
            borderRadius: 7,
            background: 'var(--navy)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.6875rem',
            fontWeight: 800,
            color: 'white',
            letterSpacing: '-0.01em',
            flexShrink: 0,
          }}>
            VC
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text)' }}>VCMS</span>
            <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', fontWeight: 400 }}>TfNSW</span>
          </div>
        </Link>

        {/* Separator */}
        <div style={{ width: 1, height: 20, background: 'var(--border)', marginRight: 12, flexShrink: 0 }} />

        {/* Home icon shortcut */}
        <Link
          to="/"
          aria-label="Home"
          title="Home"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 30,
            height: 30,
            borderRadius: 'var(--radius-sm)',
            color: 'var(--text-muted)',
            flexShrink: 0,
            textDecoration: 'none',
            transition: 'background 0.12s, color 0.12s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--surface-alt)'; (e.currentTarget as HTMLElement).style.color = 'var(--navy)' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)' }}
        >
          <Home size={16} />
        </Link>

        <span className="topbar-title truncate" aria-live="polite" style={{ marginLeft: 4 }}>{pageTitle}</span>
        {siteLabel && (
          <span className="topbar-org" aria-label={`Current site: ${siteLabel}`}>
            — {siteLabel}
          </span>
        )}
      </div>

      {/* Center: search trigger */}
      <div className="topbar-center">
        <button
          className="topbar-search"
          onClick={onSearchClick}
          aria-label="Open command palette (Ctrl+K)"
          role="search"
          style={{ cursor: 'text', width: '260px' }}
        >
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} aria-hidden="true" />
          <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', flex: 1, textAlign: 'left' }}>
            Search… <kbd style={{
              fontSize: '0.6875rem',
              background: 'var(--surface-alt)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '1px 4px',
              fontFamily: 'var(--mono)',
              color: 'var(--text-muted)',
            }}>⌘K</kbd>
          </span>
        </button>
      </div>

      {/* Right */}
      <div className="topbar-right">
        {/* System status dot */}
        <div
          title="System operational"
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: 'var(--green)',
            boxShadow: '0 0 0 2px var(--green-bg)',
            flexShrink: 0,
          }}
          aria-label="System status: operational"
          role="img"
        />

        {/* Notifications */}
        <button
          className="topbar-icon-btn"
          aria-label={notifCount > 0 ? `${notifCount} notifications` : 'Notifications'}
          onClick={() => navigate('/notifications')}
        >
          <Bell size={17} />
          {notifCount > 0 && (
            <span className="topbar-notif-dot" aria-hidden="true" />
          )}
        </button>

        {/* User dropdown */}
        <div className="dropdown" ref={userMenuRef}>
          <button
            className="topbar-icon-btn"
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            aria-label="User menu"
            style={{
              width: 'auto',
              paddingLeft: 8,
              paddingRight: 8,
              gap: 6,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                background: 'var(--brand)',
                color: '#fff',
                fontSize: '0.6875rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              {initials}
            </div>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text)', maxWidth: 100 }} className="truncate">
              {user?.name}
            </span>
            <ChevronDown
              size={13}
              style={{
                color: 'var(--text-muted)',
                transform: userMenuOpen ? 'rotate(180deg)' : undefined,
                transition: 'transform var(--dur-fast) var(--ease)',
              }}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence>
            {userMenuOpen && (
              <motion.div
                className="dropdown-menu"
                style={{ minWidth: 200 }}
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.13 }}
                role="menu"
              >
                <div style={{ padding: '12px 14px 8px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {user?.email}
                  </div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>
                    {user?.role} · {user?.org_name}
                  </div>
                </div>
                <button
                  className="dropdown-item danger"
                  role="menuitem"
                  onClick={() => { setUserMenuOpen(false); handleLogout() }}
                >
                  <LogOut size={14} aria-hidden="true" />
                  Log out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// AppShell — root layout (no sidebar — home-button navigation)
// ─────────────────────────────────────────────────────────────────────────────

interface AppShellProps {
  children?: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { user } = useAuth()
  const [cmdOpen, setCmdOpen] = useState(false)

  const [pageTitle, setPageTitle] = useState('Home')
  const [notifCount, setNotifCount] = useState(0)
  const [siteLabel, setSiteLabel] = useState(user?.org_name ?? '')

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setCmdOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  return (
    <ShellContext.Provider
      value={{ pageTitle, setPageTitle, notifCount, setNotifCount, siteLabel, setSiteLabel }}
    >
      <div className="layout">
        <div className="main-content">
          <Topbar
            pageTitle={pageTitle}
            siteLabel={siteLabel}
            notifCount={notifCount}
            onSearchClick={() => setCmdOpen(true)}
          />

          <main id="main-content" tabIndex={-1}>
            {children ?? <Outlet />}
          </main>
        </div>

        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      </div>

      <style>{`
        #main-content:focus { outline: none; }
        @media (max-width: 767px) {
          .topbar-center { display: none; }
        }
      `}</style>
    </ShellContext.Provider>
  )
}

export default AppShell
