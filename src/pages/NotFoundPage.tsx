import { Home, ArrowLeft } from 'lucide-react'
import { useNavigate, Link } from 'react-router-dom'
import { Btn } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'

export default function NotFoundPage() {
  usePageTitle('404 — Page Not Found')
  const navigate = useNavigate()

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: '#f8fafc',
      }}
    >
      {/* Watermark */}
      <span
        style={{
          position: 'absolute',
          fontSize: '200px',
          fontWeight: 900,
          color: '#1e3a5f',
          opacity: 0.04,
          userSelect: 'none',
          pointerEvents: 'none',
          letterSpacing: '-4px',
        }}
        aria-hidden="true"
      >
        VCMS
      </span>

      {/* Content */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '16px',
          textAlign: 'center',
          padding: '32px 24px',
        }}
      >
        <p
          style={{
            fontSize: '9rem',
            fontWeight: 900,
            color: 'var(--navy, #1e3a5f)',
            lineHeight: 1,
            margin: 0,
          }}
        >
          404
        </p>

        <h1
          style={{
            fontSize: '2rem',
            fontWeight: 700,
            color: '#111827',
            margin: 0,
          }}
        >
          Page not found
        </h1>

        <p
          style={{
            fontSize: '1rem',
            color: '#6b7280',
            margin: 0,
            maxWidth: '360px',
          }}
        >
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>

        <div style={{ display: 'flex', gap: '12px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <Link to="/dashboard" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Home size={16} />Back to Dashboard</Link>
          <Btn variant="ghost" onClick={() => navigate(-1)} icon={<ArrowLeft size={16} />}>
            Go Back
          </Btn>
        </div>
      </div>
    </div>
  )
}
