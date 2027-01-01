import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { EventCardDTO, PublicVolunteerDTO, VolunteerInvitationDTO } from '@shared/types';
import { CITIES, DEFAULT_CATEGORIES, getCategoryName } from '@shared/constants';
import { formatDate, formatHours } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  InvitationStatusBadge,
  Modal,
  Select,
  Textarea,
  inputBaseClass,
} from '@/components/ui';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || 'ВЛ';
}

export function OrgVolunteersSection({
  events,
  onCreateEventClick,
}: {
  events: EventCardDTO[];
  onCreateEventClick: () => void;
}) {
  const { notify } = useToast();
  const [subTab, setSubTab] = useState<'directory' | 'sent'>('directory');

  // Filters
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('all');
  const [direction, setDirection] = useState('all');
  const [sort, setSort] = useState<'hours_desc' | 'events_desc' | 'newest'>('hours_desc');

  const [volunteers, setVolunteers] = useState<PublicVolunteerDTO[]>([]);
  const [invitations, setInvitations] = useState<VolunteerInvitationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Invite modal state
  const [inviteTarget, setInviteTarget] = useState<PublicVolunteerDTO | null>(null);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const openPublishedEvents = useMemo(
    () =>
      events.filter(
        (e) =>
          e.status === 'published' &&
          e.spotsLeft > 0 &&
          new Date(e.endAt).getTime() > Date.now(),
      ),
    [events],
  );

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString({ search, city, direction, sort });
      const [volRes, invRes] = await Promise.all([
        apiRequest<{ volunteers: PublicVolunteerDTO[] }>(`/api/organization/volunteers${qs}`),
        apiRequest<{ invitations: VolunteerInvitationDTO[] }>('/api/organization/invitations'),
      ]);
      setVolunteers(volRes.volunteers);
      setInvitations(invRes.invitations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить базу волонтёров');
    } finally {
      setLoading(false);
    }
  }, [search, city, direction, sort]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const openInviteModal = (vol: PublicVolunteerDTO) => {
    setInviteError(null);
    setInviteTarget(vol);
    setInviteMessage('');
    const availableForVol = openPublishedEvents.filter(
      (ev) => !vol.invitedEventIds.includes(ev.id) && !vol.appliedEventIds.includes(ev.id),
    );
    setSelectedEventId(availableForVol[0]?.id || '');
  };

  const handleSendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget || !selectedEventId) return;
    setInviteError(null);
    setSendingInvite(true);
    try {
      await apiRequest('/api/organization/invitations', {
        method: 'POST',
        body: {
          volunteerUserId: inviteTarget.userId,
          eventId: selectedEventId,
          message: inviteMessage.trim(),
        },
      });
      notify(`Приглашение отправлено волонтёру ${inviteTarget.displayName}!`);
      setInviteTarget(null);
      await loadDirectory();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось отправить приглашение';
      setInviteError(msg);
      notify(msg, 'error');
    } finally {
      setSendingInvite(false);
    }
  };

  const handleCancelInvitation = async (invId: string) => {
    try {
      await apiRequest(`/api/organization/invitations/${invId}`, { method: 'DELETE' });
      notify('Приглашение отозвано', 'info');
      await loadDirectory();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось отозвать приглашение', 'error');
    }
  };

  const pendingSentCount = invitations.filter((i) => i.status === 'pending').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-ink">Волонтёры и приглашения</h2>
          <p className="text-sm text-ink-muted">
            Находите активных волонтёров по навыкам и направлениям и приглашайте их на свои
            мероприятия напрямую
          </p>
        </div>

        <div className="glass-surface inline-flex rounded-xl border border-surface-border p-1">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`btn-tactile flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold ${
              subTab === 'directory'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Users className="h-4 w-4" />
            База волонтёров ({volunteers.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sent')}
            className={`btn-tactile flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-semibold ${
              subTab === 'sent'
                ? 'bg-brand-600 text-white shadow-xs'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Send className="h-4 w-4" />
            Отправленные ({invitations.length})
            {pendingSentCount > 0 && (
              <span className="rounded-full bg-accent-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {pendingSentCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {subTab === 'directory' && (
        <>
          <Card className="p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="vol-dir-search" className="mb-1.5 block text-xs font-semibold text-ink-muted">
                  Поиск (имя, навыки, интересы)
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="vol-dir-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Фото, английский, имя..."
                    className={`${inputBaseClass} pl-9`}
                  />
                </div>
              </div>

              <Select label="Город" value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="all">Все города</option>
                {CITIES.filter((c) => c !== 'Онлайн').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>

              <Select
                label="Направление"
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
              >
                <option value="all">Все направления</option>
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </Select>

              <Select
                label="Сортировка"
                value={sort}
                onChange={(e) => setSort(e.target.value as 'hours_desc' | 'events_desc' | 'newest')}
              >
                <option value="hours_desc">Больше подтверждённых часов</option>
                <option value="events_desc">Больше мероприятий</option>
                <option value="newest">Сначала новые</option>
              </Select>
            </div>
          </Card>

          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={loadDirectory} />
          ) : volunteers.length === 0 ? (
            <EmptyState
              title="Волонтёры не найдены"
              description="Попробуйте изменить фильтры или очистить поисковый запрос."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {volunteers.map((vol) => {
                const alreadyInvitedCount = vol.invitedEventIds.length;
                const alreadyAppliedCount = vol.appliedEventIds.length;
                return (
                  <Card key={vol.userId} className="flex flex-col p-5">
                    <div className="flex items-start gap-3.5">
                      {vol.avatarUrl ? (
                        <img
                          src={vol.avatarUrl}
                          alt={vol.displayName}
                          className="h-14 w-14 shrink-0 rounded-2xl border border-surface-border object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 font-display text-lg font-extrabold text-white shadow-sm">
                          {getInitials(vol.displayName)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-bold text-ink">
                            {vol.displayName}
                          </h3>
                          {vol.isMinor && <Badge variant="neutral">до 18 лет</Badge>}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                          <MapPin className="h-3.5 w-3.5 text-brand-500" />
                          {vol.city}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold">
                          <span className="inline-flex items-center gap-1 text-brand-700 dark:text-brand-300">
                            <Clock className="h-3.5 w-3.5" />
                            {formatHours(vol.confirmedHours)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-ink-secondary">
                            <Award className="h-3.5 w-3.5 text-accent-500" />
                            Мероприятий: {vol.completedEvents}
                          </span>
                        </div>
                      </div>
                    </div>

                    {vol.bio && (
                      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
                        {vol.bio}
                      </p>
                    )}

                    {(vol.skills.length > 0 || vol.volunteerDirections.length > 0) && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {vol.volunteerDirections.slice(0, 3).map((d) => (
                          <Badge key={d} variant="brand">
                            {getCategoryName(d)}
                          </Badge>
                        ))}
                        {vol.skills.slice(0, 4).map((s) => (
                          <Badge key={s} variant="neutral">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {vol.sentInvitations && vol.sentInvitations.length > 0 && (
                      <div className="mt-3 space-y-1.5 rounded-xl bg-surface-muted/80 p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                          Отправленные приглашения
                        </p>
                        {vol.sentInvitations.slice(0, 2).map((inv) => (
                          <div
                            key={inv.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate font-medium text-ink">
                              «{inv.eventTitle}»
                            </span>
                            <InvitationStatusBadge status={inv.status} />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-4 mt-4">
                      <div className="text-xs text-ink-muted">
                        {alreadyAppliedCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-brand-700 dark:text-brand-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Участвует в ваших событиях ({alreadyAppliedCount})
                          </span>
                        ) : alreadyInvitedCount > 0 ? (
                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                            Отправлено приглашений: {alreadyInvitedCount}
                          </span>
                        ) : (
                          <span>Открыт к приглашениям</span>
                        )}
                      </div>

                      <Button size="sm" onClick={() => openInviteModal(vol)}>
                        <UserPlus className="h-4 w-4" />
                        Пригласить
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {subTab === 'sent' && (
        <>
          {loading ? (
            <DashboardSkeleton />
          ) : invitations.length === 0 ? (
            <EmptyState
              title="Отправленных приглашений пока нет"
              description="Выберите подходящего волонтёра в базе и нажмите «Пригласить» на одно из ваших открытых мероприятий."
              action={
                <Button size="sm" onClick={() => setSubTab('directory')}>
                  Открыть базу волонтёров
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {invitations.map((inv) => (
                <Card
                  key={inv.id}
                  className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{inv.volunteerName}</span>
                      <span className="text-xs text-ink-muted">({inv.volunteerCity})</span>
                      <InvitationStatusBadge status={inv.status} />
                    </div>
                    <Link
                      to={`/events/${inv.eventSlug}`}
                      className="block text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
                    >
                      {inv.eventTitle}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      Отправлено: {formatDate(inv.createdAt)} • Дата события:{' '}
                      {formatDate(inv.eventStartAt)}
                    </p>
                    {inv.message && (
                      <p className="text-xs text-ink-secondary">Сообщение: «{inv.message}»</p>
                    )}
                  </div>

                  {inv.status === 'pending' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCancelInvitation(inv.id)}
                    >
                      <X className="h-4 w-4" />
                      Отозвать
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Invite Modal */}
      <Modal
        open={Boolean(inviteTarget)}
        onClose={() => setInviteTarget(null)}
        title={`Пригласить волонтёра${inviteTarget ? `: ${inviteTarget.displayName}` : ''}`}
      >
        {inviteTarget && (
          <form onSubmit={handleSendInvitation} className="space-y-4">
            {inviteError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                {inviteError}
              </div>
            )}

            {openPublishedEvents.length === 0 ? (
              <div className="space-y-3 rounded-xl bg-surface-muted p-4 text-sm text-ink-secondary">
                <p>
                  У вашей организации пока нет опубликованных мероприятий со свободными местами.
                  Создайте мероприятие, чтобы приглашать на него волонтёров.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setInviteTarget(null);
                    onCreateEventClick();
                  }}
                >
                  Создать мероприятие
                </Button>
              </div>
            ) : openPublishedEvents.every(
                (ev) =>
                  inviteTarget.invitedEventIds.includes(ev.id) ||
                  inviteTarget.appliedEventIds.includes(ev.id),
              ) ? (
              <div className="space-y-3 rounded-xl bg-surface-muted p-4 text-sm text-ink-secondary">
                <p>
                  Волонтёр <strong>{inviteTarget.displayName}</strong> уже приглашён или участвует
                  во всех ваших текущих открытых мероприятиях.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setInviteTarget(null);
                      onCreateEventClick();
                    }}
                  >
                    Создать новое мероприятие
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setInviteTarget(null)}>
                    Закрыть
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink">
                    Выберите мероприятие для приглашения
                  </p>
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {openPublishedEvents.map((ev) => {
                      const alreadyIn =
                        inviteTarget.invitedEventIds.includes(ev.id) ||
                        inviteTarget.appliedEventIds.includes(ev.id);
                      const isSelected = selectedEventId === ev.id;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          disabled={alreadyIn}
                          onClick={() => setSelectedEventId(ev.id)}
                          className={`flex w-full items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                            alreadyIn
                              ? 'cursor-not-allowed border-surface-border bg-surface-muted/60 opacity-60'
                              : isSelected
                                ? 'border-brand-500 bg-brand-50/70 dark:border-brand-400 dark:bg-brand-500/20'
                                : 'glass-surface border-surface-border hover:border-brand-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-ink">{ev.title}</p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {formatDate(ev.startAt)} • {ev.city} • свободно мест: {ev.spotsLeft}
                            </p>
                          </div>
                          {alreadyIn ? (
                            <Badge variant="neutral" className="shrink-0">
                              Уже приглашён
                            </Badge>
                          ) : isSelected ? (
                            <Badge variant="brand" className="shrink-0">
                              Выбрано
                            </Badge>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Textarea
                  label="Личное сообщение волонтёру (необязательно)"
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  placeholder="Здравствуйте! Мы увидели ваши навыки и будем рады видеть вас в команде на этом мероприятии..."
                />

                <p className="text-xs text-ink-muted">
                  Волонтёр получит уведомление и сможет принять или отклонить приглашение в один
                  клик. Если он согласится, заявка сразу появится в списке одобренных участников.
                </p>

                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="outline" onClick={() => setInviteTarget(null)}>
                    Отмена
                  </Button>
                  <Button type="submit" loading={sendingInvite} disabled={!selectedEventId}>
                    <Send className="h-4 w-4" />
                    Отправить приглашение
                  </Button>
                </div>
              </>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}
