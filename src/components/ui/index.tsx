import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import {
  APPLICATION_STATUS_LABELS,
  ATTENDANCE_STATUS_LABELS,
  EVENT_STATUS_LABELS,
  HOURS_STATUS_LABELS,
  INVITATION_STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
  WAITLIST_STATUS_LABELS,
  getCategoryPhoto,
  type ApplicationStatus,
  type AttendanceStatus,
  type EventStatus,
  type HoursStatus,
  type InvitationStatus,
  type VerificationStatus,
  type WaitlistStatus,
} from '@shared/constants';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

interface Ripple {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  disabled,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!disabled && !loading) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 0.9;
      const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
      const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 560);
    }
    onClick?.(e);
  };

  const isLightRipple = variant === 'primary' || variant === 'danger';

  return (
    <button
      disabled={disabled || loading}
      onClick={handleClick}
      className={clsx(
        'btn-tactile inline-flex items-center justify-center gap-2 rounded-xl font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50 disabled:cursor-not-allowed disabled:opacity-55',
        size === 'sm' && 'min-h-[38px] px-3.5 py-2 text-sm',
        size === 'md' && 'min-h-[44px] px-5 py-2.5 text-base',
        size === 'lg' && 'min-h-[50px] px-6 py-3 text-base',
        variant === 'primary' &&
          'btn-sheen bg-gradient-to-r from-brand-700 via-brand-600 to-brand-500 text-white shadow-btn-brand hover:shadow-btn-brand-hover',
        variant === 'secondary' &&
          'bg-brand-50/90 text-brand-700 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:hover:bg-brand-500/25',
        variant === 'outline' &&
          'border border-surface-border bg-white/75 text-ink backdrop-blur-sm hover:border-brand-300 hover:bg-white dark:bg-slate-800/70 dark:text-slate-100 dark:hover:border-brand-400/50 dark:hover:bg-slate-800',
        variant === 'ghost' &&
          'text-ink-secondary hover:bg-slate-200/60 hover:text-ink dark:hover:bg-slate-800/80 dark:hover:text-white',
        variant === 'danger' &&
          'btn-sheen bg-gradient-to-r from-rose-600 to-red-600 text-white shadow-sm hover:from-rose-700 hover:to-red-700',
        className,
      )}
      {...rest}
    >
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className={clsx('vg-ripple', !isLightRipple && 'vg-ripple-dark')}
          style={{ left: r.x, top: r.y, width: r.size, height: r.size }}
        />
      ))}
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">{children}</span>
    </button>
  );
}

export const inputBaseClass =
  'w-full min-h-[44px] rounded-xl border border-surface-border bg-white/85 px-3.5 py-2.5 text-base text-ink placeholder:text-slate-400 transition-all focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/25 disabled:bg-surface-muted disabled:text-ink-muted dark:bg-slate-900/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-400 dark:focus:bg-slate-900';

