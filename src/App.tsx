/**
 * App.tsx — Root router and shell
 *
 * Routes are lazy-loaded (except LoginPage and LandingPage).
 * Authenticated pages are wrapped in AppShell with PrivateRoute guard.
 * Role-restricted pages additionally use RoleRoute guard.
 * Kiosk and Portal render without AppShell (standalone full-screen).
 */
import { lazy, Suspense, ReactNode } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { AppShell } from './components/AppShell'

// ─── Non-lazy pages (small, needed immediately) ───────────────────────────────
import LoginPage from './pages/LoginPage'
import LandingPage from './pages/LandingPage'

// ─── Lazy-loaded pages ────────────────────────────────────────────────────────
const DashboardPage       = lazy(() => import('./pages/DashboardPage'))
const VisitorsPage        = lazy(() => import('./pages/VisitorsPage'))
const ContractorsPage     = lazy(() => import('./pages/ContractorsPage'))
const ContractorProfilePage = lazy(() => import('./pages/ContractorProfilePage'))
const ContractorPortalPage  = lazy(() => import('./pages/ContractorPortalPage'))
const DocumentsPage       = lazy(() => import('./pages/DocumentsPage'))
const OcrReviewPage       = lazy(() => import('./pages/OcrReviewPage'))
const InductionsPage      = lazy(() => import('./pages/InductionsPage'))
const ReportsPage         = lazy(() => import('./pages/ReportsPage'))
const GovernancePage      = lazy(() => import('./pages/GovernancePage'))
const WatchlistPage       = lazy(() => import('./pages/WatchlistPage'))
const NotificationsPage   = lazy(() => import('./pages/NotificationsPage'))
const InvitationsPage     = lazy(() => import('./pages/InvitationsPage'))
const SitesPage           = lazy(() => import('./pages/SitesPage'))
const UsersPage           = lazy(() => import('./pages/UsersPage'))
const SettingsPage        = lazy(() => import('./pages/SettingsPage'))
const DataLifecyclePage   = lazy(() => import('./pages/DataLifecyclePage'))
const EmergencyPage       = lazy(() => import('./pages/EmergencyPage'))
const KioskPage           = lazy(() => import('./pages/KioskPage'))
const PortalPage          = lazy(() => import('./pages/PortalPage'))
const InviteVisitorPage      = lazy(() => import('./pages/InviteVisitorPage'))
const OnboardContractorPage  = lazy(() => import('./pages/OnboardContractorPage'))
const NotFoundPage           = lazy(() => import('./pages/NotFoundPage'))

// ─── Loading fallback ─────────────────────────────────────────────────────────

function PageLoader() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 'calc(100vh - 56px)',
      }}
      aria-label="Loading page…"
      aria-busy="true"
    >
      <div className="spinner spinner-lg" />
    </div>
  )
}

// ─── Auth guard: redirect to /login if no token ───────────────────────────────

interface PrivateRouteProps {
  children: ReactNode
}

function PrivateRoute({ children }: PrivateRouteProps) {
  const { token, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
        }}
      >
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}

// ─── Role guard: redirect to /dashboard if role not allowed ──────────────────

type UserRole = 'admin' | 'manager' | 'security' | 'host' | 'viewer'

interface RoleRouteProps {
  children: ReactNode
  roles: UserRole[]
}

