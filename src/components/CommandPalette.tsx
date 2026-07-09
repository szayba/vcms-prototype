/**
 * components/CommandPalette.tsx
 * VCM Command Centre — Cmd+K quick-navigation overlay
 *
 * Features:
 *  - Opens on Ctrl+K / Cmd+K (handled by AppShell; also handles it internally)
 *  - Fuzzy search through all nav items
 *  - Recent pages (persisted to sessionStorage)
 *  - Keyboard arrow navigation
 *  - ESC / click-backdrop to close
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertOctagon,
  Archive,
  BarChart3,
  Bell,
  Clock,
  FileText,
  GraduationCap,
  HardHat,
  LayoutDashboard,
  Mail,
  MapPin,
  Monitor,
  Search,
  Shield,
  Siren,
  Tag,
  UserCog,
  Users,
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Nav item registry (mirrors AppShell nav)
// ─────────────────────────────────────────────────────────────────────────────

interface NavEntry {
  id: string
  label: string
  path: string
  section: string
  icon: ReactNode
  keywords?: string[]
}

const ALL_ROUTES: NavEntry[] = [
  { id: 'dashboard',      label: 'Dashboard',      path: '/dashboard',      section: 'Overview',    icon: <LayoutDashboard size={16} />, keywords: ['home', 'overview', 'kpi', 'stats'] },
  { id: 'visitors',       label: 'Visitors',        path: '/visitors',       section: 'Operations',  icon: <Users size={16} />,           keywords: ['visit', 'guest', 'sign in', 'register'] },
  { id: 'contractors',    label: 'Contractors',     path: '/contractors',    section: 'Operations',  icon: <HardHat size={16} />,         keywords: ['contractor', 'worker', 'subcontractor'] },
  { id: 'documents',      label: 'Documents',       path: '/documents',      section: 'Compliance',  icon: <FileText size={16} />,        keywords: ['doc', 'file', 'upload', 'certificate', 'license'] },
  { id: 'inductions',     label: 'Inductions',      path: '/inductions',     section: 'Compliance',  icon: <GraduationCap size={16} />,   keywords: ['induct', 'training', 'onboard', 'safety'] },
  { id: 'reports',        label: 'Reports',         path: '/reports',        section: 'Compliance',  icon: <BarChart3 size={16} />,       keywords: ['report', 'analytics', 'chart', 'export'] },
  { id: 'governance',     label: 'Governance',      path: '/governance',     section: 'Compliance',  icon: <Shield size={16} />,          keywords: ['policy', 'audit', 'governance', 'compliance'] },
  { id: 'watchlist',      label: 'Watchlist',       path: '/watchlist',      section: 'Compliance',  icon: <AlertOctagon size={16} />,    keywords: ['watch', 'alert', 'flag', 'ban', 'block'] },
  { id: 'notifications',  label: 'Notifications',   path: '/notifications',  section: 'Admin',       icon: <Bell size={16} />,            keywords: ['notif', 'alert', 'message', 'reminder'] },
  { id: 'invitations',    label: 'Invitations',     path: '/invitations',    section: 'Admin',       icon: <Mail size={16} />,            keywords: ['invite', 'email', 'request'] },
  { id: 'sites',          label: 'Sites',           path: '/sites',          section: 'Admin',       icon: <MapPin size={16} />,          keywords: ['site', 'location', 'building', 'depot', 'office'] },
  { id: 'visit-types',    label: 'Visit Types',     path: '/visit-types',    section: 'Admin',       icon: <Tag size={16} />,             keywords: ['visit type', 'category', 'tag'] },
  { id: 'users',          label: 'Users',           path: '/users',          section: 'Admin',       icon: <UserCog size={16} />,         keywords: ['user', 'account', 'staff', 'admin', 'permission', 'role'] },
  { id: 'data-lifecycle', label: 'Data Lifecycle',  path: '/data-lifecycle', section: 'Admin',       icon: <Archive size={16} />,         keywords: ['data', 'retention', 'archive', 'purge', 'lifecycle'] },
  { id: 'emergency',      label: 'Emergency',       path: '/emergency',      section: 'Security',    icon: <Siren size={16} />,           keywords: ['emergency', 'evacuation', 'incident', 'alarm'] },
  { id: 'kiosk',          label: 'Kiosk Mode',      path: '/kiosk',          section: 'Tools',       icon: <Monitor size={16} />,         keywords: ['kiosk', 'tablet', 'self-service', 'reception'] },
]

const RECENT_KEY = 'vcm_recent_pages'
const MAX_RECENT = 5

function getRecent(): string[] {
  try {
    return JSON.parse(sessionStorage.getItem(RECENT_KEY) ?? '[]')
  } catch {
    return []
  }
}

function addRecent(path: string) {
  const prev = getRecent().filter((p) => p !== path)
  const next = [path, ...prev].slice(0, MAX_RECENT)
  sessionStorage.setItem(RECENT_KEY, JSON.stringify(next))
}

// ─────────────────────────────────────────────────────────────────────────────
// Fuzzy match scoring
// ─────────────────────────────────────────────────────────────────────────────

function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase()
  const t = target.toLowerCase()
  if (t === q) return 100
  if (t.startsWith(q)) return 90
  if (t.includes(q)) return 70

  // Character-by-character match
  let qi = 0
  let consecutive = 0
  let score = 0
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++
      consecutive++
      score += consecutive * 2
    } else {
      consecutive = 0
    }
  }
  if (qi < q.length) return 0 // didn't match all query chars
  return score
}

function searchEntries(query: string, entries: NavEntry[]): NavEntry[] {
  if (!query.trim()) return []
  const q = query.trim()
  const scored = entries
    .map((entry) => {
      const labelScore = fuzzyScore(q, entry.label)
      const sectionScore = fuzzyScore(q, entry.section) * 0.5
      const keywordScore = Math.max(
        0,
        ...(entry.keywords ?? []).map((kw) => fuzzyScore(q, kw) * 0.8)
      )
      return { entry, score: Math.max(labelScore, sectionScore, keywordScore) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
  return scored.map((x) => x.entry)
}

// ─────────────────────────────────────────────────────────────────────────────
// CommandPalette component
// ─────────────────────────────────────────────────────────────────────────────

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const [recent, setRecent] = useState<string[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  // Refresh recent on open
  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIdx(0)
      setRecent(getRecent())
      setTimeout(() => inputRef.current?.focus(), 30)
    }
  }, [open])

  const results = useMemo(() => searchEntries(query, ALL_ROUTES), [query])

  const recentEntries = useMemo(
    () =>
      recent
        .map((path) => ALL_ROUTES.find((r) => r.path === path))
        .filter(Boolean) as NavEntry[],
    [recent]
  )

  const displayItems: NavEntry[] = query.trim() ? results : recentEntries
  const hasResults = displayItems.length > 0

  const handleSelect = useCallback(
    (entry: NavEntry) => {
      addRecent(entry.path)
      setRecent(getRecent())
      navigate(entry.path)
      onClose()
    },
    [navigate, onClose]
  )

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (hasResults ? Math.min(i + 1, displayItems.length - 1) : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (displayItems[activeIdx]) handleSelect(displayItems[activeIdx])
    }
  }

  // Scroll active item into view
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const active = list.querySelector<HTMLElement>('[data-active="true"]')
    active?.scrollIntoView({ block: 'nearest' })
  }, [activeIdx])

  // Reset active idx on results change
  useEffect(() => {
    setActiveIdx(0)
  }, [query])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 400,
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            paddingTop: 'clamp(60px, 12vh, 140px)',
            paddingLeft: 16,
            paddingRight: 16,
            background: 'rgba(15,23,42,0.4)',
            backdropFilter: 'blur(3px)',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.13 }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <motion.div
            style={{
              width: '100%',
              maxWidth: 580,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-xl)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: 'calc(100vh - 180px)',
            }}
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.16, ease: [0.4, 0, 0.2, 1] }}
            onKeyDown={handleKeyDown}
          >
            {/* Search input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <Search
                size={17}
                style={{ color: 'var(--text-muted)', flexShrink: 0 }}
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, features…"
                aria-label="Search navigation"
                aria-autocomplete="list"
                aria-controls="cmd-results"
                aria-activedescendant={displayItems[activeIdx] ? `cmd-item-${displayItems[activeIdx].id}` : undefined}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.9375rem',
                  fontFamily: 'var(--font)',
                  color: 'var(--text)',
                  background: 'transparent',
                }}
              />
              <kbd
                style={{
                  fontSize: '0.6875rem',
                  background: 'var(--surface-alt)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '2px 6px',
                  fontFamily: 'var(--mono)',
                  color: 'var(--text-muted)',
                  flexShrink: 0,
                }}
              >
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div
              id="cmd-results"
              ref={listRef}
              role="listbox"
              aria-label="Navigation results"
              style={{ overflowY: 'auto', flex: 1 }}
            >
              {/* Section header */}
              {!query.trim() && recentEntries.length > 0 && (
                <div
                  style={{
                    padding: '8px 16px 4px',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Clock size={11} aria-hidden="true" />
                  Recent
                </div>
              )}

              {!query.trim() && recentEntries.length === 0 && (
                <div
                  style={{
                    padding: '8px 16px 4px',
                    fontSize: '0.6875rem',
                    fontWeight: 600,
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: 'var(--text-muted)',
                  }}
                >
                  All pages
                </div>
              )}

              {query.trim() && results.length === 0 && (
                <div
                  style={{
                    padding: '32px 16px',
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.875rem',
                  }}
                >
                  No results for <strong style={{ color: 'var(--text-sub)' }}>"{query}"</strong>
                </div>
              )}

              {/* Show all routes when no query & no recent */}
              {!query.trim() && recentEntries.length === 0 &&
                ALL_ROUTES.map((entry, i) => (
                  <ResultItem
                    key={entry.id}
                    entry={entry}
                    active={i === activeIdx}
                    onSelect={handleSelect}
                    onHover={() => setActiveIdx(i)}
                  />
                ))
              }

              {/* Recent or search results */}
              {displayItems.length > 0 &&
                displayItems.map((entry, i) => (
                  <ResultItem
                    key={entry.id}
                    entry={entry}
                    active={i === activeIdx}
                    onSelect={handleSelect}
                    onHover={() => setActiveIdx(i)}
                    query={query}
                  />
                ))
              }
            </div>

            {/* Footer hint */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '8px 16px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface-alt)',
              }}
            >
              {[
                ['↑↓', 'navigate'],
                ['↵', 'select'],
                ['ESC', 'close'],
              ].map(([key, label]) => (
                <span
                  key={key}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.6875rem', color: 'var(--text-muted)' }}
                >
                  <kbd style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '1px 5px',
                    fontFamily: 'var(--mono)',
                    fontSize: '0.6875rem',
                    color: 'var(--text-sub)',
                  }}>{key}</kbd>
                  {label}
                </span>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ResultItem — single row
// ─────────────────────────────────────────────────────────────────────────────

interface ResultItemProps {
  entry: NavEntry
  active: boolean
  onSelect: (entry: NavEntry) => void
  onHover: () => void
  query?: string
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>
  const q = query.toLowerCase()
  const idx = text.toLowerCase().indexOf(q)
  if (idx === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, idx)}
      <mark style={{ background: 'var(--brand-light)', color: 'var(--brand)', fontWeight: 600, borderRadius: 2, padding: '0 1px' }}>
        {text.slice(idx, idx + q.length)}
      </mark>
      {text.slice(idx + q.length)}
    </>
  )
}

