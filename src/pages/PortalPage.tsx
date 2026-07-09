import React, { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle, Calendar, Download, Shield, User, Building2, Mail, Phone } from 'lucide-react'
import { Badge, Btn, Card, useToast, ToastContainer } from '../components/ui'
import { formatDate } from '../lib/format'
import { motion, AnimatePresence } from 'framer-motion'

type Step = 1 | 2 | 3 | 4

interface FormData {
  name: string
  email: string
  phone: string
  company: string
}

interface Declarations {
  health: boolean
  siteRules: boolean
  privacy: boolean
}

const STEP_LABELS = ['Verify', 'Details', 'Declarations', 'Complete']

function generateQRPattern(seed: string): boolean[][] {
  const grid: boolean[][] = []
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }

  // Corner finder patterns (top-left, top-right, bottom-left)
  const corners: [number, number][] = []
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) corners.push([r, c])
  for (let r = 0; r < 3; r++) for (let c = 4; c < 7; c++) corners.push([r, c])
  for (let r = 4; r < 7; r++) for (let c = 0; c < 3; c++) corners.push([r, c])
  const cornerSet = new Set(corners.map(([r, c]) => `${r},${c}`))

  for (let r = 0; r < 7; r++) {
    grid[r] = []
    for (let c = 0; c < 7; c++) {
      if (cornerSet.has(`${r},${c}`)) {
        const inCorner = (row: number, col: number, baseR: number, baseC: number) => {
          const dr = row - baseR
          const dc = col - baseC
          if (dr === 1 && dc === 1) return true // centre dot
          if (dr === 0 || dr === 2 || dc === 0 || dc === 2) return true // outer ring
          return false
        }
        if (r < 3 && c < 3) grid[r][c] = inCorner(r, c, 0, 0)
        else if (r < 3 && c >= 4) grid[r][c] = inCorner(r, c, 0, 4)
        else grid[r][c] = inCorner(r, c, 4, 0)
      } else {
        const val = (hash ^ (r * 13 + c * 7 + r * c * 3)) & 1
        grid[r][c] = val === 1
      }
    }
  }
  return grid
}