function RoleRoute({ children, roles }: RoleRouteProps) {
  const { user } = useAuth()

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

// ─── Full loading screen (initial auth check) ─────────────────────────────────

function FullPageLoader() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'var(--bg)',
      }}
    >
      <div className="spinner spinner-lg" />
    </div>
  )
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const { isLoading } = useAuth()

  if (isLoading) return <FullPageLoader />

  return (
    <Routes>
      {/* ── Public routes ─────────────────────────────────────────────────── */}
      <Route path="/login" element={<LoginPage />} />

      {/* ── Public portal (minimal layout, no AppShell) ──────────────────── */}
      <Route
        path="/portal"
        element={
          <Suspense fallback={<PageLoader />}>
            <PortalPage />
          </Suspense>
        }
      />

      {/* ── Kiosk (full-screen, no AppShell) ─────────────────────────────── */}
      <Route
        path="/kiosk"
        element={
          <Suspense fallback={<FullPageLoader />}>
            <KioskPage />
          </Suspense>
        }
      />

      {/* ── Authenticated routes (wrapped in AppShell) ───────────────────── */}
      <Route
        element={
          <PrivateRoute>
            <AppShell />
          </PrivateRoute>
        }
      >
        {/* Index → LandingPage (redirects to /dashboard) */}
        <Route index element={<LandingPage />} />

        <Route
          path="/dashboard"
          element={
            <Suspense fallback={<PageLoader />}>
              <DashboardPage />
            </Suspense>
          }
        />

        {/* Operations */}
        <Route
          path="/visitors/invite"
          element={
            <Suspense fallback={<PageLoader />}>
              <InviteVisitorPage />
            </Suspense>
          }
        />
        <Route
          path="/visitors"
          element={
            <Suspense fallback={<PageLoader />}>
              <VisitorsPage />
            </Suspense>
          }
        />
        <Route
          path="/contractors/onboard"
          element={
            <Suspense fallback={<PageLoader />}>
              <OnboardContractorPage />
            </Suspense>
          }
        />
        <Route
          path="/contractors"
          element={
            <Suspense fallback={<PageLoader />}>
              <ContractorsPage />
            </Suspense>
          }
        />
        <Route
          path="/contractors/:contractorId/portal"
          element={
            <Suspense fallback={<PageLoader />}>
              <ContractorPortalPage />
            </Suspense>
          }
        />
        <Route
          path="/contractors/:contractorId"
          element={
            <Suspense fallback={<PageLoader />}>
              <ContractorProfilePage />
            </Suspense>
          }
        />

        {/* Compliance */}
        <Route
          path="/documents"
          element={
            <Suspense fallback={<PageLoader />}>
              <DocumentsPage />
            </Suspense>
          }
        />
        <Route
          path="/documents/:jobId"
          element={
            <Suspense fallback={<PageLoader />}>
              <OcrReviewPage />
            </Suspense>
          }
        />
        <Route
          path="/inductions"
          element={
            <Suspense fallback={<PageLoader />}>
              <InductionsPage />
            </Suspense>
          }
        />
        <Route
          path="/reports"
          element={
            <Suspense fallback={<PageLoader />}>
              <ReportsPage />
            </Suspense>
          }
        />
        <Route
          path="/governance"
          element={
            <Suspense fallback={<PageLoader />}>
              <GovernancePage />
            </Suspense>
          }
        />
        <Route
          path="/watchlist"
          element={
            <Suspense fallback={<PageLoader />}>
              <WatchlistPage />
            </Suspense>
          }
        />

        {/* Admin */}
        <Route
          path="/notifications"
          element={
            <Suspense fallback={<PageLoader />}>
              <NotificationsPage />
            </Suspense>
          }
        />
        <Route
          path="/invitations"
          element={
            <Suspense fallback={<PageLoader />}>
              <InvitationsPage />
            </Suspense>
          }
        />
        <Route
          path="/sites"
          element={
            <Suspense fallback={<PageLoader />}>
              <SitesPage />
            </Suspense>
          }
        />
        <Route
          path="/users"
          element={
            <Suspense fallback={<PageLoader />}>
              <UsersPage />
            </Suspense>
          }
        />
        <Route
          path="/settings"
          element={
            <Suspense fallback={<PageLoader />}>
              <SettingsPage />
            </Suspense>
          }
        />

        {/* Admin-only: Data Lifecycle */}
        <Route
          path="/data-lifecycle"
          element={
            <Suspense fallback={<PageLoader />}>
              <RoleRoute roles={['admin']}>
                <DataLifecyclePage />
              </RoleRoute>
            </Suspense>
          }
        />

        {/* Security/Admin/Manager: Emergency */}
        <Route
          path="/emergency"
          element={
            <Suspense fallback={<PageLoader />}>
              <RoleRoute roles={['admin', 'manager', 'security']}>
                <EmergencyPage />
              </RoleRoute>
            </Suspense>
          }
        />

        {/* 404 inside shell */}
        <Route
          path="*"
          element={
            <Suspense fallback={<PageLoader />}>
              <NotFoundPage />
            </Suspense>
          }
        />
      </Route>

      {/* Catch-all redirect to login (handles /login directly if needed) */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
