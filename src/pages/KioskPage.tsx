import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { UserPlus, LogOut, ArrowLeft, CheckCircle, Search, QrCode, Clock } from 'lucide-react'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import { useToast } from '../components/ui'

// ─── Types ───────────────────────────────────────────────────────────────────

type KioskScreen =
  | 'home'
  | 'checkin-search'
  | 'checkin-confirm'
  | 'checkin-success'
  | 'checkout-search'
  | 'checkout-confirm'
  | 'checkout-success'

interface KioskVisitor {
  id: string
  name: string
  host: string
  scheduled: string
  type: string
}

// ─── Demo Data ────────────────────────────────────────────────────────────────

const KIOSK_VISITORS: KioskVisitor[] = [
  { id: '1', name: 'Emma Thompson', host: 'Sarah Chen', scheduled: '2:00 PM', type: 'Business Meeting' },
  { id: '2', name: 'James Wilson', host: 'Mike Rodriguez', scheduled: '3:30 PM', type: 'Interview' },
  { id: '3', name: 'Priya Sharma', host: 'Lucy Park', scheduled: '10:00 AM', type: 'Contractor Meeting' },
]

// ─── Styles ───────────────────────────────────────────────────────────────────

const S = {
  page: {
    minHeight: '100vh',
    background: 'var(--navy, #1e3a5f)',
    display: 'flex',
    flexDirection: 'column' as const,
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 32px 16px',
    color: '#fff',
  },
  logo: {
    fontSize: 26,
    fontWeight: 700,
    letterSpacing: '-0.5px',
    color: '#fff',
  } as React.CSSProperties,
  logoDot: {
    color: '#4fc3f7',
  } as React.CSSProperties,
  clock: {
    fontSize: 22,
    fontWeight: 500,
    color: 'rgba(255,255,255,0.85)',
    letterSpacing: '0.5px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  } as React.CSSProperties,
  exitBtn: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    background: 'none',
    border: '1px solid rgba(255,255,255,0.2)',
    borderRadius: 8,
    padding: '6px 14px',
    cursor: 'pointer',
  } as React.CSSProperties,
  mainArea: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px 32px 32px',
  } as React.CSSProperties,
  card: {
    background: '#fff',
    borderRadius: 24,
    padding: '48px 40px',
    width: '100%',
    maxWidth: 720,
    boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
  } as React.CSSProperties,
  homeGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 24,
    marginTop: 32,
  } as React.CSSProperties,
  actionTitle: {
    fontSize: 28,
    fontWeight: 700,
    color: '#fff',
    margin: 0,
  } as React.CSSProperties,
  actionSub: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    margin: 0,
  } as React.CSSProperties,
  heading: {
    fontSize: 32,
    fontWeight: 700,
    color: '#1e3a5f',
    margin: '0 0 8px',
  } as React.CSSProperties,
  subheading: {
    fontSize: 18,
    color: '#6b7280',
    margin: '0 0 32px',
  } as React.CSSProperties,
  searchWrapper: {
    position: 'relative' as const,
    marginBottom: 8,
  },
  searchIcon: {
    position: 'absolute' as const,
    left: 18,
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#9ca3af',
    pointerEvents: 'none' as const,
  },
  searchInput: {
    width: '100%',
    fontSize: 22,
    padding: '16px 20px 16px 52px',
    borderRadius: 14,
    border: '2px solid #e5e7eb',
    outline: 'none',
    boxSizing: 'border-box' as const,
    color: '#1e3a5f',
  } as React.CSSProperties,
  resultRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 24px',
    borderRadius: 14,
    border: '2px solid #e5e7eb',
    cursor: 'pointer',
    background: '#fff',
    marginBottom: 12,
    width: '100%',
    textAlign: 'left' as const,
  } as React.CSSProperties,
  resultName: {
    fontSize: 22,
    fontWeight: 600,
    color: '#1e3a5f',
    margin: '0 0 4px',
  } as React.CSSProperties,
  resultMeta: {
    fontSize: 15,
    color: '#6b7280',
    margin: 0,
  } as React.CSSProperties,
  visitorCard: {
    background: '#f8fafc',
    borderRadius: 16,
    padding: '28px 32px',
    margin: '24px 0',
    border: '2px solid #e5e7eb',
  } as React.CSSProperties,
  visitorName: {
    fontSize: 30,
    fontWeight: 700,
    color: '#1e3a5f',
    margin: '0 0 16px',
  } as React.CSSProperties,
  visitorRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
    fontSize: 18,
    color: '#374151',
  } as React.CSSProperties,
  visitorLabel: {
    color: '#9ca3af',
    fontSize: 15,
    minWidth: 80,
  } as React.CSSProperties,
  ghostBtn: {
    width: '100%',
    padding: '20px',
    fontSize: 20,
    fontWeight: 600,
    background: 'none',
    color: '#6b7280',
    border: '2px solid #e5e7eb',
    borderRadius: 14,
    cursor: 'pointer',
    minHeight: 64,
  } as React.CSSProperties,
  backBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'none',
    border: 'none',
    fontSize: 17,
    color: '#6b7280',
    cursor: 'pointer',
    padding: '0 0 24px',
    fontWeight: 500,
  } as React.CSSProperties,
  successCenter: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    textAlign: 'center' as const,
    padding: '8px 0',
  },
  successHeading: {
    fontSize: 34,
    fontWeight: 700,
    color: '#1e3a5f',
    margin: '24px 0 12px',
  } as React.CSSProperties,
  successBody: {
    fontSize: 20,
    color: '#374151',
    margin: '0 0 8px',
  } as React.CSSProperties,
  successNote: {
    fontSize: 17,
    color: '#6b7280',
    margin: '0 0 32px',
  } as React.CSSProperties,
  countdownText: {
    fontSize: 15,
    color: '#9ca3af',
    marginTop: 16,
  } as React.CSSProperties,
  progressTrack: {
    width: '100%',
    height: 6,
    background: '#e5e7eb',
    borderRadius: 99,
    overflow: 'hidden' as const,
    marginTop: 12,
  },
  qrLink: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 16,
    color: '#4b9cd3',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    marginTop: 20,
    padding: 0,
  } as React.CSSProperties,
  footer: {
    textAlign: 'center' as const,
    color: 'rgba(255,255,255,0.45)',
    fontSize: 15,
    padding: '0 0 24px',
    letterSpacing: '0.2px',
  },
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function useCurrentTime() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

