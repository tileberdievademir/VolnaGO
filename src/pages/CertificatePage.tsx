import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { CertificateVerificationDTO } from '@shared/types';
import { formatDate, formatHours } from '@/lib/format';
import { Button, Card, ErrorState, EventDetailSkeleton, HoursStatusBadge } from '@/components/ui';

export function CertificatePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const [cert, setCert] = useState<CertificateVerificationDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!code) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ certificate: CertificateVerificationDTO }>(
        `/api/certificates/verify/${encodeURIComponent(code)}`,
      );
      setCert(res.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Подтверждение не найдено');
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="container-page max-w-3xl py-10">
        <EventDetailSkeleton />
      </div>
    );
  }

  if (error || !cert) {
    return (
      <div className="container-page max-w-3xl py-12">
        <ErrorState
          title="Подтверждение не найдено"
          message={error || 'Проверьте корректность кода подтверждения.'}
          onRetry={load}
          onBack={() => navigate('/verify')}
        />
      </div>
    );
  }

  const verifyUrl = `${window.location.origin}/verify/${cert.code}`;

  return (
    <div className="container-page max-w-4xl py-8 sm:py-12">
      {/* Screen-only action bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard/volunteer?tab=hours"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-brand-700"
        >
          <ArrowLeft className="h-4 w-4" />
          К волонтёрским часам
        </Link>

        <div className="flex flex-wrap gap-2">
          <Link to={`/verify/${cert.code}`}>
            <Button variant="outline" size="sm">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              Страница проверки
            </Button>
          </Link>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Распечатать подтверждение
          </Button>
        </div>
      </div>

      {/* Printable Official VolnaGO Confirmation Document */}
      <Card className="print-certificate-sheet relative overflow-hidden border-2 border-brand-200 bg-white p-6 shadow-card-hover dark:border-brand-500/35 dark:bg-slate-900/95 print:!border-brand-200 print:!bg-white print:!text-slate-900 sm:p-12">
        {/* Decorative top botanical sage-champagne accent strip */}
        <div className="absolute left-0 right-0 top-0 h-2 bg-gradient-to-r from-brand-700 via-brand-500 to-accent-400" />

        <div className="flex flex-col justify-between gap-4 border-b border-surface-border pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="VolnaGO" className="h-12 w-12 rounded-xl" />
            <div>
              <div className="font-display text-2xl font-extrabold text-ink">
                Volna<span className="text-brand-600">GO</span>
              </div>
              <p className="text-xs font-medium text-ink-muted">
                Платформа учёта волонтёрского участия • Кыргызстан
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Код подтверждения
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tracking-wider text-brand-800">
              {cert.code}
            </p>
            <div className="mt-1.5">
              <HoursStatusBadge status={cert.status} />
            </div>
          </div>
        </div>

        <div className="py-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-700">
            Электронное подтверждение участия
          </p>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-4xl">
            Карточка подтверждения волонтёрских часов
          </h1>
          <p className="mt-4 text-base text-ink-secondary">Настоящим подтверждается, что</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-brand-800 sm:text-3xl">
            {cert.volunteerDisplayName}
          </p>
          <p className="mt-3 text-base text-ink-secondary">
            принял(а) участие в волонтёрском мероприятии
          </p>
          <p className="mx-auto mt-2 max-w-2xl text-xl font-bold text-ink">
            «{cert.eventTitle}»
          </p>
        </div>

        <div className="grid gap-4 rounded-2xl border border-brand-100 bg-brand-50/40 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-brand-600" />
              Подтверждено часов
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-brand-700">
              {formatHours(cert.hours)}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-brand-600" />
              Дата участия
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{formatDate(cert.participatedAt)}</p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <Building2 className="h-3.5 w-3.5 text-brand-600" />
              Организация
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm font-bold text-ink">
              <span>{cert.organizationName}</span>
              {cert.organizationVerified && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-brand-600" />
              )}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
              Дата выдачи
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{formatDate(cert.issuedAt)}</p>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-surface-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-end">
          <div className="max-w-lg space-y-1">
            <p className="font-semibold text-ink-secondary">Проверка подлинности записи</p>
            <p>
              Подлинность данного подтверждения можно проверить онлайн по коду{' '}
              <span className="font-mono font-semibold text-ink">{cert.code}</span> на странице{' '}
              <span className="break-all text-brand-700">{verifyUrl}</span>.
            </p>
            <p className="pt-1 text-[11px]">
              Документ сформирован автоматически на платформе VolnaGO на основании подтверждения
              участия организацией и не является нотариально удостоверенным юридическим актом.
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-center">
            <ShieldCheck className="mx-auto h-6 w-6 text-brand-700" />
            <p className="mt-1 font-bold text-brand-900">
              {cert.valid ? 'Запись подтверждена' : 'Не подтверждена'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
