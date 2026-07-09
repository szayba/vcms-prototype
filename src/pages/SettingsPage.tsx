import { useState } from 'react'
import { Btn, Card, Alert, useToast } from '../components/ui'
import { useAuth } from '../auth/AuthContext'
import { initials } from '../lib/format'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { usePageTitle } from '../lib/hooks/usePageTitle'
import {
  User,
  Bell,
  Building2,
  Shield,
  Upload,
} from 'lucide-react'

type TabId = 'profile' | 'notifications' | 'organisation' | 'security'

const NAV_ITEMS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'profile', label: 'Profile', icon: <User size={16} /> },
  { id: 'notifications', label: 'Notifications', icon: <Bell size={16} /> },
  { id: 'organisation', label: 'Organisation', icon: <Building2 size={16} /> },
  { id: 'security', label: 'Security', icon: <Shield size={16} /> },
]

export default function SettingsPage() {
  usePageTitle('Settings')
  const { user } = useAuth()
  const { showToast } = useToast()

  const [activeTab, setActiveTab] = useState<TabId>('profile')

  // ── Profile state ──────────────────────────────────────────────────────────
  const [profileName, setProfileName] = useState(user?.name ?? '')
  const [profilePhone, setProfilePhone] = useState('')

  // ── Notification preferences ───────────────────────────────────────────────
  const [notifVisitorCheckin, setNotifVisitorCheckin] = useState(true)
  const [notifContractorApproved, setNotifContractorApproved] = useState(true)
  const [notifDocExpiring, setNotifDocExpiring] = useState(true)
  const [notifSystemAlerts, setNotifSystemAlerts] = useState(true)
  const [notifDailyDigest, setNotifDailyDigest] = useState(true)

  // ── Organisation state ─────────────────────────────────────────────────────
  const [orgName, setOrgName] = useState('Acme Corp')
  const [defaultSite, setDefaultSite] = useState('Headquarters')
  const [defaultDuration, setDefaultDuration] = useState('1 hour')

  // ── Security state ─────────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // ── Handlers ───────────────────────────────────────────────────────────────
  function handleSaveProfile() {
    showToast('Profile updated', 'success')
  }

  function handleSaveNotifications() {
    showToast('Notification preferences saved', 'success')
  }

  function handleSaveOrganisation() {
    showToast('Organisation settings saved', 'success')
  }

  function handleSavePassword() {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Please fill in all password fields', 'error')
      return
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match', 'error')
      return
    }
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    showToast('Password changed successfully', 'success')
  }

  const userInitials = initials(user?.name ?? 'U')

  return (
    <div className="page">
      <div className="page-head">
        <div className="page-head-left">
          <h1 className="page-title">Settings</h1>
          <p className="page-sub">Manage your account and preferences</p>
        </div>
      </div>

      <div
        className="page-body"
        style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}
      >
        {/* ── Left vertical nav ──────────────────────────────────────────── */}
        <nav
          style={{
            width: '200px',
            flexShrink: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  border: 'none',
                  background: isActive
                    ? 'var(--color-surface-raised, #eff6ff)'
                    : 'transparent',
                  borderLeft: isActive
                    ? '3px solid var(--color-primary, #2563eb)'
                    : '3px solid transparent',
                  color: isActive
                    ? 'var(--color-primary, #2563eb)'
                    : 'var(--color-text-secondary, #6b7280)',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: '14px',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                  width: '100%',
                }}
              >
                {item.icon}
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* ── Right content panel ────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >

            {/* ══════════ PROFILE ══════════ */}
            {activeTab === 'profile' && (
              <Card>
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    marginBottom: '24px',
                  }}
                >
                  Profile
                </h2>

                {/* Avatar */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    marginBottom: '28px',
                    gap: '8px',
                  }}
                >
                  <div
                    style={{
                      width: '80px',
                      height: '80px',
                      borderRadius: '50%',
                      background: '#1e293b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontSize: '28px',
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      userSelect: 'none',
                    }}
                  >
                    {userInitials}
                  </div>
                  <button
                    onClick={() =>
                      showToast('Avatar upload coming soon', 'info')
                    }
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--color-primary, #2563eb)',
                      cursor: 'pointer',
                      fontSize: '13px',
                      textDecoration: 'underline',
                    }}
                  >
                    Change
                  </button>
                </div>

                {/* Form fields */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    maxWidth: '480px',
                  }}
                >
                  <div className="field">
                    <label className="field-label">Name</label>
                    <input
                      className="field-input"
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>

                  <div className="field">
                    <label className="field-label">Email</label>
                    <input
                      className="field-input"
                      type="email"
                      value={user?.email ?? ''}
                      readOnly
                      style={{
                        opacity: 0.55,
                        cursor: 'not-allowed',
                        background: 'var(--color-surface-raised, #f9fafb)',
                      }}
                    />
                  </div>

                  <div className="field">
                    <label className="field-label">Phone</label>
                    <input
                      className="field-input"
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="+61 400 000 000"
                    />
                  </div>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <Btn variant="primary" onClick={handleSaveProfile}>
                    Save Changes
                  </Btn>
                </div>
              </Card>
            )}

            {/* ══════════ NOTIFICATIONS ══════════ */}
            {activeTab === 'notifications' && (
              <Card>
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    marginBottom: '6px',
                  }}
                >
                  Email Notifications
                </h2>
                <p
                  style={{
                    color: 'var(--color-text-secondary, #6b7280)',
                    fontSize: '14px',
                    marginBottom: '24px',
                  }}
                >
                  Choose which events trigger an email notification.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {[
                    {
                      key: 'visitorCheckin',
                      label: 'Visitor Check-in',
                      desc: 'Get notified when a visitor checks in',
                      value: notifVisitorCheckin,
                      setter: setNotifVisitorCheckin,
                    },
                    {
                      key: 'contractorApproved',
                      label: 'Contractor Approved',
                      desc: 'When a contractor is approved and activated',
                      value: notifContractorApproved,
                      setter: setNotifContractorApproved,
                    },
                    {
                      key: 'docExpiring',
                      label: 'Document Expiring',
                      desc: '7-day warning before documents expire',
                      value: notifDocExpiring,
                      setter: setNotifDocExpiring,
                    },
                    {
                      key: 'systemAlerts',
                      label: 'System Alerts',
                      desc: 'Critical system notifications',
                      value: notifSystemAlerts,
                      setter: setNotifSystemAlerts,
                    },
                    {
                      key: 'dailyDigest',
                      label: 'Daily Digest',
                      desc: 'Daily summary email at 8:00 AM',
                      value: notifDailyDigest,
                      setter: setNotifDailyDigest,
                    },
                  ].map((item) => (
                    <label
                      key={item.key}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '14px',
                        padding: '14px 0',
                        borderBottom: '1px solid var(--color-border, #e5e7eb)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.value}
                        onChange={(e) => item.setter(e.target.checked)}
                        style={{
                          marginTop: '2px',
                          width: '16px',
                          height: '16px',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 500, fontSize: '14px' }}>
                          {item.label}
                        </div>
                        <div
                          style={{
                            color: 'var(--color-text-secondary, #6b7280)',
                            fontSize: '13px',
                            marginTop: '2px',
                          }}
                        >
                          {item.desc}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>

                <div style={{ marginTop: '24px' }}>
                  <Btn variant="primary" onClick={handleSaveNotifications}>
                    Save Preferences
                  </Btn>
                </div>
              </Card>
            )}

            {/* ══════════ ORGANISATION ══════════ */}
            {activeTab === 'organisation' && (
              <Card>
                <h2
                  style={{
                    fontSize: '18px',
                    fontWeight: 600,
                    marginBottom: '16px',
                  }}
                >
                  Organisation
                </h2>

                <Alert variant="info">
                  Organisation settings can only be changed by admins.
                </Alert>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    maxWidth: '480px',
                  }}
                >
                  <div className="field">
                    <label className="field-label">Organisation Name</label>
                    <input
                      className="field-input"
                      type="text"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="Organisation name"
                    />
                  </div>

                  <div className="form-row">
                    <div className="field">
                      <label className="field-label">Default Site</label>
                      <select
                        className="field-select"
                        value={defaultSite}
                        onChange={(e) => setDefaultSite(e.target.value)}
                      >
                        <option>Headquarters</option>
                        <option>CBD Office</option>
                        <option>Parramatta Hub</option>
                        <option>Chatswood Office</option>
                      </select>
                    </div>

                    <div className="field">
                      <label className="field-label">Default Visit Duration</label>
                      <select
                        className="field-select"
                        value={defaultDuration}
                        onChange={(e) => setDefaultDuration(e.target.value)}
                      >
                        <option>30 min</option>
                        <option>1 hour</option>
                        <option>2 hours</option>
                        <option>4 hours</option>
                        <option>8 hours</option>
                      </select>
                    </div>
                  </div>

                  <div className="field">
                    <label className="field-label">Organisation Logo</label>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() =>
                        showToast('Logo upload coming soon', 'info')
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ')
                          showToast('Logo upload coming soon', 'info')
                      }}
                      style={{
                        width: '120px',
                        height: '80px',
                        border: '2px dashed var(--color-border, #d1d5db)',
                        borderRadius: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        cursor: 'pointer',
                        color: 'var(--color-text-secondary, #9ca3af)',
                        fontSize: '12px',
                        transition: 'border-color 0.15s, color 0.15s',
                        outline: 'none',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor =
                          'var(--color-primary, #2563eb)'
                        e.currentTarget.style.color = 'var(--color-primary, #2563eb)'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor =
                          'var(--color-border, #d1d5db)'
                        e.currentTarget.style.color =
                          'var(--color-text-secondary, #9ca3af)'
                      }}
                    >
                      <Upload size={18} />
                      <span>Upload Logo</span>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '24px' }}>
                  <Btn variant="primary" onClick={handleSaveOrganisation}>
                    Save Organisation
                  </Btn>
                </div>
              </Card>
            )}

            {/* ══════════ SECURITY ══════════ */}
            {activeTab === 'security' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                {/* Change Password */}
                <Card>
                  <h2
                    style={{
                      fontSize: '17px',
                      fontWeight: 600,
                      marginBottom: '20px',
                    }}
                  >
                    Change Password
                  </h2>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      maxWidth: '400px',
                    }}
                  >
                    <div className="field">
                      <label className="field-label">Current Password</label>
                      <input
                        className="field-input"
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                    </div>

                    <div className="field">
                      <label className="field-label">New Password</label>
                      <input
                        className="field-input"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>

                    <div className="field">
                      <label className="field-label">Confirm New Password</label>
                      <input
                        className="field-input"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '20px' }}>
                    <Btn variant="primary" onClick={handleSavePassword}>
                      Save Password
                    </Btn>
                  </div>
                </Card>

                {/* Multi-Factor Authentication */}
                <Card>
                  <h2
                    style={{
                      fontSize: '17px',
                      fontWeight: 600,
                      marginBottom: '10px',
                    }}
                  >
                    Multi-Factor Authentication
                  </h2>
                  <p
                    style={{
                      color: 'var(--color-text-secondary, #6b7280)',
                      fontSize: '14px',
                      marginBottom: '16px',
                    }}
                  >
                    MFA adds an extra layer of security to your account.
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <Btn
                      variant="ghost"
                      disabled
                      style={{ opacity: 0.5, cursor: 'not-allowed' }}
                    >
                      Enable MFA
                    </Btn>
                    <span
                      style={{
                        fontSize: '13px',
                        color: 'var(--color-text-secondary, #9ca3af)',
                      }}
                    >
                      (Coming soon)
                    </span>
                  </div>
                </Card>

                {/* Active Sessions */}
                <Card>
                  <h2
                    style={{
                      fontSize: '17px',
                      fontWeight: 600,
                      marginBottom: '10px',
                    }}
                  >
                    Active Sessions
                  </h2>
                  <p
                    style={{
                      color: 'var(--color-text-secondary, #6b7280)',
                      fontSize: '14px',
                    }}
                  >
                    You are currently signed in on 1 device.
                  </p>
                </Card>

              </div>
            )}

          </motion.div>
        </div>
      </div>

    </div>
  )
}
