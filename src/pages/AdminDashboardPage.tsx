import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Award,
  BadgeCheck,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Flag,
  FolderKanban,
  Globe,
  Mail,
  MessageSquare,
  Phone,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatDateTime, formatHours, pluralizeRu } from '@/lib/format';
import { useToast } from '@/context/ToastContext';
import type {
  AdminAuditLogDTO,
  AdminVolunteerHourDTO,
  CategoryDTO,
  PlatformStatsDTO,
  ReportDTO,
  ReviewDTO,
} from '@shared/types';
import {
  REPORT_STATUS_LABELS,
  ROLE_LABELS,
  type EventStatus,
  type HoursStatus,
  type ReportStatus,
  type UserRole,
  type VerificationStatus,
} from '@shared/constants';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  EventStatusBadge,
  HoursStatusBadge,
  Input,
  VerificationBadge,
} from '@/components/ui';

interface AdminOverviewData {
  stats: PlatformStatsDTO;
  users: Array<{
    id: string;
    email: string;
    role: UserRole;
    name: string;
    isBlocked: boolean;
    blockedReason: string | null;
    isDemo: boolean;
    createdAt: string;
  }>;
  organizations: Array<{
    id: string;
    name: string;
    slug: string;
    city: string;
    organizationType: string;
    description?: string;
    mission?: string;
    website?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    verificationStatus: VerificationStatus;
    verificationNote: string | null;
    isDemo: boolean;
    createdAt: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    slug: string;
    organizationName: string;
    category: string;
    city: string;
    startAt: string;
    status: EventStatus;
    isDemo: boolean;
  }>;
  hours: AdminVolunteerHourDTO[];
  reviews: ReviewDTO[];
  reports: ReportDTO[];
  categories: CategoryDTO[];
  founderSecurity?: {
    hasCustomAccessKey: boolean;
    hasPinnedFounderEmail: boolean;
  };
  auditLogs: AdminAuditLogDTO[];
}

type AdminTab =
  | 'stats'
  | 'organizations'
  | 'events'
  | 'hours'
  | 'users'
  | 'reports'
  | 'reviews'
  | 'categories'
  | 'audit';

const TABS: Array<{ key: AdminTab; label: string; icon: typeof Shield }> = [
  { key: 'stats', label: 'Статистика', icon: Shield },
  { key: 'organizations', label: 'Организации', icon: Building2 },
  { key: 'events', label: 'Мероприятия', icon: Calendar },
  { key: 'hours', label: 'Часы и коды', icon: Award },
  { key: 'users', label: 'Пользователи', icon: Users },
  { key: 'reports', label: 'Жалобы', icon: Flag },
  { key: 'reviews', label: 'Отзывы', icon: MessageSquare },
  { key: 'categories', label: 'Категории', icon: FolderKanban },
  { key: 'audit', label: 'Журнал действий', icon: Activity },
];

