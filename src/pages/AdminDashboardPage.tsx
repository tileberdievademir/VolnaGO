import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  Flag,
  FolderKanban,
  MessageSquare,
  Shield,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type {
  AdminAuditLogDTO,
  CategoryDTO,
  PlatformStatsDTO,
  ReportDTO,
  ReviewDTO,
} from '@shared/types';
import {
  REPORT_STATUS_LABELS,
  ROLE_LABELS,
  type EventStatus,
  type ReportStatus,
  type UserRole,
  type VerificationStatus,
} from '@shared/constants';
import { formatDateTime } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  EventStatusBadge,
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
  reviews: ReviewDTO[];
  reports: ReportDTO[];
  categories: CategoryDTO[];
  auditLogs: AdminAuditLogDTO[];
}

type AdminTab =
  | 'stats'
  | 'organizations'
  | 'events'
  | 'users'
  | 'reports'
  | 'reviews'
  | 'categories'
  | 'audit';

const TABS: Array<{ key: AdminTab; label: string; icon: typeof Shield }> = [
  { key: 'stats', label: 'Статистика', icon: Shield },
  { key: 'organizations', label: 'Организации', icon: Building2 },
  { key: 'events', label: 'Мероприятия', icon: Calendar },
  { key: 'users', label: 'Пользователи', icon: Users },
  { key: 'reports', label: 'Жалобы', icon: Flag },
  { key: 'reviews', label: 'Отзывы', icon: MessageSquare },
  { key: 'categories', label: 'Категории', icon: FolderKanban },
  { key: 'audit', label: 'Журнал действий', icon: Activity },
];

export function AdminDashboardPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<AdminTab>('organizations');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        body: { verificationStatus: status, verificationNote: '' },
      });
      notify(`Статус организации обновлён: ${status}`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обновления организации', 'error');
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

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6">
        <p className="text-sm font-semibold text-brand-700">Администрирование VolunGo</p>
        <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">Административная панель</h1>
      </div>

      <div className="mb-6 flex max-w-full gap-1.5 overflow-x-auto pb-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
              tab === t.key
                ? 'bg-brand-600 text-white'
                : 'bg-surface-muted text-ink-secondary hover:bg-slate-200/70'
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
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
                <p className="text-xs text-ink-muted">Волонтёров</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.volunteersCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">Организаций</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.organizationsCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">Мероприятий</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-ink">
                  {data.stats.eventsCount}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-ink-muted">Подтверждённых часов</p>
                <p className="mt-1 font-display text-3xl font-extrabold text-brand-700">
                  {data.stats.confirmedHours}
                </p>
              </Card>
            </div>
          )}

          {tab === 'organizations' && (
            <div className="space-y-3">
              {data.organizations.map((org) => (
                <Card key={org.id} className="p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-ink">{org.name}</span>
                        <VerificationBadge status={org.verificationStatus} />
                      </div>
                      <p className="text-xs text-ink-muted">
                        {org.organizationType} • {org.city}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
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
                    </div>
                  </div>
                </Card>
              ))}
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
