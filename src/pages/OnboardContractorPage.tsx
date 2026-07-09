import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  Plus,
  Trash2,
  FileText,
  HardHat,
  Info,
  Search,
  MapPin,
} from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui'
import { usePageTitle } from '../lib/hooks/usePageTitle'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ContactDetails {
  firstName: string
  lastName: string
  email: string
  mobile: string
  company: string
  abn: string
  address: string
}

interface RequiredDoc {
  id: string
  name: string
  description: string
  optional: boolean
  included: boolean
}

type TradeKey = 'plumbing' | 'hvac' | 'electrical' | 'civil' | 'fire' | 'scaffolding' | string

// ─── Trade config ─────────────────────────────────────────────────────────────

interface TradeOption {
  key: TradeKey
  label: string
  subtitle: string
  custom?: boolean
}

const DEFAULT_TRADES: TradeOption[] = [
  { key: 'fire',        label: 'Fire Services',  subtitle: 'Fire protection, sprinklers, detection' },
  { key: 'plumbing',    label: 'Plumbing',       subtitle: 'Plumbing, draining, gasfitting, roofing' },
  { key: 'hvac',        label: 'HVAC',           subtitle: 'Heating, ventilation & air conditioning' },
  { key: 'electrical',  label: 'Electrical',     subtitle: 'Electrical works, solar, high voltage' },
  { key: 'civil',       label: 'Civil Works',    subtitle: 'Civil construction, roads, demolition' },
  { key: 'scaffolding', label: 'Scaffolding',    subtitle: 'Basic, intermediate & advanced scaffolding' },
]

const UNIVERSAL_DOCS: Omit<RequiredDoc, 'included'>[] = [
  { id: 'white-card',   name: 'White Card (CPCCOHS1001A)',    description: 'Construction Induction Training certificate — proof of completed WHS induction.', optional: false },
  { id: 'photo-id',     name: 'Photo ID',                    description: 'Passport or driver\'s licence — government-issued identity document.', optional: false },
  { id: 'abn',          name: 'ABN Registration',            description: 'Confirms the contractor is a registered business entity. Verified against ABN Lookup.', optional: false },
  { id: 'pub-liability',name: 'Public Liability Insurance',  description: 'Minimum $20 million cover. Certificate of Currency showing insurer, policy number, expiry and covered entity.', optional: false },
  { id: 'workers-comp', name: 'Workers\' Compensation',      description: 'Required if the contractor employs workers — covers injuries to their staff. Certificate of Currency.', optional: false },
]

const TRADE_DOCS: Record<TradeKey, Omit<RequiredDoc, 'included'>[]> = {
  plumbing: [
    { id: 'plumb-licence',    name: 'NSW Plumbing Contractor Licence',     description: 'Valid NSW Fair Trading Plumbing Contractor Licence. Classes: Plumbing, Draining, Gasfitting, Roofing (stormwater).', optional: false },
    { id: 'backflow',         name: 'Backflow Prevention Accreditation',   description: 'Required when working on drinking-water systems.', optional: true },
    { id: 'gas-fitting',      name: 'Gas Fitting Licence',                 description: 'Additional licence required for any gas work on site.', optional: true },
  ],
  hvac: [
    { id: 'arc-licence',      name: 'ARC Refrigerant Handling Licence',    description: 'Mandatory under the Australian Refrigeration Council for anyone handling refrigerants. Must be current — verify at arc.gov.au.', optional: false },
    { id: 'elec-hvac',        name: 'Electrical Licence (HVAC)',           description: 'Required if the HVAC work involves electrical components.', optional: true },
    { id: 'compliance-cert',  name: 'Certificate of Compliance',           description: 'Compliance certificate to be issued to TfNSW after HVAC work is completed.', optional: false },
  ],
  electrical: [
    { id: 'elec-contractor',  name: 'Electrical Contractor Licence',       description: 'NSW Fair Trading Contractor Licence. Workers under them must hold an Electrical Worker Licence.', optional: false },
    { id: 'ccew',             name: 'Certificate of Compliance (CCEW)',    description: 'Required after each job — lodged with Ausgrid / Endeavour Energy or the relevant network.', optional: false },
    { id: 'hv-auth',          name: 'High Voltage Authorisation',          description: 'SafeWork NSW authorisation required for work on high-voltage infrastructure.', optional: true },
    { id: 'solar-cec',        name: 'Solar Accreditation (CEC)',           description: 'Clean Energy Council accreditation required to install solar systems.', optional: true },
  ],
  civil: [
    { id: 'builder-licence',  name: 'Builder\'s / Contractor Licence',     description: 'NSW Fair Trading licence required for civil construction work above threshold values.', optional: false },
    { id: 'tma',              name: 'Traffic Management Accreditation',    description: 'Current TMA certificate required for any road or traffic work.', optional: false },
    { id: 'plant-reg',        name: 'Plant & Equipment Registrations',     description: 'Heavy plant (excavators, cranes) must have current registration and inspection certificates.', optional: true },
    { id: 'hrwl',             name: 'High Risk Work Licence (SafeWork)',   description: 'Required for operating cranes, elevated work platforms or explosive-power tools.', optional: true },
    { id: 'demo-licence',     name: 'Demolition Licence',                  description: 'Required if the work involves demolition on site.', optional: true },
  ],
  fire: [
    { id: 'fpil',             name: 'Fire Protection Industry Licence',    description: 'FPA Australia licence required to inspect, test or maintain fire-protection systems in NSW.', optional: false },
    { id: 'fpas',             name: 'FPAS Registration',                   description: 'Required under NSW legislation. Scope: sprinklers, hydrants, detection, suppression. Verify via fpa.com.au/FPAS.', optional: false },
    { id: 'plumb-fire',       name: 'Plumbing Licence (Fire)',             description: 'Required for installation of sprinkler / hydrant pipework.', optional: false },
    { id: 'elec-fire',        name: 'Electrical Licence (Fire)',           description: 'Required for fire-alarm panel wiring.', optional: true },
    { id: 'afss',             name: 'Annual Fire Safety Statement',        description: 'Contractor may be required to provide maintenance records and AFSS documentation.', optional: true },
  ],
  scaffolding: [
    { id: 'hrwl-scaffold',    name: 'High Risk Work Licence — Scaffolding', description: 'SafeWork NSW. Three classes: Basic (SB), Intermediate (SI), Advanced (SA). Class must match the job scope.', optional: false },
    { id: 'dogman',           name: 'Dogman / Rigger Licence',             description: 'Required when scaffolding involves crane-lifted components.', optional: true },
    { id: 'swms',             name: 'Safe Work Method Statement (SWMS)',   description: 'Must be completed before any high-risk construction work begins on site.', optional: false },
    { id: 'fall-plan',        name: 'Fall Protection Plan',                description: 'Required for any work above 2 metres.', optional: false },
  ],
}