export default function PortalPage() {
  const [searchParams] = useSearchParams()
  const { toast } = useToast()

  const tokenName = searchParams.get('name') ?? 'Alex Johnson'
  const tokenCompany = searchParams.get('company') ?? 'TechCorp Ltd'

  const [step, setStep] = useState<Step>(1)
  const [formData, setFormData] = useState<FormData>({
    name: tokenName,
    email: '',
    phone: '',
    company: tokenCompany,
  })
  const [declarations, setDeclarations] = useState<Declarations>({
    health: false,
    siteRules: false,
    privacy: false,
  })
  const [declarationError, setDeclarationError] = useState<string>('')

  const qrPattern = useMemo(() => generateQRPattern(formData.name), [formData.name])

  const handleFieldChange =
    (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData(prev => ({ ...prev, [field]: e.target.value }))
    }

  const handleStep2Continue = () => {
    const { name, email, phone, company } = formData
    if (!name.trim() || !email.trim() || !phone.trim() || !company.trim()) {
      toast({ title: 'Please fill in all fields before continuing.', variant: 'error' })
      return
    }
    setStep(3)
  }

  const handleCompleteRegistration = () => {
    if (!declarations.health || !declarations.siteRules || !declarations.privacy) {
      setDeclarationError('Please accept all declarations to proceed.')
      return
    }
    setDeclarationError('')
    setStep(4)
  }

  const handleDeclarationChange =
    (key: keyof Declarations) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setDeclarations(prev => ({ ...prev, [key]: e.target.checked }))
      if (declarationError) setDeclarationError('')
    }

  const formattedDate = formatDate(new Date().toISOString())

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f1f5f9',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <ToastContainer />

      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          background: '#ffffff',
          borderRadius: '12px',
          padding: '32px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.10)',
        }}
      >
        {/* ── Header ── */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div
            style={{
              fontSize: '26px',
              fontWeight: '800',
              color: '#1e3a5f',
              letterSpacing: '-0.5px',
              marginBottom: '4px',
            }}
          >
            VCMS
          </div>
          <div style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>
            Visitor Registration
          </div>
        </div>

        {/* ── Stepper ── */}
        <div
          className="steps"
          style={{
            marginBottom: '32px',
            display: 'flex',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          {/* connector line */}
          <div
            style={{
              position: 'absolute',
              top: '14px',
              left: '14px',
              right: '14px',
              height: '2px',
              background: '#e2e8f0',
              zIndex: 0,
            }}
          />
          {STEP_LABELS.map((label, idx) => {
            const stepNum = (idx + 1) as Step
            const isDone = step > stepNum
            const isActive = step === stepNum
            return (
              <div
                key={label}
                className={`step${isActive ? ' active' : ''}${isDone ? ' done' : ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  zIndex: 1,
                  flex: 1,
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: isDone ? '#22c55e' : isActive ? '#1e3a5f' : '#e2e8f0',
                    color: isDone || isActive ? '#fff' : '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: '700',
                    transition: 'all 0.3s ease',
                    border: isActive ? '2px solid #1e3a5f' : '2px solid transparent',
                  }}
                >
                  {isDone ? '✓' : stepNum}
                </div>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: isActive ? '600' : '400',
                    color: isDone ? '#22c55e' : isActive ? '#1e3a5f' : '#94a3b8',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {label}
                </span>
              </div>
            )
          })}
        </div>

        {/* ── Step Content ── */}
        <AnimatePresence mode="wait">

          {/* STEP 1 — Verify Identity */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#1e293b',
                  marginBottom: '8px',
                }}
              >
                You've been invited to visit
              </h2>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
                Please confirm your identity to continue with registration.
              </p>

              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '20px',
                  marginBottom: '24px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <User size={18} color="#3b82f6" />
                  <div>
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#6b7280',
                        fontWeight: '500',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Full Name
                    </div>
                    <div
                      style={{ fontSize: '16px', fontWeight: '600', color: '#1e293b' }}
                    >
                      {tokenName}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Building2 size={18} color="#3b82f6" />
                  <div>
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#6b7280',
                        fontWeight: '500',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                      }}
                    >
                      Company
                    </div>
                    <div
                      style={{ fontSize: '16px', fontWeight: '600', color: '#1e293b' }}
                    >
                      {tokenCompany}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Btn
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    padding: '12px',
                    fontSize: '15px',
                    fontWeight: '600',
                  }}
                  onClick={() => setStep(2)}
                >
                  This is me — Continue
                </Btn>
                <Btn
                  className="btn btn-ghost"
                  style={{ width: '100%', padding: '12px', fontSize: '14px' }}
                  onClick={() =>
                    toast({
                      title: 'Please contact your host to resend the invitation',
                      variant: 'info',
                    })
                  }
                >
                  Not me? Contact the host
                </Btn>
              </div>
            </motion.div>
          )}

          {/* STEP 2 — Your Details */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#1e293b',
                  marginBottom: '6px',
                }}
              >
                Your Details
              </h2>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
                Review and update your information below.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  marginBottom: '24px',
                }}
              >
                {(
                  [
                    {
                      field: 'name' as keyof FormData,
                      label: 'Full Name',
                      icon: <User size={16} color="#64748b" />,
                      type: 'text',
                      placeholder: 'Enter your full name',
                    },
                    {
                      field: 'email' as keyof FormData,
                      label: 'Email Address',
                      icon: <Mail size={16} color="#64748b" />,
                      type: 'email',
                      placeholder: 'Enter your email',
                    },
                    {
                      field: 'phone' as keyof FormData,
                      label: 'Phone Number',
                      icon: <Phone size={16} color="#64748b" />,
                      type: 'tel',
                      placeholder: 'Enter your phone number',
                    },
                    {
                      field: 'company' as keyof FormData,
                      label: 'Company',
                      icon: <Building2 size={16} color="#64748b" />,
                      type: 'text',
                      placeholder: 'Enter your company name',
                    },
                  ] as const
                ).map(({ field, label, icon, type, placeholder }) => (
                  <div key={field} className="field">
                    <label
                      className="field-label"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        color: '#374151',
                        marginBottom: '6px',
                      }}
                    >
                      {icon}
                      {label}
                    </label>
                    <input
                      className="field-input"
                      type={type}
                      value={formData[field]}
                      onChange={handleFieldChange(field)}
                      placeholder={placeholder}
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #d1d5db',
                        fontSize: '14px',
                        color: '#1e293b',
                        background: '#fff',
                        outline: 'none',
                        transition: 'border-color 0.2s',
                        boxSizing: 'border-box',
                      }}
                      onFocus={e => (e.target.style.borderColor = '#1e3a5f')}
                      onBlur={e => (e.target.style.borderColor = '#d1d5db')}
                    />
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <Btn
                  className="btn btn-ghost"
                  style={{ flex: 1, padding: '11px', fontSize: '14px' }}
                  onClick={() => setStep(1)}
                >
                  Back
                </Btn>
                <Btn
                  className="btn btn-primary"
                  style={{ flex: 2, padding: '11px', fontSize: '14px', fontWeight: '600' }}
                  onClick={handleStep2Continue}
                >
                  Continue
                </Btn>
              </div>
            </motion.div>
          )}

          {/* STEP 3 — Declarations */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              <h2
                style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#1e293b',
                  marginBottom: '6px',
                }}
              >
                Declarations
              </h2>
              <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '20px' }}>
                Please read and accept the following declarations to complete your
                registration.
              </p>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  marginBottom: '20px',
                }}
              >
                {(
                  [
                    {
                      key: 'health' as keyof Declarations,
                      iconColor: '#f59e0b',
                      text: 'I acknowledge the Health & Safety rules and understand my obligations while on site',
                    },
                    {
                      key: 'siteRules' as keyof Declarations,
                      iconColor: '#3b82f6',
                      text: 'I agree to comply with all Site Rules including access restrictions and PPE requirements where applicable',
                    },
                    {
                      key: 'privacy' as keyof Declarations,
                      iconColor: '#8b5cf6',
                      text: 'I consent to the collection and use of my personal data for this visit as described in the Privacy Policy',
                    },
                  ] as const
                ).map(({ key, iconColor, text }) => (
                  <label
                    key={key}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px',
                      borderRadius: '8px',
                      border: `1px solid ${declarations[key] ? '#86efac' : '#e5e7eb'}`,
                      background: declarations[key] ? '#f0fdf4' : '#f9fafb',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={declarations[key]}
                      onChange={handleDeclarationChange(key)}
                      style={{
                        width: '18px',
                        height: '18px',
                        flexShrink: 0,
                        marginTop: '1px',
                        accentColor: '#1e3a5f',
                        cursor: 'pointer',
                      }}
                    />
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                      <Shield
                        size={16}
                        color={iconColor}
                        style={{ flexShrink: 0, marginTop: '2px' }}
                      />
                      <span
                        style={{
                          fontSize: '13px',
                          color: '#374151',
                          lineHeight: '1.5',
                        }}
                      >
                        {text}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              {declarationError && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    fontSize: '13px',
                    color: '#dc2626',
                    marginBottom: '16px',
                  }}
                >
                  {declarationError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px' }}>
                <Btn
                  className="btn btn-ghost"
                  style={{ flex: 1, padding: '11px', fontSize: '14px' }}
                  onClick={() => setStep(2)}
                >
                  Back
                </Btn>
                <Btn
                  className="btn btn-primary"
                  style={{ flex: 2, padding: '11px', fontSize: '14px', fontWeight: '600' }}
                  onClick={handleCompleteRegistration}
                >
                  Complete Registration
                </Btn>
              </div>
            </motion.div>
          )}

          {/* STEP 4 — All Done */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
            >
              {/* Success header */}
              <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 200,
                    damping: 15,
                    delay: 0.1,
                  }}
                  style={{ display: 'inline-flex', marginBottom: '16px' }}
                >
                  <CheckCircle size={64} color="#22c55e" strokeWidth={1.5} />
                </motion.div>
                <h2
                  style={{
                    fontSize: '24px',
                    fontWeight: '800',
                    color: '#1e293b',
                    marginBottom: '8px',
                  }}
                >
                  You're all set!
                </h2>
                <p style={{ fontSize: '14px', color: '#64748b', lineHeight: '1.6' }}>
                  Your registration is complete. Please proceed to reception upon arrival.
                </p>
              </div>

              {/* Meeting details card */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '18px',
                  marginBottom: '20px',
                }}
              >
                <div
                  style={{
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: '12px',
                  }}
                >
                  Visit Details
                </div>
                {[
                  {
                    icon: <User size={15} color="#1e3a5f" />,
                    label: 'Name',
                    value: formData.name,
                  },
                  {
                    icon: <Building2 size={15} color="#1e3a5f" />,
                    label: 'Company',
                    value: formData.company,
                  },
                  {
                    icon: <Calendar size={15} color="#1e3a5f" />,
                    label: 'Date',
                    value: formattedDate,
                  },
                ].map(({ icon, label, value }) => (
                  <div
                    key={label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 0',
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    {icon}
                    <span
                      style={{
                        fontSize: '12px',
                        color: '#94a3b8',
                        width: '60px',
                        flexShrink: 0,
                      }}
                    >
                      {label}
                    </span>
                    <span
                      style={{ fontSize: '14px', fontWeight: '600', color: '#1e293b' }}
                    >
                      {value}
                    </span>
                  </div>
                ))}
              </div>

              {/* QR code placeholder */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  marginBottom: '20px',
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    border: '2px solid #1e3a5f',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'inline-block',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(7, 12px)',
                      gridTemplateRows: 'repeat(7, 12px)',
                      gap: '2px',
                    }}
                  >
                    {qrPattern.flatMap((row, r) =>
                      row.map((dark, c) => (
                        <div
                          key={`${r}-${c}`}
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '2px',
                            background: dark ? '#1e3a5f' : '#ffffff',
                            border: dark ? 'none' : '1px solid #e2e8f0',
                          }}
                        />
                      ))
                    )}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: '#94a3b8',
                    marginTop: '8px',
                    textAlign: 'center',
                  }}
                >
                  Show this QR code at reception
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Btn
                  className="btn btn-ghost"
                  style={{
                    width: '100%',
                    padding: '11px',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                  onClick={() =>
                    toast({ title: 'QR code saved to your device', variant: 'success' })
                  }
                >
                  <Download size={16} />
                  Download QR Code
                </Btn>
                <Btn
                  className="btn btn-ghost"
                  style={{
                    width: '100%',
                    padding: '11px',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                  onClick={() =>
                    toast({ title: 'Opening calendar...', variant: 'info' })
                  }
                >
                  <Calendar size={16} />
                  Add to Calendar
                </Btn>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {/* ── Footer ── */}
        <div
          style={{
            textAlign: 'center',
            marginTop: '28px',
            paddingTop: '20px',
            borderTop: '1px solid #f1f5f9',
          }}
        >
          <span style={{ fontSize: '12px', color: '#cbd5e1' }}>
            Powered by{' '}
            <strong style={{ color: '#1e3a5f' }}>VCMS</strong> · Visitor &amp; Compliance
            Management
          </span>
        </div>
      </div>
    </div>
  )
}
