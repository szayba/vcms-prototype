/**
 * components/ui/index.tsx
 * VCM Command Centre — Shared UI Component Library
 *
 * All reusable primitives in one file. Import what you need:
 *   import { Badge, Btn, Card, Modal, useToast, ToastContainer } from '@/components/ui'
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  ReactNode,
  KeyboardEvent,
  MouseEvent,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Info,
  Search,
  X,
} from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// 1. Badge
// ─────────────────────────────────────────────────────────────────────────────

export type BadgeVariant =
  | 'green'
  | 'amber'
  | 'orange'
  | 'red'
  | 'blue'
  | 'violet'
  | 'ghost'
  | 'navy'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  showDot?: boolean
  className?: string
}

export function Badge({
  children,
  variant = 'ghost',
  showDot = false,
  className = '',
}: BadgeProps) {
  return (
    <span className={`badge badge-${variant}${className ? ` ${className}` : ''}`}>
      {showDot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Btn
// ─────────────────────────────────────────────────────────────────────────────

export type BtnVariant = 'primary' | 'ghost' | 'danger' | 'outline-brand'
export type BtnSize = 'sm' | 'default' | 'lg'

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: ReactNode
  variant?: BtnVariant
  size?: BtnSize
  loading?: boolean
  icon?: ReactNode
}

export function Btn({
  children,
  variant = 'ghost',
  size = 'default',
  loading = false,
  icon,
  className = '',
  disabled,
  ...rest
}: BtnProps) {
  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''
  const classes = [
    'btn',
    `btn-${variant}`,
    sizeClass,
    loading ? 'loading' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={classes} disabled={disabled || loading} {...rest}>
      {loading ? (
        <svg
          className="animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          width={size === 'sm' ? 14 : size === 'lg' ? 18 : 16}
          height={size === 'sm' ? 14 : size === 'lg' ? 18 : 16}
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      ) : (
        icon && <span className="btn-icon-slot" style={{ display: 'inline-flex', alignItems: 'center' }}>{icon}</span>
      )}
      {children}
    </button>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Card
// ─────────────────────────────────────────────────────────────────────────────

type CardPadding = 'none' | 'sm' | 'default' | 'lg'

interface CardProps {
  children: ReactNode
  raised?: boolean
  className?: string
  onClick?: (e: MouseEvent<HTMLDivElement>) => void
  padding?: CardPadding
}

const paddingStyles: Record<CardPadding, string> = {
  none: '0',
  sm: '12px',
  default: '20px',
  lg: '28px',
}

export function Card({
  children,
  raised = false,
  className = '',
  onClick,
  padding = 'default',
}: CardProps) {
  const classes = [
    'card',
    raised ? 'card-raised' : '',
    onClick ? 'card-hover' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={classes}
      style={padding !== 'default' ? { padding: paddingStyles[padding] } : undefined}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(e as unknown as MouseEvent<HTMLDivElement>) } : undefined}
    >
      {children}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. KpiCard
// ─────────────────────────────────────────────────────────────────────────────

type KpiColor = 'default' | 'green' | 'amber' | 'red' | 'blue'

interface KpiCardProps {
  label: string
  value: string | number
  change?: number
  changeLabel?: string
  icon?: ReactNode
  color?: KpiColor
}

const kpiIconColorClass: Record<KpiColor, string> = {
  default: 'kpi-icon-blue',
  green: 'kpi-icon-green',
  amber: 'kpi-icon-amber',
  red: 'kpi-icon-red',
  blue: 'kpi-icon-blue',
}

export function KpiCard({ label, value, change, changeLabel, icon, color = 'default' }: KpiCardProps) {
  const trendClass =
    change === undefined || change === 0
      ? 'kpi-change-flat'
      : change > 0
      ? 'kpi-change-up'
      : 'kpi-change-down'

  const trendArrow = change === undefined || change === 0 ? '→' : change > 0 ? '↑' : '↓'

  return (
    <div className="kpi-card">
      {icon && (
        <div className={`kpi-icon ${kpiIconColorClass[color]}`} aria-hidden="true">
          {icon}
        </div>
      )}
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {change !== undefined && (
        <div className={`kpi-change ${trendClass}`}>
          <span aria-hidden="true">{trendArrow}</span>
          <span>
            {Math.abs(change)}%{changeLabel ? ` ${changeLabel}` : ''}
          </span>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Modal
// ─────────────────────────────────────────────────────────────────────────────

type ModalSize = 'sm' | 'default' | 'lg' | 'xl'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  size?: ModalSize
}

const modalSizeClass: Record<ModalSize, string> = {
  sm: 'modal-sm',
  default: 'modal-md',
  lg: 'modal-lg',
  xl: 'modal-xl',
}

export function Modal({ open, onClose, title, children, footer, size = 'default' }: ModalProps) {
  const titleId = useId()
  const firstFocusRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // ESC to close
  useEffect(() => {
    if (!open) return
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  // Focus trap
  useEffect(() => {
    if (open) {
      setTimeout(() => firstFocusRef.current?.focus(), 60)
    }
  }, [open])

  // Body scroll lock
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  const handleFocusTrap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    if (!focusable.length) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault()
        last.focus()
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <motion.div
            ref={panelRef}
            className={`modal ${modalSizeClass[size]}`}
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            onKeyDown={handleFocusTrap}
          >
            <div className="modal-header">
              <h2 className="modal-title" id={titleId}>{title}</h2>
              <button
                ref={firstFocusRef}
                className="modal-close"
                onClick={onClose}
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">{children}</div>
            {footer && <div className="modal-footer">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Alert
// ─────────────────────────────────────────────────────────────────────────────

type AlertVariant = 'info' | 'success' | 'warning' | 'danger'

interface AlertProps {
  variant?: AlertVariant
  title?: string
  children: ReactNode
  onDismiss?: () => void
}

const alertIconMap: Record<AlertVariant, ReactNode> = {
  info: <Info size={16} />,
  success: <CheckCircle size={16} />,
  warning: <AlertTriangle size={16} />,
  danger: <AlertCircle size={16} />,
}

export function Alert({ variant = 'info', title, children, onDismiss }: AlertProps) {
  return (
    <div className={`alert alert-${variant}`} role={variant === 'danger' ? 'alert' : 'status'}>
      <span className="alert-icon" aria-hidden="true">{alertIconMap[variant]}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title && <div className="alert-title">{title}</div>}
        <div>{children}</div>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Dismiss"
          style={{
            flexShrink: 0,
            padding: '2px',
            color: 'currentColor',
            opacity: 0.6,
            borderRadius: 'var(--radius-sm)',
            transition: 'opacity var(--dur-fast) var(--ease)',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.6' }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. DataTable
// ─────────────────────────────────────────────────────────────────────────────

export interface DataTableColumn<T = Record<string, unknown>> {
  key: string
  label: string
  sortable?: boolean
  render?: (row: T) => ReactNode
}

interface DataTableProps<T = Record<string, unknown>> {
  columns: DataTableColumn<T>[]
  rows: T[]
  loading?: boolean
  onRowClick?: (row: T) => void
  emptyMessage?: string
  rowKey?: (row: T, i: number) => string | number
}

type SortDir = 'asc' | 'desc' | null

export function DataTable<T = Record<string, unknown>>({
  columns,
  rows,
  loading = false,
  onRowClick,
  emptyMessage = 'No records found.',
  rowKey,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>(null)

  const handleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key)
      setSortDir('asc')
    } else if (sortDir === 'asc') {
      setSortDir('desc')
    } else {
      setSortKey(null)
      setSortDir(null)
    }
  }

  const sorted = sortKey && sortDir
    ? [...rows].sort((a, b) => {
        const av = (a as Record<string, unknown>)[sortKey]
        const bv = (b as Record<string, unknown>)[sortKey]
        const as = String(av ?? '')
        const bs = String(bv ?? '')
        return sortDir === 'asc' ? as.localeCompare(bs) : bs.localeCompare(as)
      })
    : rows

  return (
    <div className="tbl-wrap">
      <table className="tbl" role="grid">
        <thead>
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key
              const cls = [
                col.sortable ? 'sortable' : '',
                isSorted && sortDir === 'asc' ? 'sort-asc' : '',
                isSorted && sortDir === 'desc' ? 'sort-desc' : '',
              ].filter(Boolean).join(' ')
              return (
                <th
                  key={col.key}
                  className={cls || undefined}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  aria-sort={isSorted ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    {col.label}
                    {col.sortable && (
                      <ChevronsUpDown
                        size={11}
                        style={{ opacity: isSorted ? 1 : 0.4, color: isSorted ? 'var(--brand)' : undefined }}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} aria-hidden="true">
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div
                        className="skeleton skeleton-text"
                        style={{ width: `${60 + Math.random() * 30}%` }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            : sorted.length === 0
            ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className="empty-state" style={{ padding: '32px 24px' }}>
                    <div className="empty-icon" aria-hidden="true">
                      <Search size={22} />
                    </div>
                    <div className="empty-title">{emptyMessage}</div>
                  </div>
                </td>
              </tr>
            )
            : sorted.map((row, i) => {
              const key = rowKey ? rowKey(row, i) : i
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  role={onRowClick ? 'button' : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => { if (e.key === 'Enter' || e.key === ' ') onRowClick(row) }
                      : undefined
                  }
                  style={onRowClick ? { cursor: 'pointer' } : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render
                        ? col.render(row)
                        : String((row as Record<string, unknown>)[col.key] ?? '—')}
                    </td>
                  ))}
                </tr>
              )
            })}
        </tbody>
      </table>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. FormField
// ─────────────────────────────────────────────────────────────────────────────

interface FormFieldProps {
  label: string
  name: string
  type?: string
  required?: boolean
  error?: string
  hint?: string
  children?: ReactNode
}

export function FormField({ label, name, required = false, error, hint, children }: FormFieldProps) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={name}>
        {label}
        {required && <span className="required" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && (
        <span className="field-error" role="alert">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </span>
      )}
      {!error && hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. PageContainer
// ─────────────────────────────────────────────────────────────────────────────

interface Breadcrumb {
  label: string
  href?: string
}

interface PageContainerProps {
  children: ReactNode
  title: string
  subtitle?: string
  breadcrumbs?: Breadcrumb[]
  actions?: ReactNode
}

export function PageContainer({ children, title, subtitle, breadcrumbs, actions }: PageContainerProps) {
  return (
    <div className="page">
      <div className="page-head">
        <div className="page-head-left">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav className="breadcrumb" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, i) => (
                <span key={i} className="breadcrumb-item">
                  {i > 0 && <span className="breadcrumb-sep" aria-hidden="true">/</span>}
                  {crumb.href ? (
                    <a href={crumb.href}>{crumb.label}</a>
                  ) : (
                    <span>{crumb.label}</span>
                  )}
                </span>
              ))}
            </nav>
          )}
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-sub">{subtitle}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
      <div className="page-body">{children}</div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. StatusBadge
// ─────────────────────────────────────────────────────────────────────────────

export type StatusValue =
  | 'active'
  | 'pending'
  | 'expiring'
  | 'suspended'
  | 'approved'
  | 'rejected'
  | 'onsite'
  | 'checked-out'
  | 'complete'
  | 'queued'
  | 'processing'
  | 'failed'

interface StatusConfig {
  variant: BadgeVariant
  label: string
}

const STATUS_MAP: Record<StatusValue, StatusConfig> = {
  active:       { variant: 'green',  label: 'Active' },
  pending:      { variant: 'amber',  label: 'Pending' },
  expiring:     { variant: 'orange', label: 'Expiring' },
  suspended:    { variant: 'red',    label: 'Suspended' },
  approved:     { variant: 'green',  label: 'Approved' },
  rejected:     { variant: 'red',    label: 'Rejected' },
  onsite:       { variant: 'green',  label: 'On-Site' },
  'checked-out': { variant: 'ghost', label: 'Checked Out' },
  complete:     { variant: 'green',  label: 'Complete' },
  queued:       { variant: 'blue',   label: 'Queued' },
  processing:   { variant: 'blue',   label: 'Processing' },
  failed:       { variant: 'red',    label: 'Failed' },
}

interface StatusBadgeProps {
  status: StatusValue
  showDot?: boolean
}

export function StatusBadge({ status, showDot = true }: StatusBadgeProps) {
  const { variant, label } = STATUS_MAP[status] ?? { variant: 'ghost' as BadgeVariant, label: status }
  return (
    <Badge variant={variant} showDot={showDot}>
      {label}
    </Badge>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. SearchInput
// ─────────────────────────────────────────────────────────────────────────────

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }: SearchInputProps) {
  return (
    <div className={`search-bar${className ? ` ${className}` : ''}`}>
      <Search size={15} className="search-icon" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          aria-label="Clear search"
          style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. Pagination
// ─────────────────────────────────────────────────────────────────────────────

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  pageSize?: number
  total?: number
}

export function Pagination({ page, totalPages, onPageChange, pageSize, total }: PaginationProps) {
  const pageNumbers: (number | '…')[] = []

  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pageNumbers.push(i)
  } else {
    pageNumbers.push(1)
    if (page > 3) pageNumbers.push('…')
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pageNumbers.push(i)
    }
    if (page < totalPages - 2) pageNumbers.push('…')
    pageNumbers.push(totalPages)
  }

  const start = total !== undefined && pageSize ? (page - 1) * pageSize + 1 : null
  const end = total !== undefined && pageSize ? Math.min(page * pageSize, total) : null

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
      {total !== undefined && start !== null && end !== null && (
        <span className="pagination-info" aria-live="polite">
          Showing {start}–{end} of {total}
        </span>
      )}
      <nav className="pagination" aria-label="Pagination">
        <button
          className="page-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft size={14} />
        </button>
        {pageNumbers.map((n, i) =>
          n === '…' ? (
            <span
              key={`ellipsis-${i}`}
              style={{ padding: '0 4px', color: 'var(--text-muted)', fontSize: '0.8125rem' }}
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={n}
              className={`page-btn${n === page ? ' active' : ''}`}
              onClick={() => onPageChange(n)}
              aria-label={`Page ${n}`}
              aria-current={n === page ? 'page' : undefined}
            >
              {n}
            </button>
          )
        )}
        <button
          className="page-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
        >
          <ChevronRight size={14} />
        </button>
      </nav>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 13. EmptyState
// ─────────────────────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  subtitle?: string
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon" aria-hidden="true">{icon}</div>}
      <div className="empty-title">{title}</div>
      {subtitle && <p className="empty-sub">{subtitle}</p>}
      {action && (
        <div className="empty-actions">
          <Btn variant="primary" size="sm" onClick={action.onClick}>
            {action.label}
          </Btn>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 14. ConfirmDialog
// ─────────────────────────────────────────────────────────────────────────────

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmLabel?: string
  variant?: 'danger' | 'default'
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'default',
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
          <Btn
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={() => { onConfirm(); onClose() }}
          >
            {confirmLabel}
          </Btn>
        </>
      }
    >
      <p style={{ fontSize: '0.875rem', color: 'var(--text-sub)', lineHeight: 1.6 }}>{message}</p>
    </Modal>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 15. Toast system
// ─────────────────────────────────────────────────────────────────────────────

export type ToastType = 'success' | 'error' | 'info' | 'warning'

interface ToastItem {
  id: string
  message: string
  type: ToastType
  exiting?: boolean
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev, { id, message, type }])
    // auto-dismiss after 4s
    setTimeout(() => {
      setToasts((prev) =>
        prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
      )
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 200)
    }, 4000)
  }, [])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)))
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 200)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

const toastIconMap: Record<ToastType, ReactNode> = {
  success: <CheckCircle size={16} />,
  error: <AlertCircle size={16} />,
  info: <Info size={16} />,
  warning: <AlertTriangle size={16} />,
}

interface ToastContainerProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div className="toast-container" role="region" aria-label="Notifications" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className={`toast toast-${t.type}`}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            role="status"
          >
            <span className="toast-icon" aria-hidden="true">{toastIconMap[t.type]}</span>
            <div className="toast-body">
              <div className="toast-title">{t.message}</div>
            </div>
            <button
              className="toast-close"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