function useCountdown(active: boolean, from: number, onFinish: () => void) {
  const [count, setCount] = useState(from)

  useEffect(() => {
    if (!active) {
      setCount(from)
      return
    }
    setCount(from)
    const id = setInterval(() => {
      setCount(c => {
        if (c <= 1) {
          clearInterval(id)
          onFinish()
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])

  return count
}

// ─── Home Screen ──────────────────────────────────────────────────────────────

interface HomeScreenProps {
  onCheckin: () => void
  onCheckout: () => void
  onExit: () => void
}

function HomeScreen({ onCheckin, onCheckout, onExit }: HomeScreenProps) {
  const time = useCurrentTime()
  const [checkinHover, setCheckinHover] = useState(false)
  const [checkoutHover, setCheckoutHover] = useState(false)

  const checkinCardStyle: React.CSSProperties = {
    background: '#0d9488',
    borderRadius: 20,
    padding: '40px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    cursor: 'pointer',
    border: 'none',
    boxShadow: checkinHover ? '0 12px 40px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.15)',
    transform: checkinHover ? 'scale(1.03)' : 'scale(1)',
    transition: 'transform 0.15s, box-shadow 0.15s',
    minHeight: 200,
  }

  const checkoutCardStyle: React.CSSProperties = {
    background: '#2563eb',
    borderRadius: 20,
    padding: '40px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    cursor: 'pointer',
    border: 'none',
    boxShadow: checkoutHover ? '0 12px 40px rgba(0,0,0,0.3)' : '0 4px 24px rgba(0,0,0,0.15)',
    transform: checkoutHover ? 'scale(1.03)' : 'scale(1)',
    transition: 'transform 0.15s, box-shadow 0.15s',
    minHeight: 200,
  }

  return (
    <>
      <div style={S.topBar}>
        <div style={S.logo}>
          VCM<span style={S.logoDot}>S</span>
        </div>
        <div style={S.clock}>
          <Clock size={18} />
          {time}
        </div>
        <button
          style={S.exitBtn}
          onDoubleClick={onExit}
          title="Double-click to exit kiosk"
        >
          Exit Kiosk
        </button>
      </div>

      <div style={S.mainArea}>
        <div style={{ width: '100%', maxWidth: 800 }}>
          <div style={{ textAlign: 'center', color: '#fff', marginBottom: 40 }}>
            <h1 style={{ fontSize: 42, fontWeight: 700, margin: '0 0 10px', letterSpacing: '-1px' }}>
              Welcome
            </h1>
            <p style={{ fontSize: 20, color: 'rgba(255,255,255,0.7)', margin: 0 }}>
              Please select an option to get started
            </p>
          </div>

          <div style={S.homeGrid}>
            <button
              style={checkinCardStyle}
              onClick={onCheckin}
              onMouseEnter={() => setCheckinHover(true)}
              onMouseLeave={() => setCheckinHover(false)}
            >
              <UserPlus size={60} color="#fff" strokeWidth={1.5} />
              <p style={S.actionTitle}>Check In</p>
              <p style={S.actionSub}>Tap to begin</p>
            </button>

            <button
              style={checkoutCardStyle}
              onClick={onCheckout}
              onMouseEnter={() => setCheckoutHover(true)}
              onMouseLeave={() => setCheckoutHover(false)}
            >
              <LogOut size={60} color="#fff" strokeWidth={1.5} />
              <p style={S.actionTitle}>Check Out</p>
              <p style={S.actionSub}>Tap to begin</p>
            </button>
          </div>
        </div>
      </div>

      <div style={S.footer}>Please see reception if you need assistance</div>
    </>
  )
}

// ─── Search Screen ────────────────────────────────────────────────────────────

interface SearchScreenProps {
  mode: 'checkin' | 'checkout'
  onBack: () => void
  onSelect: (v: KioskVisitor) => void
  showToast: (msg: string) => void
}

function SearchScreen({ mode, onBack, onSelect, showToast }: SearchScreenProps) {
  const [query, setQuery] = useState('')
  const isCheckin = mode === 'checkin'

  const searchResults: KioskVisitor[] =
    query.trim().length >= 3
      ? KIOSK_VISITORS.filter(v =>
          v.name.toLowerCase().includes(query.trim().toLowerCase())
        )
      : []

  return (
    <div style={S.mainArea}>
      <div style={S.card}>
        <button style={S.backBtn} onClick={onBack}>
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 style={S.heading}>
          {isCheckin ? 'Welcome! What is your name?' : 'Checking out?'}
        </h1>
        <p style={S.subheading}>
          {isCheckin
            ? 'Type your name to find your appointment.'
            : 'Type your name to check out.'}
        </p>

        <div style={S.searchWrapper}>
          <span style={S.searchIcon}>
            <Search size={22} />
          </span>
          <input
            autoFocus
            style={S.searchInput}
            placeholder="Start typing your name..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        {query.trim().length > 0 && query.trim().length < 3 && (
          <p style={{ fontSize: 15, color: '#9ca3af', margin: '8px 0 16px' }}>
            Keep typing to search...
          </p>
        )}

        <div style={{ marginTop: 20 }}>
          <AnimatePresence>
            {searchResults.map(visitor => (
              <motion.button
                key={visitor.id}
                style={S.resultRow}
                onClick={() => onSelect(visitor)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                whileHover={{ background: '#f0f9ff', borderColor: '#0d9488' }}
              >
                <div>
                  <p style={S.resultName}>{visitor.name}</p>
                  <p style={S.resultMeta}>
                    Host: {visitor.host} &bull; {visitor.scheduled} &bull; {visitor.type}
                  </p>
                </div>
                <ArrowLeft
                  size={20}
                  style={{ transform: 'rotate(180deg)', color: '#9ca3af', flexShrink: 0 }}
                />
              </motion.button>
            ))}
          </AnimatePresence>

          {searchResults.length === 0 && query.trim().length >= 3 && (
            <p style={{ fontSize: 17, color: '#6b7280', textAlign: 'center', padding: '16px 0' }}>
              No matching visitors found.
            </p>
          )}
        </div>

        <button
          style={S.qrLink}
          onClick={() => showToast('Please see reception to scan your QR code.')}
        >
          <QrCode size={18} />
          Can&apos;t find your name? Scan QR code
        </button>
      </div>
    </div>
  )
}

// ─── Confirm Screen ───────────────────────────────────────────────────────────

interface ConfirmScreenProps {
  mode: 'checkin' | 'checkout'
  visitor: KioskVisitor
  onConfirm: () => void
  onBack: () => void
}

function ConfirmScreen({ mode, visitor, onConfirm, onBack }: ConfirmScreenProps) {
  const isCheckin = mode === 'checkin'

  const primaryBtnStyle: React.CSSProperties = {
    width: '100%',
    padding: '20px',
    fontSize: 20,
    fontWeight: 600,
    background: isCheckin ? '#0d9488' : '#2563eb',
    color: '#fff',
    border: 'none',
    borderRadius: 14,
    cursor: 'pointer',
    marginBottom: 14,
    minHeight: 64,
  }

  return (
    <div style={S.mainArea}>
      <div style={S.card}>
        <button style={S.backBtn} onClick={onBack}>
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 style={S.heading}>Is this you?</h1>
        <p style={S.subheading}>
          {isCheckin
            ? 'Please confirm your details before checking in.'
            : 'Please confirm your details before checking out.'}
        </p>

        <div style={S.visitorCard}>
          <p style={S.visitorName}>{visitor.name}</p>
          <div style={S.visitorRow}>
            <span style={S.visitorLabel}>Host</span>
            <span style={{ fontWeight: 600 }}>{visitor.host}</span>
          </div>
          <div style={S.visitorRow}>
            <span style={S.visitorLabel}>Time</span>
            <span style={{ fontWeight: 600 }}>{visitor.scheduled}</span>
          </div>
          <div style={S.visitorRow}>
            <span style={S.visitorLabel}>Type</span>
            <span style={{ fontWeight: 600 }}>{visitor.type}</span>
          </div>
        </div>

        <button style={primaryBtnStyle} onClick={onConfirm}>
          {isCheckin ? 'Yes, Check Me In' : 'Yes, Check Me Out'}
        </button>
        <button style={S.ghostBtn} onClick={onBack}>
          Not me, go back
        </button>
      </div>
    </div>
  )
}

// ─── Success Screen ───────────────────────────────────────────────────────────

interface SuccessScreenProps {
  mode: 'checkin' | 'checkout'
  visitor: KioskVisitor
  onReturn: () => void
}

function SuccessScreen({ mode, visitor, onReturn }: SuccessScreenProps) {
  const DURATION = 5
  const count = useCountdown(true, DURATION, onReturn)
  const isCheckin = mode === 'checkin'
  const progress = (count / DURATION) * 100
  const accent = isCheckin ? '#0d9488' : '#2563eb'

  return (
    <div style={S.mainArea}>
      <div style={S.card}>
        <div style={S.successCenter}>
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <CheckCircle size={96} color={accent} strokeWidth={1.5} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            style={{ width: '100%' }}
          >
            <h1 style={S.successHeading}>
              {isCheckin ? `Welcome, ${visitor.name}!` : `Goodbye, ${visitor.name}!`}
            </h1>
            <p style={S.successBody}>
              {isCheckin ? 'You are checked in.' : 'You are checked out.'}
            </p>
            <p style={S.successNote}>
              {isCheckin
                ? `Your host ${visitor.host} has been notified.`
                : 'Safe travels!'}
            </p>

            <div style={S.progressTrack}>
              <div
                style={{
                  height: '100%',
                  width: `${progress}%`,
                  background: accent,
                  borderRadius: 99,
                  transition: 'width 0.9s linear',
                }}
              />
            </div>
            <p style={S.countdownText}>
              Returning to home in {count} second{count !== 1 ? 's' : ''}...
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function KioskPage() {
  usePageTitle('Visitor Kiosk')
  const navigate = useNavigate()

  const { showToast } = useToast()

  const [screen, setScreen] = useState<KioskScreen>('home')
  const [selectedVisitor, setSelectedVisitor] = useState<KioskVisitor | null>(null)

  const handleExit = useCallback(() => {
    navigate('/dashboard')
  }, [navigate])

  const handleSelect = useCallback((visitor: KioskVisitor, mode: 'checkin' | 'checkout') => {
    setSelectedVisitor(visitor)
    setScreen(mode === 'checkin' ? 'checkin-confirm' : 'checkout-confirm')
  }, [])

  const handleConfirm = useCallback((mode: 'checkin' | 'checkout') => {
    setScreen(mode === 'checkin' ? 'checkin-success' : 'checkout-success')
  }, [])

  const handleReturn = useCallback(() => {
    setScreen('home')
    setSelectedVisitor(null)
  }, [])

  return (
    <div style={S.page}>
      <AnimatePresence mode="wait">
        {screen === 'home' && (
          <motion.div
            key="home"
            style={{ display: 'contents' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <HomeScreen
              onCheckin={() => setScreen('checkin-search')}
              onCheckout={() => setScreen('checkout-search')}
              onExit={handleExit}
            />
          </motion.div>
        )}

        {(screen === 'checkin-search' || screen === 'checkout-search') && (
          <motion.div
            key="search"
            style={{ display: 'contents' }}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.22 }}
          >
            <SearchScreen
              mode={screen === 'checkin-search' ? 'checkin' : 'checkout'}
              onBack={handleReturn}
              onSelect={v =>
                handleSelect(v, screen === 'checkin-search' ? 'checkin' : 'checkout')
              }
              showToast={showToast}
            />
          </motion.div>
        )}

        {(screen === 'checkin-confirm' || screen === 'checkout-confirm') &&
          selectedVisitor && (
            <motion.div
              key="confirm"
              style={{ display: 'contents' }}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.22 }}
            >
              <ConfirmScreen
                mode={screen === 'checkin-confirm' ? 'checkin' : 'checkout'}
                visitor={selectedVisitor}
                onConfirm={() =>
                  handleConfirm(
                    screen === 'checkin-confirm' ? 'checkin' : 'checkout'
                  )
                }
                onBack={() =>
                  setScreen(
                    screen === 'checkin-confirm'
                      ? 'checkin-search'
                      : 'checkout-search'
                  )
                }
              />
            </motion.div>
          )}

        {(screen === 'checkin-success' || screen === 'checkout-success') &&
          selectedVisitor && (
            <motion.div
              key="success"
              style={{ display: 'contents' }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <SuccessScreen
                mode={screen === 'checkin-success' ? 'checkin' : 'checkout'}
                visitor={selectedVisitor}
                onReturn={handleReturn}
              />
            </motion.div>
          )}
      </AnimatePresence>
    </div>
  )
}