export function AdminDashboardPage() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab') as AdminTab | null;
  const [tab, setTabState] = useState<AdminTab>(
    requestedTab && TABS.some((t) => t.key === requestedTab) ? requestedTab : 'organizations',
  );
  const [orgFilter, setOrgFilter] = useState<'all' | VerificationStatus>('all');
  const [orgNotes, setOrgNotes] = useState<Record<string, string>>({});
  const [hoursFilter, setHoursFilter] = useState<'all' | HoursStatus>('all');
  const [hoursSearch, setHoursSearch] = useState('');
  const [hoursNotes, setHoursNotes] = useState<Record<string, string>>({});
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setTab = useCallback(
    (next: AdminTab) => {
      setTabState(next);
      setSearchParams(next === 'organizations' ? {} : { tab: next }, { replace: true });
    },
    [setSearchParams],
  );

  // New category form
  const [catSlug, setCatSlug] = useState('');
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<AdminOverviewData>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Нет доступа к админ-панели');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const verifyOrg = async (orgId: string, status: VerificationStatus) => {
    try {
      await apiRequest(`/api/admin/organizations/${orgId}/verify`, {
        method: 'POST',
        body: { verificationStatus: status, verificationNote: (orgNotes[orgId] || '').trim() },
      });
      notify(
        status === 'verified'
          ? 'Организация подтверждена! Теперь на ней отображается бейдж «Проверено».'
          : 'Организация отклонена',
      );
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обновления организации', 'error');
    }
  };

  const deleteOrg = async (orgId: string, orgName: string) => {
    if (!window.confirm(`Удалить организацию «${orgName}» и все её мероприятия безвозвратно?`)) {
      return;
    }
    try {
      await apiRequest(`/api/admin/organizations/${orgId}`, { method: 'DELETE' });
      notify(`Организация «${orgName}» удалена`, 'info');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка удаления организации', 'error');
    }
  };

  const moderateEvent = async (eventId: string, status: EventStatus) => {
    try {
      await apiRequest(`/api/admin/events/${eventId}/moderate`, {
        method: 'POST',
        body: { status, reason: '' },
      });
      notify('Статус мероприятия обновлён');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка модерации мероприятия', 'error');
    }
  };

  const toggleBlockUser = async (userId: string, nextBlocked: boolean) => {
    try {
      await apiRequest(`/api/admin/users/${userId}/block`, {
        method: 'POST',
        body: {
          isBlocked: nextBlocked,
          blockedReason: nextBlocked ? 'Блокировка администратором платформы' : '',
        },
      });
      notify(nextBlocked ? 'Пользователь заблокирован' : 'Пользователь разблокирован', 'info');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка изменения статуса пользователя', 'error');
    }
  };

  const moderateHours = async (
    hoursId: string,
    status: 'confirmed' | 'rejected',
    volunteerName: string,
  ) => {
    if (
      status === 'rejected' &&
      !window.confirm(
        `Аннулировать подтверждённые часы для «${volunteerName}»? Код VG-... перестанет действовать на /verify, а часы исчезнут из рейтинга.`,
      )
    ) {
      return;
    }
    try {
      const note = (hoursNotes[hoursId] || '').trim();
      await apiRequest(`/api/admin/hours/${hoursId}/moderate`, {
        method: 'POST',
        body: { status, note },
      });
      notify(
        status === 'rejected'
          ? 'Начисление часов аннулировано, рейтинг пересчитан'
          : 'Подтверждение часов восстановлено',
      );
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обновления статуса часов', 'error');
    }
  };

  const moderateReview = async (reviewId: string, moderationStatus: 'approved' | 'hidden') => {
    try {
      await apiRequest(`/api/admin/reviews/${reviewId}/moderate`, {
        method: 'POST',
        body: { moderationStatus },
      });
      notify('Статус отзыва обновлён');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка модерации отзыва', 'error');
    }
  };

  const resolveReport = async (reportId: string, status: ReportStatus) => {
    try {
      await apiRequest(`/api/admin/reports/${reportId}/resolve`, {
        method: 'POST',
        body: { status, resolutionNote: 'Рассмотрено администратором' },
      });
      notify('Статус жалобы обновлён');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обработки жалобы', 'error');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCat(true);
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: { slug: catSlug, name: catName, description: catDesc, icon: 'sparkles', isActive: true },
      });
      notify('Категория сохранена');
      setCatSlug('');
      setCatName('');
      setCatDesc('');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка сохранения категории', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const pendingOrgsCount =
    data?.organizations.filter((o) => o.verificationStatus === 'pending').length ?? 0;
  const openReportsCount =
    data?.reports.filter((r) => r.status === 'open' || r.status === 'in_review').length ?? 0;
  const filteredOrgs = (data?.organizations || []).filter((o) =>
    orgFilter === 'all' ? true : o.verificationStatus === orgFilter,
  );
  const allHours = data?.hours || [];
  const filteredHours = allHours.filter((h) => {
    if (hoursFilter !== 'all' && h.status !== hoursFilter) return false;
    const q = hoursSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (h.certificateCode || '').toLowerCase().includes(q) ||
      h.volunteerName.toLowerCase().includes(q) ||
      h.volunteerEmail.toLowerCase().includes(q) ||
      h.organizationName.toLowerCase().includes(q) ||
      h.eventTitle.toLowerCase().includes(q)
    );
  });

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-accent-400/50 bg-accent-50/90 px-3 py-1 text-xs font-bold text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/20 dark:text-amber-200">
            <Crown className="h-3.5 w-3.5" />
            Эксклюзивный доступ владельца
          </div>
          <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">
            Кабинет создателя VolnaGO
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Верификация организаций, модерация платформы и журнал всех действий
          </p>
        </div>

        {data?.founderSecurity && (
          <div className="glass-surface inline-flex items-center gap-2 rounded-xl border border-surface-border px-3.5 py-2 text-xs font-semibold text-ink-secondary">
            <ShieldCheck
              className={`h-4 w-4 ${
                data.founderSecurity.hasCustomAccessKey ? 'text-brand-600' : 'text-amber-500'
              }`}
            />
            <span>
              {data.founderSecurity.hasCustomAccessKey
                ? 'Ключ FOUNDER_ACCESS_KEY активен'
                : 'Локальный ключ (задайте FOUNDER_ACCESS_KEY на Vercel)'}
            </span>
          </div>
        )}
      </div>

      <div className="mb-6 flex max-w-full gap-1.5 overflow-x-auto pb-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`btn-tactile flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              tab === t.key
                ? 'bg-brand-600 text-white shadow-btn-brand'
                : 'glass-surface border border-surface-border text-ink-secondary hover:text-ink'
            }`}
          >
            <t.icon className="h-4 w-4" />
            <span>{t.label}</span>
            {t.key === 'organizations' && pendingOrgsCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  tab === t.key ? 'bg-white text-brand-700' : 'bg-accent-500 text-white'
                }`}
              >
                {pendingOrgsCount}
              </span>
            )}
            {t.key === 'reports' && openReportsCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  tab === t.key ? 'bg-white text-brand-700' : 'bg-red-500 text-white'
                }`}
              >
                {openReportsCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error || !data ? (
        <ErrorState message={error || 'Не удалось загрузить данные'} onRetry={load} />
      ) : (
        <>
          {tab === 'stats' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="p-5">
                <p className="text-xs text-ink-muted">
                  {pluralizeRu(data.stats.volunteersCount, 'Волонтёр', 'Волонтёра', 'Волонтёров')}
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.volunteersCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">
                  {pluralizeRu(
                    data.stats.organizationsCount,
                    'Организация',
                    'Организации',
                    'Организаций',
                  )}
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.organizationsCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">
                  {pluralizeRu(data.stats.eventsCount, 'Мероприятие', 'Мероприятия', 'Мероприятий')}
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.eventsCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">
                  {pluralizeRu(
                    data.stats.confirmedHours,
                    'Подтверждённый час',
                    'Подтверждённых часа',
                    'Подтверждённых часов',
                  )}
                </p>
                <p className="mt-1 font-display text-3xl font-extrabold text-brand-700">
                  {data.stats.confirmedHours}
                </p>
              </Card>
            </div>
          )}

          {tab === 'organizations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'all', label: `Все (${data.organizations.length})` },
                    { key: 'pending', label: `Ждут проверки (${pendingOrgsCount})` },
                    {
                      key: 'verified',
                      label: `Проверенные (${data.organizations.filter((o) => o.verificationStatus === 'verified').length})`,
                    },
                    {
                      key: 'rejected',
                      label: `Отклонённые (${data.organizations.filter((o) => o.verificationStatus === 'rejected').length})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setOrgFilter(f.key)}
                    className={`btn-tactile min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold ${
                      orgFilter === f.key
                        ? 'border-brand-500 bg-brand-600 text-white'
                        : 'glass-surface border-surface-border text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredOrgs.length === 0 ? (
                <EmptyState
                  title="Организаций в этом списке нет"
                  description="Все заявки в выбранном статусе обработаны."
                />
              ) : (
                <div className="space-y-3">
                  {filteredOrgs.map((org) => (
                    <Card key={org.id} className="space-y-4 p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/organizations/${org.slug}`}
                              className="inline-flex items-center gap-1.5 text-lg font-bold text-ink hover:text-brand-600 dark:hover:text-brand-300"
                            >
                              {org.name}
                              <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                            </Link>
                            <VerificationBadge status={org.verificationStatus} />
                          </div>
                          <p className="text-xs text-ink-muted">
                            {org.organizationType} • {org.city} • Регистрация:{' '}
                            {formatDateTime(org.createdAt)}
                          </p>
                          {org.description && (
                            <p className="max-w-2xl text-sm text-ink-secondary">
                              {org.description}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-ink-secondary">
                            {org.contactEmail && (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="h-3.5 w-3.5 text-brand-500" />
                                {org.contactEmail}
                              </span>
                            )}
                            {org.contactPhone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3.5 w-3.5 text-brand-500" />
                                {org.contactPhone}
                              </span>
                            )}
                            {org.website && (
                              <a
                                href={org.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline dark:text-brand-300"
                              >
                                <Globe className="h-3.5 w-3.5" />
                                Сайт
                              </a>
                            )}
                          </div>
                          {org.verificationNote && (
                            <p className="text-xs font-medium text-ink-muted">
                              Комментарий проверки: {org.verificationNote}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                          {org.verificationStatus !== 'verified' && (
                            <Button size="sm" onClick={() => verifyOrg(org.id, 'verified')}>
                              <CheckCircle2 className="h-4 w-4" />
                              Подтвердить
                            </Button>
                          )}
                          {org.verificationStatus !== 'rejected' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => verifyOrg(org.id, 'rejected')}
                            >
                              <XCircle className="h-4 w-4" />
                              Отклонить
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-500/15"
                            onClick={() => deleteOrg(org.id, org.name)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Удалить
                          </Button>
                        </div>
                      </div>

                      <div className="border-t border-surface-border pt-3">
                        <input
                          type="text"
                          value={orgNotes[org.id] ?? org.verificationNote ?? ''}
                          onChange={(e) =>
                            setOrgNotes((prev) => ({ ...prev, [org.id]: e.target.value }))
                          }
                          placeholder="Комментарий создателя (необязательно, например: проверено по документам НКО)..."
                          className="h-10 w-full rounded-xl border border-surface-border bg-white/80 px-3 text-xs text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none dark:bg-slate-900/75"
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'events' && (
            <div className="space-y-3">
              {data.events.map((ev) => (
                <Card key={ev.id} className="p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-ink">{ev.title}</span>
                        <EventStatusBadge status={ev.status} />
                      </div>
                      <p className="text-xs text-ink-muted">
                        {ev.organizationName} • {ev.city} • {formatDateTime(ev.startAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ev.status !== 'published' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => moderateEvent(ev.id, 'published')}
                        >
                          Опубликовать
                        </Button>
                      )}
                      {ev.status !== 'moderated_hidden' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => moderateEvent(ev.id, 'moderated_hidden')}
                        >
                          Скрыть
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {tab === 'hours' && (
            <div className="space-y-4">
              <Card className="p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      type="search"
                      value={hoursSearch}
                      onChange={(e) => setHoursSearch(e.target.value)}
                      placeholder="Поиск по коду VG-..., волонтёру, организации или мероприятию..."
                      className="h-11 w-full rounded-xl border border-surface-border bg-white/85 pl-10 pr-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none dark:bg-slate-900/75"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { key: 'all', label: `Все (${allHours.length})` },
                        {
                          key: 'confirmed',
                          label: `Подтверждены (${allHours.filter((h) => h.status === 'confirmed').length})`,
                        },
                        {
                          key: 'rejected',
                          label: `Аннулированы (${allHours.filter((h) => h.status === 'rejected').length})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setHoursFilter(f.key)}
                        className={`btn-tactile min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold ${
                          hoursFilter === f.key
                            ? 'border-brand-500 bg-brand-600 text-white shadow-xs'
                            : 'glass-surface border-surface-border text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </Card>

              {filteredHours.length === 0 ? (
                <EmptyState
                  title="Записей о волонтёрских часах пока нет"
                  description="Как только организации начнут подтверждать участие волонтёров, здесь появятся все выданные коды VG-... с возможностью проверки и аннулирования."
                />
              ) : (
                <div className="space-y-3">
                  {filteredHours.map((h) => (
                    <Card key={h.id} className="space-y-3 p-5">
                      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-start">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-ink">{h.volunteerName}</span>
                            <span className="text-xs text-ink-muted">({h.volunteerEmail})</span>
                            <HoursStatusBadge status={h.status} />
                            <Badge variant="brand">
                              <Clock className="h-3.5 w-3.5" />
                              {formatHours(h.hours)}
                            </Badge>
                          </div>

                          <p className="text-sm text-ink-secondary">
                            Мероприятие:{' '}
                            <Link
                              to={`/events/${h.eventSlug}`}
                              className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
                            >
                              {h.eventTitle}
                            </Link>
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-brand-600" />
                              {h.organizationName}
                              {h.organizationVerified && (
                                <BadgeCheck
                                  className="h-3.5 w-3.5 text-brand-600"
                                  aria-label="Организация проверена"
                                />
                              )}
                            </span>
                            <span>Создано: {formatDateTime(h.createdAt)}</span>
                            {h.confirmedAt && (
                              <span>Подтверждено: {formatDateTime(h.confirmedAt)}</span>
                            )}
                          </div>

                          {h.certificateCode && (
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                              <span className="rounded-lg bg-surface-muted px-2.5 py-1 font-mono font-bold text-brand-800 dark:text-brand-200">
                                {h.certificateCode}
                              </span>
                              <Link
                                to={`/verify/${h.certificateCode}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline dark:text-brand-300"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Проверить на /verify
                              </Link>
                              <Link
                                to={`/certificates/${h.certificateCode}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 font-semibold text-ink-secondary hover:text-ink hover:underline"
                              >
                                Открыть сертификат
                              </Link>
                            </div>
                          )}

                          {h.note && (
                            <p className="text-xs italic text-ink-muted">Комментарий: {h.note}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {h.status === 'confirmed' ? (
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={() => moderateHours(h.id, 'rejected', h.volunteerName)}
                            >
                              <XCircle className="h-4 w-4" />
                              Аннулировать
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => moderateHours(h.id, 'confirmed', h.volunteerName)}
                            >
                              <RotateCcw className="h-4 w-4" />
                              Восстановить
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="border-t border-surface-border pt-3">
                        <input
                          type="text"
                          value={hoursNotes[h.id] ?? ''}
                          onChange={(e) =>
                            setHoursNotes((prev) => ({ ...prev, [h.id]: e.target.value }))
                          }
                          placeholder="Причина аннулирования или восстановления (увидит волонтёр и организация)..."
                          className="h-10 w-full rounded-xl border border-surface-border bg-white/80 px-3 text-xs text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none dark:bg-slate-900/75"
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="space-y-3">
              {data.users.map((u) => (
                <Card key={u.id} className="p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-ink">{u.name}</span>
                        <Badge variant="neutral">{ROLE_LABELS[u.role]}</Badge>
                        {u.isBlocked && <Badge variant="danger">Заблокирован</Badge>}
                      </div>
                      <p className="text-xs text-ink-muted">{u.email}</p>
                    </div>
                    {u.role !== 'admin' && (
                      <Button
                        size="sm"
                        variant={u.isBlocked ? 'secondary' : 'danger'}
                        onClick={() => toggleBlockUser(u.id, !u.isBlocked)}
                      >
                        <Ban className="h-4 w-4" />
                        {u.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {data.reports.length === 0 ? (
                <EmptyState
                  title="Жалоб нет"
                  description="Новые обращения пользователей появятся в этом разделе."
                />
              ) : (
                data.reports.map((rep) => (
                  <Card key={rep.id} className="p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={rep.status === 'open' ? 'danger' : 'neutral'}>
                            {REPORT_STATUS_LABELS[rep.status]}
                          </Badge>
                          <span className="font-bold text-ink">{rep.reason}</span>
                        </div>
                        <p className="text-sm text-ink-secondary">{rep.details || 'Без описания'}</p>
                        <p className="text-xs text-ink-muted">
                          Объект: {rep.targetType} ({rep.targetId}) • От: {rep.reporterEmail}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => resolveReport(rep.id, 'resolved')}
                        >
                          Решить
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resolveReport(rep.id, 'dismissed')}
                        >
                          Отклонить
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'reviews' && (
            <div className="space-y-3">
              {data.reviews.length === 0 ? (
                <EmptyState
                  title="Отзывов пока нет"
                  description="Когда участники оставят отзывы о мероприятиях, вы сможете модерировать их здесь."
                />
              ) : (
                data.reviews.map((rev) => (
                  <Card key={rev.id} className="p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-ink">{rev.authorName}</span>
                          <Badge variant="brand">★ {rev.rating}</Badge>
                          <Badge
                            variant={rev.moderationStatus === 'approved' ? 'brand' : 'danger'}
                          >
                            {rev.moderationStatus}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-ink-secondary">{rev.comment}</p>
                        <p className="text-xs text-ink-muted">
                          {rev.organizationName} • {rev.eventTitle}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {rev.moderationStatus !== 'approved' && (
                          <Button
                            size="sm"
                            onClick={() => moderateReview(rev.id, 'approved')}
                          >
                            Одобрить
                          </Button>
                        )}
                        {rev.moderationStatus !== 'hidden' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => moderateReview(rev.id, 'hidden')}
                          >
                            Скрыть
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <Card className="p-6">
                <h2 className="mb-4 text-lg font-bold text-ink">Добавить или обновить категорию</h2>
                <form onSubmit={handleSaveCategory} className="grid gap-3 sm:grid-cols-3">
                  <Input
                    label="Slug (латиницей)"
                    required
                    value={catSlug}
                    onChange={(e) => setCatSlug(e.target.value)}
                    placeholder="youth-tech"
                  />
                  <Input
                    label="Название"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="IT и технологии"
                  />
                  <Input
                    label="Описание"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Краткое описание"
                  />
                  <div className="sm:col-span-3">
                    <Button type="submit" size="sm" loading={savingCat}>
                      Сохранить категорию
                    </Button>
                  </div>
                </form>
              </Card>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.categories.map((c) => (
                  <Card key={c.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-ink">{c.name}</span>
                      <Badge variant="neutral">{c.slug}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{c.description}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="space-y-3">
              {data.auditLogs.length === 0 ? (
                <EmptyState
                  title="Журнал пока пуст"
                  description="Все административные действия автоматически записываются в этот журнал."
                />
              ) : (
                data.auditLogs.map((log) => (
                  <Card key={log.id} className="p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-ink">
                        {log.action} ({log.entityType})
                      </span>
                      <span className="text-xs text-ink-muted">{formatDateTime(log.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Администратор: {log.adminEmail || 'система'} • ID: {log.entityId || '—'}
                    </p>
                  </Card>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
