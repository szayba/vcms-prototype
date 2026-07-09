/**
 * LoginPage — split-panel authentication entry point.
 * Left panel: deep navy branding (desktop only).
 * Right panel: white login form.
 * Renders WITHOUT AppShell (public route).
 */
import { useState, FormEvent } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Lock, Mail, Building2, ArrowRight, ShieldCheck } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Alert } from '../components/ui'

const DEMO_ORG = 'demo-org'
const DEMO_EMAIL = 'admin@vcm.local'
const DEMO_PASSWORD = 'demo1234'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from =
    (location.state as { from?: { pathname: string } })?.from?.pathname ?? '/'

  const [orgId, setOrgId] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function fillDemo() {
    setOrgId(DEMO_ORG)
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError(null)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(email, password, orgId)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        background: '#f1f5f9',
      }}
    >
      {/* ── Left panel — branding (hidden on narrow screens) ────────────── */}
      <div
        aria-hidden="true"
        style={{
          width: '45%',
          minWidth: 360,
          background: 'linear-gradient(160deg, #0a1f44 0%, #0d2a5e 60%, #1a3a7a 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 48px 40px',
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
        }}
        className="login-left-panel"
      >
        {/* Decorative circles */}
        <div
          style={{
            position: 'absolute',
            top: -80,
            right: -80,
            width: 320,
            height: 320,
            borderRadius: '50%',
            background: 'rgba(37,99,235,0.15)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -60,
            left: -60,
            width: 240,
            height: 240,
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.04)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '40%',
            left: '20%',
            width: 180,
            height: 180,
            borderRadius: '50%',
            background: 'rgba(37,99,235,0.08)',
            pointerEvents: 'none',
          }}
        />

        {/* Top: logo + wordmark */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 56 }}>
            <div
              style={{
                width: 44,
                height: 44,
                background: '#2563eb',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                fontWeight: 800,
                color: '#fff',
                letterSpacing: '-0.02em',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(37,99,235,0.4)',
              }}
            >
              VC
            </div>
            <div>
              <div
                style={{
                  fontSize: '1.125rem',
                  fontWeight: 700,
                  color: '#fff',
                  letterSpacing: '-0.01em',
                }}
              >
                VCMS
              </div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>
                Command Centre
              </div>
            </div>
          </div>

          <h2
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              color: '#fff',
              letterSpacing: '-0.03em',
              lineHeight: 1.2,
              marginBottom: 16,
              maxWidth: 320,
            }}
          >
            Visitor &amp; Contractor Management
          </h2>
          <p
            style={{
              color: 'rgba(255,255,255,0.55)',
              fontSize: '0.9375rem',
              lineHeight: 1.65,
              maxWidth: 300,
            }}
          >
            Streamline site access, document compliance and contractor inductions — all in one
            place.
          </p>
        </div>

        {/* Middle: feature pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            { label: 'Digital visitor invitations & QR check-in' },
            { label: 'Contractor onboarding & compliance tracking' },
            { label: 'Real-time site muster & emergency reports' },
          ].map((f) => (
            <div
              key={f.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                color: 'rgba(255,255,255,0.75)',
                fontSize: '0.8125rem',
              }}
            >
              <ShieldCheck size={15} color="#60a5fa" style={{ flexShrink: 0 }} />
              {f.label}
            </div>
          ))}
        </div>

        {/* Bottom: TfNSW attribution */}
        <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.75rem' }}>
          © {new Date().getFullYear()} Transport for NSW · All rights reserved
        </div>
      </div>

      {/* ── Right panel — login form ─────────────────────────────────────── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '32px 24px',
          background: '#fff',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
          style={{ width: '100%', maxWidth: 400 }}
        >
          {/* Mobile-only logo (left panel hidden on mobile) */}
          <div
            className="login-mobile-logo"
            style={{
              display: 'none',
              alignItems: 'center',
              gap: 10,
              marginBottom: 32,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                background: 'var(--navy, #0a1f44)',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.875rem',
                fontWeight: 800,
                color: '#fff',
              }}
            >
              VC
            </div>
            <span
              style={{
                fontSize: '1.0625rem',
                fontWeight: 700,
                color: 'var(--text, #0f172a)',
              }}
            >
              VCMS Command Centre
            </span>
          </div>

          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: 700,
              color: 'var(--text, #0f172a)',
              letterSpacing: '-0.02em',
              marginBottom: 6,
            }}
          >
            Sign in to your account
          </h1>
          <p
            style={{
              fontSize: '0.875rem',
              color: 'var(--text-muted, #94a3b8)',
              marginBottom: 28,
            }}
          >
            Enter your credentials to access the command centre.
          </p>

          {/* Error alert */}
          {error && (
            <div style={{ marginBottom: 16 }}>
              <Alert variant="danger" onDismiss={() => setError(null)}>
                {error}
              </Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Organisation ID */}
            <div className="field">
              <label className="field-label" htmlFor="org-id">
                Organisation ID
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Building2
                  size={15}
                  color="var(--text-muted, #94a3b8)"
                  style={{
                    position: 'absolute',
                    left: 12,
                    pointerEvents: 'none',
                    flexShrink: 0,
                  }}
                />
                <input
                  id="org-id"
                  type="text"
                  className="field-input"
                  value={orgId}
                  onChange={(e) => setOrgId(e.target.value)}
                  placeholder="e.g. tfnsw or leave blank for demo"
                  autoComplete="organization"
                  style={{ paddingLeft: 36 }}
                />
              </div>
            </div>

            {/* Email */}
            <div className="field">
              <label className="field-label" htmlFor="email">
                Email address
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Mail
                  size={15}
                  color="var(--text-muted, #94a3b8)"
                  style={{
                    position: 'absolute',
                    left: 12,
                    pointerEvents: 'none',
                    flexShrink: 0,
                  }}
                />
                <input
                  id="email"
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organisation.gov.au"
                  required
                  autoComplete="email"
                  autoFocus
                  style={{ paddingLeft: 36 }}
                />
              </div>
            </div>

            {/* Password */}
            <div className="field">
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Lock
                  size={15}
                  color="var(--text-muted, #94a3b8)"
                  style={{
                    position: 'absolute',
                    left: 12,
                    pointerEvents: 'none',
                    flexShrink: 0,
                  }}
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  style={{ paddingLeft: 36, paddingRight: 40 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 10,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted, #94a3b8)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '2px',
                  }}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={loading}
              style={{
                width: '100%',
                marginTop: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {loading ? (
                <>
                  <span
                    className="spinner"
                    style={{ width: 16, height: 16 }}
                    aria-hidden="true"
                  />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Demo shortcut */}
          <div
            style={{
              marginTop: 24,
              padding: '14px 16px',
              background: '#f8fafc',
              border: '1px dashed var(--border, #e2e8f0)',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--text, #0f172a)',
                  marginBottom: 2,
                }}
              >
                Try Demo Mode
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)' }}>
                Pre-filled credentials for exploration
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={fillDemo}
              style={{ flexShrink: 0 }}
            >
              Fill demo
            </button>
          </div>

          <p
            style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted, #94a3b8)',
              marginTop: 20,
              textAlign: 'center',
              lineHeight: 1.6,
            }}
          >
            Having trouble? Contact your system administrator.
          </p>
        </motion.div>
      </div>

      {/* Responsive: hide left panel on narrow viewports */}
      <style>{`
        @media (max-width: 768px) {
          .login-left-panel { display: none !important; }
          .login-mobile-logo { display: flex !important; }
        }
      `}</style>
    </div>
  )
}
