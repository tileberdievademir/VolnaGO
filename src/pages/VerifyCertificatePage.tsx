import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { CertificateVerificationDTO } from '@shared/types';
import { formatDate, formatHours } from '@/lib/format';
import { Button, Card, HoursStatusBadge, Input } from '@/components/ui';

export function VerifyCertificatePage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState(routeCode || '');
  const [cert, setCert] = useState<CertificateVerificationDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkedCode, setCheckedCode] = useState<string | null>(null);

  const verify = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setCert(null);
    setCheckedCode(clean);
    try {
      const res = await apiRequest<{ certificate: CertificateVerificationDTO }>(
        `/api/certificates/verify/${encodeURIComponent(clean)}`,
      );
      setCert(res.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Подтверждение с таким кодом не найдено');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (routeCode) {
      setCodeInput(routeCode);
      void verify(routeCode);
    }
  }, [routeCode, verify]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeInput.trim().toUpperCase();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`, { replace: true });
    void verify(clean);
  };

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-100/80 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
          <ShieldCheck className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">
          Проверка подтверждения часов
        </h1>
        <p className="mt-2 text-base text-ink-muted">
          Введите уникальный код подтверждения VolnaGO, чтобы проверить подлинность записи о
          волонтёрском участии
        </p>
      </div>

      <Card className="mb-6 p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Код подтверждения"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="Например: VG-8K4M-9P2Q-7X3N"
              required
            />
          </div>
          <Button type="submit" loading={loading} className="shrink-0">
            <Search className="h-4 w-4" />
            Проверить
          </Button>
        </form>
      </Card>

      {/* Short 3-step explainer */}
      <Card className="mb-6 border-brand-200/70 bg-brand-50/60 p-5 dark:border-brand-400/25 dark:bg-brand-500/10 sm:p-6">
        <h2 className="mb-4 text-base font-bold text-ink">Как это работает?</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              num: '1',
              title: 'Волонтёр участвует в мероприятии',
              desc: 'Подаёт заявку на VolnaGO и помогает на акции организации.',
            },
            {
              num: '2',
              title: 'Организация отмечает явку и начисляет часы',
              desc: 'Координатор подтверждает фактическое участие и часы в кабинете организации.',
            },
            {
              num: '3',
              title: 'Выдаётся уникальный код вида VG-...',
              desc: 'Код появляется в разделе «Мои часы» и проверяется здесь для резюме, вуза или гранта.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="glass-surface rounded-xl border border-surface-border p-4"
            >
              <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 font-display text-sm font-extrabold text-white">
                {step.num}
              </div>
              <h3 className="text-sm font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{step.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {error && checkedCode && (
        <Card className="border-red-200 bg-red-50/70 p-6 dark:border-red-500/30 dark:bg-red-500/15">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <h2 className="text-lg font-bold text-red-900 dark:text-red-200">
                Подтверждение не найдено
              </h2>
              <p className="mt-1 text-sm text-red-800 dark:text-red-300">{error}</p>
              <p className="mt-2 text-xs text-red-700 dark:text-red-300/90">
                Проверьте правильность ввода кода: <span className="font-mono">{checkedCode}</span>
              </p>
            </div>
          </div>
        </Card>
      )}

      {cert && (
        <Card className="border-brand-300/80 p-6 shadow-card-hover dark:border-brand-400/35">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-6 w-6 text-brand-600" />
              <div>
                <h2 className="text-lg font-bold text-ink">
                  {cert.valid ? 'Подтверждение действительно' : 'Запись не подтверждена'}
                </h2>
                <p className="font-mono text-xs font-semibold text-brand-700">{cert.code}</p>
              </div>
            </div>
            <HoursStatusBadge status={cert.status} />
          </div>

          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-ink-muted">Волонтёр</dt>
              <dd className="mt-0.5 font-bold text-ink">{cert.volunteerDisplayName}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-ink-muted">
                <Clock className="h-3.5 w-3.5 text-brand-600" />
                Подтверждённые часы
              </dt>
              <dd className="mt-0.5 font-display text-lg font-extrabold text-brand-700">
                {formatHours(cert.hours)}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-ink-muted">
                <Building2 className="h-3.5 w-3.5 text-brand-600" />
                Организация
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-bold text-ink">
                <Link
                  to={`/organizations/${cert.organizationSlug}`}
                  className="hover:text-brand-700 hover:underline"
                >
                  {cert.organizationName}
                </Link>
                {cert.organizationVerified && (
                  <BadgeCheck className="h-4 w-4 text-brand-600" aria-label="Проверено" />
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Мероприятие</dt>
              <dd className="mt-0.5 font-bold text-ink">
                <Link
                  to={`/events/${cert.eventSlug}`}
                  className="hover:text-brand-700 hover:underline"
                >
                  {cert.eventTitle}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-ink-muted">
                <Calendar className="h-3.5 w-3.5 text-brand-600" />
                Дата участия
              </dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {formatDate(cert.participatedAt)} ({cert.eventCity})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Дата выдачи подтверждения</dt>
              <dd className="mt-0.5 font-semibold text-ink">{formatDate(cert.issuedAt)}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-4">
            <p className="text-xs text-ink-muted">
              В целях приватности личные контакты, email и адрес волонтёра не раскрываются.
            </p>
            <Link to={`/certificates/${cert.code}`}>
              <Button variant="outline" size="sm">
                <Printer className="h-4 w-4" />
                Открыть версию для печати
              </Button>
            </Link>
          </div>
        </Card>
      )}
    </div>
  );
}