function buildDocs(trade: TradeKey): RequiredDoc[] {
  const specific = (TRADE_DOCS as Record<string, Omit<RequiredDoc, 'included'>[]>)[trade] ?? []
  return [
    ...UNIVERSAL_DOCS.map((d) => ({ ...d, included: true })),
    ...specific.map((d) => ({ ...d, included: true })),
  ]
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function StepIndicator({ step }: { step: number }) {
  const steps = ['Contact Details', 'Trade Type', 'Documents & Send']
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0, marginBottom: 28 }}>
      {steps.map((label, i) => {
        const n = i + 1
        const done = step > n
        const active = step === n
        return (
          <div key={n} style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                background: done ? 'var(--green)' : active ? 'var(--navy)' : 'var(--surface-alt)',
                border: `2px solid ${done ? 'var(--green)' : active ? 'var(--navy)' : 'var(--border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.6875rem', fontWeight: 700,
                color: done || active ? 'white' : 'var(--text-muted)',
                transition: 'all 0.2s',
              }}>
                {done ? <CheckCircle2 size={13} /> : n}
              </div>
              <span style={{ fontSize: '0.625rem', fontWeight: active ? 700 : 400, color: active ? 'var(--navy)' : 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div style={{ width: 48, height: 2, background: step > n ? 'var(--green)' : 'var(--border)', marginBottom: 18, marginLeft: 4, marginRight: 4, transition: 'background 0.2s' }} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── ABN lookup demo data ─────────────────────────────────────────────────────

const ABN_LOOKUP = [
  { abn: '36 777 888 999', company: 'Hughes Fire Protection Pty Ltd',  address: '7 Sprinkler St, Penrith NSW 2750',         firstName: 'Daniel',  lastName: 'Hughes',    email: 'daniel.hughes@hughesfire.com.au',    mobile: '+61 412 888 999', abn_status: 'Active from 15 Oct 2018', entity_type: 'Australian Private Company', gst: 'Registered from 15 Oct 2018', location: 'NSW 2750' },
  { abn: '12 345 678 901', company: 'Patel Plumbing Pty Ltd',           address: '14 Pipe Rd, Parramatta NSW 2150',          firstName: 'Alex',    lastName: 'Patel',     email: 'alex.patel@patelplumbing.com.au',    mobile: '+61 411 222 333', abn_status: 'Active from 3 Jun 2015',  entity_type: 'Australian Private Company', gst: 'Registered from 3 Jun 2015',  location: 'NSW 2150' },
  { abn: '98 765 432 100', company: 'Anderson Civil Engineering',        address: '5 Concrete Ave, Chatswood NSW 2067',       firstName: 'Sophie',  lastName: 'Anderson',  email: 'sophie@andersoncivil.com.au',        mobile: '+61 400 111 222', abn_status: 'Active from 22 Feb 2010', entity_type: 'Australian Private Company', gst: 'Registered from 22 Feb 2010', location: 'NSW 2067' },
  { abn: '55 234 567 890', company: 'Mitchell HVAC Solutions',           address: '22 Airflow Cres, Blacktown NSW 2148',      firstName: 'Ryan',    lastName: 'Mitchell',  email: 'ryan.mitchell@mitchellhvac.com',     mobile: '+61 422 333 444', abn_status: 'Active from 8 Jan 2019',  entity_type: 'Sole Trader',                gst: 'Registered from 1 Jul 2019',  location: 'NSW 2148' },
  { abn: '71 890 123 456', company: 'Wilson Fire Safety',                address: '88 Hydrant Ln, Liverpool NSW 2170',        firstName: 'Grace',   lastName: 'Wilson',    email: 'grace@wilsonfire.com.au',            mobile: '+61 433 555 666', abn_status: 'Active from 17 Mar 2012', entity_type: 'Australian Private Company', gst: 'Registered from 17 Mar 2012', location: 'NSW 2170' },
  { abn: '44 567 890 123', company: 'Campbell Electrical',               address: '3 Switchboard St, Auburn NSW 2144',        firstName: 'Lucas',   lastName: 'Campbell',  email: 'lucas.campbell@campbellelec.com',   mobile: '+61 444 777 888', abn_status: 'Active from 11 Nov 2016', entity_type: 'Australian Private Company', gst: 'Registered from 11 Nov 2016', location: 'NSW 2144' },
  { abn: '29 111 222 333', company: 'Ford Scaffolding Pty Ltd',          address: '10 Scaffold Dr, Penrith NSW 2750',         firstName: 'Mike',    lastName: 'Ford',      email: 'mike@fordscaffolding.com.au',       mobile: '+61 455 999 000', abn_status: 'Active from 5 May 2020',  entity_type: 'Australian Private Company', gst: 'Not registered',              location: 'NSW 2750' },
  { abn: '83 444 555 666', company: 'Blue Ridge Plumbing Services',      address: '40 Waterworks Rd, Hornsby NSW 2077',       firstName: 'James',   lastName: 'Reid',      email: 'james@blueridgeplumbing.com.au',    mobile: '+61 466 111 222', abn_status: 'Active from 29 Aug 2013', entity_type: 'Australian Private Company', gst: 'Registered from 29 Aug 2013', location: 'NSW 2077' },
  { abn: '17 222 333 444', company: 'Apex Electrical Contractors',       address: '12 Kilowatt Ave, Bankstown NSW 2200',      firstName: 'Priya',   lastName: 'Sharma',    email: 'priya.sharma@apexelec.com.au',      mobile: '+61 477 333 444', abn_status: 'Active from 14 Apr 2017', entity_type: 'Australian Private Company', gst: 'Registered from 14 Apr 2017', location: 'NSW 2200' },
  { abn: '62 888 999 000', company: 'Southern Cross Civil Works',        address: '99 Earthwork Rd, Campbelltown NSW 2560',   firstName: 'Tom',     lastName: 'Nguyen',    email: 'tom.nguyen@southerncross.com.au',   mobile: '+61 488 555 666', abn_status: 'Active from 2 Sep 2008',  entity_type: 'Australian Public Company', gst: 'Registered from 2 Sep 2008',  location: 'NSW 2560' },
]

// ─── Location map picker ──────────────────────────────────────────────────────

const MAP_LOCATIONS = [
  { name: 'Penrith',      postcode: '2750', x: 62,  y: 118 },
  { name: 'Blacktown',    postcode: '2148', x: 158, y: 98  },
  { name: 'Hornsby',      postcode: '2077', x: 378, y: 38  },
  { name: 'Parramatta',   postcode: '2150', x: 242, y: 128 },
  { name: 'Chatswood',    postcode: '2067', x: 432, y: 86  },
  { name: 'Auburn',       postcode: '2144', x: 300, y: 148 },
  { name: 'Sydney CBD',   postcode: '2000', x: 478, y: 138 },
  { name: 'Bankstown',    postcode: '2200', x: 308, y: 196 },
  { name: 'Liverpool',    postcode: '2170', x: 218, y: 212 },
  { name: 'Campbelltown', postcode: '2560', x: 172, y: 252 },
]

// Classic teardrop map-pin path, tip at (cx, cy), bulb radius r
function pinPath(cx: number, cy: number, r: number) {
  const h = r * 2.7
  return `M ${cx},${cy} C ${cx - r},${cy - h * 0.55} ${cx - r},${cy - h} ${cx},${cy - h} ` +
         `C ${cx + r},${cy - h} ${cx + r},${cy - h * 0.55} ${cx},${cy} Z`
}

function LocationMap({ selectedAddress, onPick }: {
  selectedAddress: string
  onPick: (address: string) => void
}) {
  const [hovered, setHovered] = useState<string | null>(null)

  return (
    <div style={{
      border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden',
      marginTop: 8, boxShadow: '0 1px 3px rgba(15,23,42,0.06)',
    }}>
      <svg viewBox="0 0 560 300" style={{ display: 'block', width: '100%' }}>
        <defs>
          <linearGradient id="mapLand" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbfcfa" />
            <stop offset="100%" stopColor="#f0f2ec" />
          </linearGradient>
          <linearGradient id="mapWater" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0%" stopColor="#c3ddf2" />
            <stop offset="100%" stopColor="#a9cdec" />
          </linearGradient>
          <pattern id="mapGrid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="#dbe0d8" />
          </pattern>
          <filter id="pinShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#0a1f44" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Base */}
        <rect x="0" y="0" width="560" height="300" fill="url(#mapLand)" />
        <rect x="0" y="0" width="560" height="300" fill="url(#mapGrid)" />

        {/* Water — coastline on the right, with harbour inlet */}
        <path
          d="M 560 0 L 503 0 Q 511 40 498 70 Q 487 96 500 120 Q 514 144 502 172 Q 491 202 506 238 Q 517 264 510 300 L 560 300 Z"
          fill="url(#mapWater)"
        />
        <path d="M 503 120 Q 476 124 456 134 Q 474 143 500 140 Q 513 132 503 120 Z" fill="url(#mapWater)" />
        <path
          d="M 560 0 L 503 0 Q 511 40 498 70 Q 487 96 500 120 Q 514 144 502 172 Q 491 202 506 238 Q 517 264 510 300"
          fill="none" stroke="#8fb8dd" strokeWidth="1"
        />

        {/* Parks */}
        <ellipse cx="120" cy="55" rx="46" ry="24" fill="#dfeadd" stroke="#c8d9c4" strokeWidth="1" strokeDasharray="3 3" />
        <ellipse cx="398" cy="234" rx="52" ry="28" fill="#dfeadd" stroke="#c8d9c4" strokeWidth="1" strokeDasharray="3 3" />
        <ellipse cx="288" cy="58" rx="38" ry="18" fill="#dfeadd" stroke="#c8d9c4" strokeWidth="1" strokeDasharray="3 3" />

        {/* Roads — casing (dark) then fill (light) for a cartographic look */}
        {[
          'M 62 118 L 158 98 L 242 128 L 300 148 L 478 138',
          'M 242 128 L 308 196 L 218 212 L 172 252',
          'M 300 148 L 432 86 L 378 38',
          'M 432 86 L 478 138',
        ].map((d, i) => (
          <g key={i}>
            <path d={d} stroke="#c7cdd6" strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} stroke="#fbfbfa" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ))}

        {/* Compass */}
        <g transform="translate(524, 30)" opacity="0.8">
          <circle r="16" fill="white" stroke="#cbd5e1" strokeWidth="1" />
          <path d="M 0,-10 L 4,0 L 0,10 L -4,0 Z" fill="#64748b" />
          <text y="-20" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748b" fontFamily="inherit">N</text>
        </g>

        {/* Pins */}
        {MAP_LOCATIONS.map(loc => {
          const address = `${loc.name} NSW ${loc.postcode}`
          const isSelected = selectedAddress.includes(loc.name)
          const isHovered = hovered === loc.name
          const r = isSelected ? 9 : isHovered ? 8.5 : 7
          const chipWidth = loc.name.length * 6 + 16

          return (
            <g
              key={loc.name}
              onClick={() => onPick(address)}
              onMouseEnter={() => setHovered(loc.name)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <path
                d={pinPath(loc.x, loc.y, r)}
                fill={isSelected ? '#1d4ed8' : isHovered ? '#3b82f6' : '#0a1f44'}
                stroke="white"
                strokeWidth={1.5}
                filter="url(#pinShadow)"
              />
              <circle cx={loc.x} cy={loc.y - r * 2.2} r={r * 0.4} fill="white" />

              <rect
                x={loc.x - chipWidth / 2} y={loc.y - r * 2.7 - 18} width={chipWidth} height={16} rx={8}
                fill={isSelected ? '#1d4ed8' : 'white'}
                stroke={isSelected ? '#1d4ed8' : '#d8dee6'}
                strokeWidth={1}
                opacity={isSelected || isHovered ? 1 : 0.92}
              />
              <text
                x={loc.x} y={loc.y - r * 2.7 - 7}
                textAnchor="middle"
                style={{
                  fontSize: 10.5,
                  fontWeight: isSelected ? 700 : 500,
                  fill: isSelected ? 'white' : '#334155',
                  fontFamily: 'inherit',
                  pointerEvents: 'none',
                }}
              >
                {loc.name}
              </text>
            </g>
          )
        })}
      </svg>
      <div style={{
        padding: '9px 14px', background: 'var(--surface)', borderTop: '1px solid var(--border)',
        fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
      }}>
        <span>Click a pin to set the business address</span>
        {selectedAddress && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--brand)', fontWeight: 600 }}>
            <MapPin size={12} />
            {selectedAddress}
          </span>
        )}
      </div>
    </div>
  )
}

// ─── Step 1: Contact Details ──────────────────────────────────────────────────

function Step1({ details, onChange, onNext }: {
  details: ContactDetails
  onChange: (k: keyof ContactDetails, v: string) => void
  onNext: () => void
}) {
  const [abnQuery, setAbnQuery] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState<typeof ABN_LOOKUP[0] | null>(null)
  const [showMap, setShowMap] = useState(false)

  const q = abnQuery.trim().toLowerCase()
  const suggestions = q.length >= 2
    ? ABN_LOOKUP.filter(r =>
        r.abn.replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
        r.company.toLowerCase().includes(q)
      ).slice(0, 6)
    : []

  function handleSelect(record: typeof ABN_LOOKUP[0]) {
    setSelectedCompany(record)
    setAbnQuery(record.abn)
    setDropdownOpen(false)
    onChange('company', record.company)
    onChange('abn', record.abn)
    onChange('address', record.address)
    onChange('firstName', record.firstName)
    onChange('lastName', record.lastName)
    onChange('email', record.email)
    onChange('mobile', record.mobile)
  }

  function handleClear() {
    setSelectedCompany(null)
    setAbnQuery('')
    onChange('company', '')
    onChange('abn', '')
    onChange('address', '')
    onChange('firstName', '')
    onChange('lastName', '')
    onChange('email', '')
    onChange('mobile', '')
  }

  function field(label: string, key: keyof ContactDetails, type = 'text', placeholder = '') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>{label}</label>
        <input
          type={type}
          value={details[key]}
          onChange={(e) => onChange(key, e.target.value)}
          placeholder={placeholder}
          style={{
            fontSize: '0.875rem',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '9px 12px',
            color: 'var(--text)',
            background: 'var(--surface)',
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--brand)')}
          onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
        />
      </div>
    )
  }

  const canProceed = details.firstName && details.lastName && details.email && details.company

  return (
    <div>
      {/* ABN lookup */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
          Look Up Company by ABN
        </div>

        {selectedCompany ? (
          <div style={{
            background: '#eff6ff', border: '1.5px solid var(--brand)',
            borderRadius: 'var(--radius-sm)', overflow: 'hidden',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid #bfdbfe' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--navy)' }}>{selectedCompany.company}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 1 }}>ABN {selectedCompany.abn}</div>
              </div>
              <button
                onClick={handleClear}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--brand)', fontWeight: 600, padding: '4px 8px', flexShrink: 0 }}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>
              {[
                { label: 'ABN Status',            value: selectedCompany.abn_status },
                { label: 'Entity Type',           value: selectedCompany.entity_type },
                { label: 'GST',                   value: selectedCompany.gst },
                { label: 'Main Business Location', value: selectedCompany.location },
              ].map(({ label, value }) => (
                <div key={label} style={{ padding: '7px 14px', borderBottom: '1px solid #bfdbfe', borderRight: '1px solid #bfdbfe' }}>
                  <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{label}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--navy)', fontWeight: 500 }}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)', padding: '9px 12px',
              transition: 'border-color 0.15s',
            }}>
              <Search size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={abnQuery}
                onChange={e => { setAbnQuery(e.target.value); setDropdownOpen(true); onChange('company', e.target.value) }}
                onFocus={() => setDropdownOpen(true)}
                onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
                placeholder="Type ABN or company name to search…"
                style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', color: 'var(--text)', width: '100%' }}
              />
              {abnQuery && (
                <button onClick={() => setAbnQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, fontSize: '0.75rem' }}>✕</button>
              )}
            </div>

            {dropdownOpen && suggestions.length > 0 && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', zIndex: 50,
                boxShadow: '0 8px 24px rgba(10,31,68,0.12)',
                overflow: 'hidden',
              }}>
                {suggestions.map(record => (
                  <button
                    key={record.abn}
                    onMouseDown={() => handleSelect(record)}
                    style={{
                      width: '100%', textAlign: 'left',
                      padding: '10px 14px', background: 'none',
                      border: 'none', borderBottom: '1px solid var(--border)',
                      cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 2,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#eff6ff')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text)' }}>{record.company}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>ABN {record.abn} · {record.entity_type} · {record.location}</span>
                  </button>
                ))}
              </div>
            )}

            {dropdownOpen && q.length >= 2 && suggestions.length === 0 && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)', zIndex: 50,
                padding: '12px 14px', fontSize: '0.8125rem', color: 'var(--text-muted)',
              }}>
                No companies found — fill in details manually below.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manual fields */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 16 }}>
          {selectedCompany ? 'Contact Details' : 'Company & Contact Details'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {field('First Name', 'firstName', 'text', 'Daniel')}
          {field('Last Name', 'lastName', 'text', 'Hughes')}
          {field('Email Address', 'email', 'email', 'daniel.hughes@example.com')}
          {field('Mobile', 'mobile', 'tel', '+61 477 777 777')}
        </div>
        {!selectedCompany && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>Business Location</label>
              <button
                onClick={() => setShowMap(s => !s)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--brand)', fontWeight: 600, padding: 0, fontFamily: 'inherit' }}
              >
                <MapPin size={12} />
                {showMap ? 'Hide map' : 'Choose on map'}
              </button>
            </div>
            <input
              type="text"
              value={details.address}
              onChange={(e) => onChange('address', e.target.value)}
              placeholder="7 Sprinkler St, Penrith NSW 2750"
              style={{
                width: '100%', fontSize: '0.875rem',
                border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                padding: '9px 12px', color: 'var(--text)', background: 'var(--surface)',
                outline: 'none', transition: 'border-color 0.15s',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--brand)')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
            />
            {showMap && (
              <LocationMap
                selectedAddress={details.address}
                onPick={(address) => onChange('address', address)}
              />
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 8 }}>
        <button
          onClick={onNext}
          disabled={!canProceed}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 22px',
            background: canProceed ? 'var(--navy)' : 'var(--surface-alt)',
            color: canProceed ? 'white' : 'var(--text-muted)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            fontSize: '0.875rem', fontWeight: 600,
            cursor: canProceed ? 'pointer' : 'not-allowed',
            transition: 'background 0.15s',
          }}
        >
          Next: Trade <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}

// ─── Step 2: Trade Selection ──────────────────────────────────────────────────

function Step2({ selected, selectedLabel, onSelect, onBack, onNext, trades, onAddTrade }: {
  selected: TradeKey | null
  selectedLabel: string
  onSelect: (key: TradeKey, label: string) => void
  onBack: () => void
  onNext: () => void
  trades: TradeOption[]
  onAddTrade: (t: TradeOption) => void
}) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()

  const filtered = q
    ? trades.filter((t) => t.label.toLowerCase().includes(q) || t.subtitle.toLowerCase().includes(q))
    : trades

  const exactMatch = trades.some((t) => t.label.toLowerCase() === q)
  const showCreate = q.length > 1 && filtered.length === 0 && !exactMatch

  function handleCreate() {
    const label = query.trim()
    const key = `custom-${label.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`
    const newTrade: TradeOption = { key, label, subtitle: 'Custom trade type', custom: true }
    onAddTrade(newTrade)
    onSelect(key, label)
    setQuery('')
  }

  return (
    <div>
      <div style={{ marginBottom: 6, fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
        Select Trade Type
      </div>
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.5 }}>
        Trade type determines the required licences and documents for this contractor.
      </p>

      {/* Search */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: '8px 12px', marginBottom: 14 }}>
        <Search size={14} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search trade type or type to create a new one…"
          style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: '0.875rem', color: 'var(--text)', width: '100%' }}
        />
        {query && (
          <button onClick={() => setQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, lineHeight: 1 }}>✕</button>
        )}
      </div>

      {/* Trade grid */}
      {filtered.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
          {filtered.map((t) => {
            const active = selected === t.key
            return (
              <button
                key={t.key}
                onClick={() => onSelect(t.key, t.label)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 10, textAlign: 'left',
                  padding: '12px 14px',
                  background: active ? '#eff6ff' : 'var(--surface)',
                  border: `1.5px solid ${active ? 'var(--navy)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  transition: 'all 0.12s',
                  boxShadow: active ? '0 0 0 3px rgba(37,99,235,0.08)' : 'none',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.875rem', color: active ? 'var(--navy)' : 'var(--text)' }}>{t.label}</span>
                    {t.custom && (
                      <span style={{ fontSize: '0.625rem', fontWeight: 700, background: '#f0f4ff', color: 'var(--navy)', padding: '1px 6px', borderRadius: 99, letterSpacing: '0.05em' }}>CUSTOM</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{t.subtitle}</div>
                </div>
                {active && <CheckCircle2 size={15} color="var(--navy)" style={{ flexShrink: 0, marginTop: 2 }} />}
              </button>
            )
          })}
        </div>
      )}

      {/* No results — offer to create */}
      {showCreate && (
        <button
          onClick={handleCreate}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px', marginBottom: 14,
            background: '#f0f4ff', border: '1.5px dashed var(--brand)',
            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Plus size={13} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--navy)' }}>Create "{query.trim()}"</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Add as a custom trade type — universal documents will be included</div>
          </div>
        </button>
      )}

      {/* Selected indicator */}
      {selected && (
        <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 16 }}>
          Selected: <strong style={{ color: 'var(--navy)' }}>{selectedLabel}</strong>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ChevronLeft size={15} /> Back
        </button>
        <button
          onClick={onNext}
          disabled={!selected}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 22px',
            background: selected ? 'var(--navy)' : 'var(--surface-alt)',
            color: selected ? 'white' : 'var(--text-muted)',
            border: 'none', borderRadius: 'var(--radius-sm)',
            fontSize: '0.875rem', fontWeight: 600,
            cursor: selected ? 'pointer' : 'not-allowed',
          }}
        >
          Next: Documents <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}