export function Input({
  label,
  error,
  hint,
  className,
  id,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
}) {
  const inputId = id || rest.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={clsx(inputBaseClass, error && 'border-rose-400', className)}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

export function Textarea({
  label,
  error,
  hint,
  className,
  id,
  ...rest
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string;
  error?: string;
  hint?: string;
}) {
  const inputId = id || rest.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={clsx(
          inputBaseClass,
          'min-h-[104px] resize-y',
          error && 'border-rose-400',
          className,
        )}
        {...rest}
      />
      {hint && !error && <p className="text-xs text-ink-muted">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

export function Select({
  label,
  error,
  className,
  id,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
}) {
  const inputId = id || rest.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={inputId}
        className={clsx(inputBaseClass, error && 'border-rose-400', className)}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={clsx(
        'glass-surface rounded-2xl border border-surface-border shadow-card transition-colors duration-200',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  variant = 'neutral',
  className,
  children,
}: {
  variant?: 'brand' | 'neutral' | 'warning' | 'danger' | 'info';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold leading-none',
        variant === 'brand' &&
          'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-600/20 dark:bg-brand-500/20 dark:text-brand-200 dark:ring-brand-400/30',
        variant === 'neutral' &&
          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
        variant === 'warning' &&
          'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/30',
        variant === 'danger' &&
          'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/30',
        variant === 'info' &&
          'bg-brand-950/88 text-white shadow-xs ring-1 ring-inset ring-white/20 backdrop-blur-sm dark:bg-brand-300/95 dark:text-brand-950 dark:ring-brand-200/60',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand-700 to-brand-500 px-2.5 py-1 text-xs font-semibold leading-none text-white shadow-xs">
        <BadgeCheck className="h-3.5 w-3.5" />
        {VERIFICATION_STATUS_LABELS.verified}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <Badge variant="danger">
        <XCircle className="h-3.5 w-3.5" />
        {VERIFICATION_STATUS_LABELS[status]}
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <Clock className="h-3.5 w-3.5" />
      {VERIFICATION_STATUS_LABELS[status]}
    </Badge>
  );
}

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const variant =
    status === 'published'
      ? 'brand'
      : status === 'completed'
        ? 'info'
        : status === 'cancelled' || status === 'moderated_hidden'
          ? 'danger'
          : 'neutral';
  return <Badge variant={variant}>{EVENT_STATUS_LABELS[status]}</Badge>;
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const variant =
    status === 'accepted' || status === 'completed'
      ? 'brand'
      : status === 'pending' || status === 'waitlisted'
        ? 'warning'
        : status === 'rejected'
          ? 'danger'
          : 'neutral';
  return <Badge variant={variant}>{APPLICATION_STATUS_LABELS[status]}</Badge>;
}

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  if (status === 'present') {
    return (
      <Badge variant="brand">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {ATTENDANCE_STATUS_LABELS.present}
      </Badge>
    );
  }
  if (status === 'absent') {
    return (
      <Badge variant="danger">
        <XCircle className="h-3.5 w-3.5" />
        {ATTENDANCE_STATUS_LABELS.absent}
      </Badge>
    );
  }
  return <Badge variant="neutral">{ATTENDANCE_STATUS_LABELS.unmarked}</Badge>;
}

export function WaitlistStatusBadge({ status }: { status: WaitlistStatus }) {
  const variant =
    status === 'invited' || status === 'accepted'
      ? 'brand'
      : status === 'waiting'
        ? 'warning'
        : 'neutral';
  return <Badge variant={variant}>{WAITLIST_STATUS_LABELS[status]}</Badge>;
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  const variant =
    status === 'accepted'
      ? 'brand'
      : status === 'pending'
        ? 'warning'
        : status === 'declined'
          ? 'danger'
          : 'neutral';
  return <Badge variant={variant}>{INVITATION_STATUS_LABELS[status]}</Badge>;
}

export function HoursStatusBadge({ status }: { status: HoursStatus }) {
  if (status === 'confirmed') {
    return (
      <Badge variant="brand">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {HOURS_STATUS_LABELS[status]}
      </Badge>
    );
  }
  if (status === 'rejected') {
    return <Badge variant="danger">{HOURS_STATUS_LABELS[status]}</Badge>;
  }
  return <Badge variant="warning">{HOURS_STATUS_LABELS[status]}</Badge>;
}

export function SafeEventImage({
  src,
  category,
  alt,
  className,
}: {
  src: string;
  category: string;
  alt: string;
  className?: string;
}) {
  const fallback = getCategoryPhoto(category);
  const [imgSrc, setImgSrc] = useState(src || fallback);

  useEffect(() => {
    setImgSrc(src || fallback);
  }, [src, fallback]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      decoding="async"
      onError={() => {
        if (imgSrc !== fallback) {
          setImgSrc(fallback);
        } else if (imgSrc !== '/images/events/other.jpg') {
          setImgSrc('/images/events/other.jpg');
        }
      }}
      className={clsx('h-full w-full object-cover', className)}
    />
  );
}

export function LoadingState({ message = 'Загрузка данных...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <Loader2 className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" />
      <p className="text-base text-ink-muted">{message}</p>
    </div>
  );
}

/* ==================== SKELETON LOADERS ==================== */
export function EventCardSkeleton() {
  return (
    <div className="glass-surface overflow-hidden rounded-2xl border border-surface-border shadow-card">
      <div className="aspect-[16/10] w-full animate-pulse bg-slate-200/80 dark:bg-slate-800" />
      <div className="space-y-3 p-5">
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-4 w-3/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
        <div className="mt-4 flex justify-between border-t border-surface-border pt-3">
          <div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-4 w-20 animate-pulse rounded bg-brand-100 dark:bg-brand-900/50" />
        </div>
      </div>
    </div>
  );
}

export function OrgCardSkeleton() {
  return (
    <div className="glass-surface rounded-2xl border border-surface-border p-6 shadow-card">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 shrink-0 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-2">
          <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-5 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3.5 w-full animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
        <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export function EventDetailSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="aspect-[16/9] w-full animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="h-6 w-24 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="h-6 w-20 animate-pulse rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>
          <div className="h-9 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="h-40 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
      <div className="space-y-4">
        <div className="h-72 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
        <div className="h-36 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 animate-pulse rounded-2xl border border-surface-border bg-surface-muted"
          />
        ))}
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-20 animate-pulse rounded-2xl border border-surface-border bg-surface-muted"
          />
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Не удалось загрузить данные',
  message,
  onRetry,
  onBack,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  onBack?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-300/60 bg-rose-50/80 px-6 py-12 text-center backdrop-blur-sm dark:border-rose-500/30 dark:bg-rose-950/30">
      <AlertCircle className="h-10 w-10 text-rose-500" />
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {message && <p className="max-w-md text-sm text-ink-secondary">{message}</p>}
      <div className="mt-1 flex flex-wrap justify-center gap-2.5">
        {onBack && (
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Назад
          </Button>
        )}
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Повторить
          </Button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-surface flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-surface-border px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 shadow-card dark:bg-brand-500/15 dark:text-brand-300">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="max-w-md text-base text-ink-muted">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={clsx(
          'animate-modal-in max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-surface-border bg-white/95 p-5 shadow-2xl backdrop-blur-md sm:p-6 dark:bg-slate-900/95',
          maxWidth,
        )}
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-surface-border pb-3">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="btn-tactile rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-8 flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Назад
      </Button>
      <span className="px-3 text-sm font-medium text-ink-secondary">
        Страница {page} из {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Вперёд
      </Button>
    </div>
  );
}