function ResultItem({ entry, active, onSelect, onHover, query = '' }: ResultItemProps) {
  return (
    <div
      id={`cmd-item-${entry.id}`}
      role="option"
      aria-selected={active}
      data-active={active}
      onClick={() => onSelect(entry)}
      onMouseEnter={onHover}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 16px',
        cursor: 'pointer',
        background: active ? 'var(--brand-light)' : undefined,
        borderLeft: `3px solid ${active ? 'var(--brand)' : 'transparent'}`,
        transition: 'background var(--dur-fast) var(--ease)',
      }}
    >
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: 'var(--radius)',
          background: active ? 'var(--brand)' : 'var(--surface-alt)',
          border: `1px solid ${active ? 'var(--brand)' : 'var(--border)'}`,
          color: active ? '#fff' : 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          transition: 'all var(--dur-fast) var(--ease)',
        }}
        aria-hidden="true"
      >
        {entry.icon}
      </span>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: '0.875rem',
            fontWeight: 500,
            color: active ? 'var(--brand)' : 'var(--text)',
            lineHeight: 1.3,
          }}
        >
          <HighlightMatch text={entry.label} query={query} />
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {entry.section}
        </div>
      </div>

      <span
        style={{
          fontSize: '0.6875rem',
          color: active ? 'var(--brand)' : 'var(--text-muted)',
          opacity: active ? 1 : 0,
          transition: 'opacity var(--dur-fast) var(--ease)',
        }}
        aria-hidden="true"
      >
        ↵
      </span>
    </div>
  )
}

export default CommandPalette