// ─── Step 3: Documents & Send ─────────────────────────────────────────────────

function Step3({ docs, onDocs, tradeLabel, contactName, onBack, onSubmit, submitting }: {
  docs: RequiredDoc[]
  onDocs: (docs: RequiredDoc[]) => void
  tradeLabel: string
  contactName: string
  onBack: () => void
  onSubmit: () => void
  submitting: boolean
}) {
  const [customInput, setCustomInput] = useState('')

  function toggleDoc(id: string) {
    onDocs(docs.map((d) => d.id === id ? { ...d, included: !d.included } : d))
  }

  function removeDoc(id: string) {
    onDocs(docs.filter((d) => d.id !== id))
  }

  function addCustom() {
    const val = customInput.trim()
    if (!val) return
    onDocs([...docs, {
      id: `custom-${Date.now()}`,
      name: val,
      description: 'Custom document added by admin.',
      optional: false,
      included: true,
    }])
    setCustomInput('')
  }

  const universal = docs.filter((d) => UNIVERSAL_DOCS.some((u) => u.id === d.id))
  const tradeSpecific = docs.filter((d) => !UNIVERSAL_DOCS.some((u) => u.id === d.id))
  const included = docs.filter((d) => d.included)

  return (
    <div>
      <div style={{ marginBottom: 4, fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
        Pre-Registration Preview
      </div>
      <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: 18, lineHeight: 1.5 }}>
        {contactName} will receive a secure link to upload the documents below. Toggle or remove items as needed, then add any extras before sending.
      </p>

      {/* Preview card */}
      <div style={{ background: '#f8faff', border: '1.5px solid #c7d7fd', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: 16 }}>
        {/* Header */}
        <div style={{ background: 'var(--navy)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <HardHat size={16} color="rgba(255,255,255,0.8)" />
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'white' }}>Contractor Pre-Registration — {tradeLabel}</div>
            <div style={{ fontSize: '0.6875rem', color: 'rgba(255,255,255,0.55)' }}>Transport for NSW · VCMS</div>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: '0.6875rem', fontWeight: 700, color: 'rgba(255,255,255,0.6)', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: 99 }}>
            {included.length} documents
          </div>
        </div>

        {/* Universal section */}
        <DocSection
          title="Required of All Contractors"
          docs={universal}
          onToggle={toggleDoc}
          onRemove={removeDoc}
          showRemove={false}
        />

        {/* Trade section */}
        {tradeSpecific.length > 0 && (
          <DocSection
            title={`${tradeLabel} — Trade Licences & Certifications`}
            docs={tradeSpecific}
            onToggle={toggleDoc}
            onRemove={removeDoc}
            showRemove={true}
          />
        )}

        {/* Add custom */}
        <div style={{ padding: '10px 14px 14px', borderTop: '1px solid #c7d7fd' }}>
          <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            + Add Custom Document
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
              placeholder="e.g. Site-specific certificate, additional licence…"
              style={{
                flex: 1, fontSize: '0.8125rem',
                border: '1px solid #c7d7fd', borderRadius: 'var(--radius-sm)',
                padding: '7px 10px', background: 'white', color: 'var(--text)', outline: 'none',
              }}
            />
            <button
              onClick={addCustom}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                padding: '7px 14px',
                background: 'var(--navy)', color: 'white',
                border: 'none', borderRadius: 'var(--radius-sm)',
                fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
              }}
            >
              <Plus size={13} /> Add
            </button>
          </div>
        </div>
      </div>

      {/* Info note */}
      <div style={{ display: 'flex', gap: 8, padding: '10px 12px', background: '#fef9ec', border: '1px solid #fde68a', borderRadius: 'var(--radius-sm)', marginBottom: 20 }}>
        <Info size={14} color="#92400e" style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: '0.75rem', color: '#92400e', margin: 0, lineHeight: 1.5 }}>
          Optional documents (marked ✦) are included by default but can be toggled off if not applicable. Universal documents cannot be removed.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button className="btn btn-ghost" onClick={onBack} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ChevronLeft size={15} /> Back
        </button>
        <button
          onClick={onSubmit}
          disabled={submitting || included.length === 0}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '10px 22px',
            background: submitting ? '#374151' : 'var(--navy)',
            color: 'white', border: 'none', borderRadius: 'var(--radius-sm)',
            fontSize: '0.875rem', fontWeight: 600,
            cursor: submitting ? 'not-allowed' : 'pointer',
          }}
        >
          {submitting ? (
            <>
              <span style={{ width: 13, height: 13, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
              Sending…
            </>
          ) : (
            <>Confirm & Send Pre-Registration <ArrowRight size={15} /></>
          )}
        </button>
      </div>
    </div>
  )
}

function DocSection({ title, docs, onToggle, onRemove, showRemove }: {
  title: string
  docs: RequiredDoc[]
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  showRemove: boolean
}) {
  return (
    <div style={{ padding: '12px 14px', borderTop: '1px solid #c7d7fd' }}>
      <div style={{ fontSize: '0.6875rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#3b4f7a', marginBottom: 8 }}>
        {title}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {docs.map((doc) => (
          <div
            key={doc.id}
            style={{
              display: 'flex', alignItems: 'flex-start', gap: 10,
              padding: '9px 12px',
              background: doc.included ? 'white' : 'var(--surface-alt)',
              border: `1px solid ${doc.included ? '#dbeafe' : 'var(--border)'}`,
              borderRadius: 'var(--radius-sm)',
              opacity: doc.included ? 1 : 0.5,
              transition: 'all 0.15s',
            }}
          >
            {/* Toggle checkbox */}
            <button
              onClick={() => !(!showRemove && !doc.optional) && onToggle(doc.id)}
              style={{
                width: 18, height: 18, borderRadius: 4, flexShrink: 0, marginTop: 1,
                background: doc.included ? 'var(--navy)' : 'transparent',
                border: `2px solid ${doc.included ? 'var(--navy)' : 'var(--border)'}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: (!showRemove && !doc.optional) ? 'default' : 'pointer',
              }}
            >
              {doc.included && <CheckCircle2 size={10} color="white" />}
            </button>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text)' }}>{doc.name}</span>
                {doc.optional && (
                  <span style={{ fontSize: '0.625rem', fontWeight: 700, color: '#6b7280', background: '#f3f4f6', padding: '1px 6px', borderRadius: 99, letterSpacing: '0.05em' }}>
                    OPTIONAL
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.45, marginTop: 2 }}>{doc.description}</div>
            </div>

            {/* Remove (trade-specific custom only) */}
            {showRemove && (
              <button
                onClick={() => onRemove(doc.id)}
                title="Remove document"
                style={{ flexShrink: 0, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', padding: 2, marginTop: 1 }}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Success state ────────────────────────────────────────────────────────────

function SuccessView({ contactName, tradeLabel, docCount, onGoToManagement, onOnboardAnother }: {
  contactName: string
  tradeLabel: string
  docCount: number
  onGoToManagement: () => void
  onOnboardAnother: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      style={{ textAlign: 'center', padding: '8px 0 4px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CheckCircle2 size={28} color="#16a34a" />
        </div>
      </div>
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text)', marginBottom: 6, letterSpacing: '-0.02em' }}>
        Pre-registration sent!
      </h2>
      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5, maxWidth: 360, margin: '0 auto 20px' }}>
        <strong>{contactName}</strong> has been sent a secure link to complete their pre-registration as a <strong>{tradeLabel}</strong> contractor.
      </p>

      {/* Summary pill */}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        background: 'var(--surface-alt)', border: '1px solid var(--border)',
        borderRadius: 99, padding: '6px 14px', marginBottom: 24,
        fontSize: '0.8125rem', color: 'var(--text-muted)',
      }}>
        <FileText size={13} />
        {docCount} documents requested
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          onClick={onGoToManagement}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            width: '100%', padding: '11px 20px',
            background: 'var(--navy)', color: 'white',
            border: 'none', borderRadius: 'var(--radius-sm)',
            fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
          }}
        >
          Go to Contractor Management <ArrowRight size={15} />
        </button>
        <button onClick={onOnboardAnother} className="btn btn-ghost" style={{ width: '100%' }}>
          Onboard another contractor
        </button>
      </div>
    </motion.div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const BLANK_DETAILS: ContactDetails = { firstName: '', lastName: '', email: '', mobile: '', company: '', abn: '', address: '' }

export default function OnboardContractorPage() {
  usePageTitle('Onboard Contractor')
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()

  const [step, setStep] = useState(1)
  const [details, setDetails] = useState<ContactDetails>(BLANK_DETAILS)
  const [trades, setTrades] = useState<TradeOption[]>(DEFAULT_TRADES)
  const [trade, setTrade] = useState<TradeKey | null>(null)
  const [selectedLabel, setSelectedLabel] = useState('')
  const [docs, setDocs] = useState<RequiredDoc[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  function handleDetailChange(k: keyof ContactDetails, v: string) {
    setDetails((prev) => ({ ...prev, [k]: v }))
  }

  function handleTradeSelect(key: TradeKey, label: string) {
    setTrade(key)
    setSelectedLabel(label)
    setDocs(buildDocs(key))
  }

  function handleAddTrade(t: TradeOption) {
    setTrades((prev) => [...prev, t])
  }

  function goToStep(n: number) {
    setStep(n)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit() {
    if (!trade) return
    setSubmitting(true)
    await new Promise((r) => setTimeout(r, 1400))
    setSubmitting(false)

    // Store in sessionStorage for ContractorsPage to pick up
    const existing = JSON.parse(sessionStorage.getItem('vcms_onboardings') ?? '[]')
    const entry = {
      id: `onb-${Date.now()}`,
      contractor_name: `${details.firstName} ${details.lastName}`,
      company: details.company,
      email: details.email,
      mobile: details.mobile,
      abn: details.abn,
      trade,
      trade_label: selectedLabel,
      status: 'pending',
      doc_count: docs.filter((d) => d.included).length,
      created_at: new Date().toISOString(),
      created_by: user?.name ?? 'Jordan Smith',
    }
    sessionStorage.setItem('vcms_onboardings', JSON.stringify([entry, ...existing]))

    showToast(`Pre-registration sent to ${details.firstName} ${details.lastName}`, 'success')
    setSubmitted(true)
  }

  function reset() {
    setStep(1)
    setDetails(BLANK_DETAILS)
    setTrade(null)
    setSelectedLabel('')
    setDocs([])
    setSubmitted(false)
  }

  const contactName = `${details.firstName} ${details.lastName}`.trim() || 'Contractor'
  const tradeLabel = selectedLabel

  return (
    <div style={{ minHeight: 'calc(100vh - 56px)', background: 'var(--bg)', padding: '24px 16px 48px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {/* Back */}
      {!submitted && (
        <div style={{ width: '100%', maxWidth: 600, marginBottom: 12 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => step > 1 ? goToStep(step - 1) : navigate(-1)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--brand)', fontWeight: 500 }}
          >
            <ChevronLeft size={15} />
            {step > 1 ? 'Back' : 'Back'}
          </button>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        style={{
          width: '100%',
          maxWidth: 600,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          padding: '28px 28px 24px',
        }}
      >
        {submitted ? (
          <SuccessView
            contactName={contactName}
            tradeLabel={tradeLabel}
            docCount={docs.filter((d) => d.included).length}
            onGoToManagement={() => navigate('/contractors')}
            onOnboardAnother={reset}
          />
        ) : (
          <>
            <StepIndicator step={step} />
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}>
                  <Step1 details={details} onChange={handleDetailChange} onNext={() => goToStep(2)} />
                </motion.div>
              )}
              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}>
                  <Step2 selected={trade} selectedLabel={selectedLabel} onSelect={handleTradeSelect} onBack={() => goToStep(1)} onNext={() => goToStep(3)} trades={trades} onAddTrade={handleAddTrade} />
                </motion.div>
              )}
              {step === 3 && tradeLabel && (
                <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.18 }}>
                  <Step3 docs={docs} onDocs={setDocs} tradeLabel={tradeLabel} contactName={contactName} onBack={() => goToStep(2)} onSubmit={handleSubmit} submitting={submitting} />
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </motion.div>
    </div>
  )
}
