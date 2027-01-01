import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  Mail,
  Printer,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { ImageUploadField } from '@/components/ImageUploadField';
import { EventCard } from '@/components/EventCard';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type {
  ApplicationDTO,
  EventCardDTO,
  PaginatedResponse,
  VolunteerHourDTO,
  VolunteerInvitationDTO,
  WaitlistEntryDTO,
} from '@shared/types';
import {
  APPLICATION_STATUS_LABELS,
  CITIES,
  DEFAULT_CATEGORIES,
  PARTICIPANT_CHECKLIST_ITEMS,
  POPULAR_VOLUNTEER_SKILLS,
  type ApplicationStatus,
} from '@shared/constants';
import { formatDate, formatDateTime, formatHours, formatTimeRange } from '@/lib/format';
import { downloadEventIcs } from '@/lib/calendar';
import {
  ApplicationStatusBadge,
  AttendanceStatusBadge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  HoursStatusBadge,
  Input,
  InvitationStatusBadge,
  Select,
  Textarea,
  WaitlistStatusBadge,
} from '@/components/ui';

type TabKey =
  | 'overview'
  | 'profile'
  | 'invitations'
  | 'applications'
  | 'events'
  | 'hours'
  | 'history'
  | 'privacy'
  | 'account';

const TABS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { key: 'profile', label: 'Мой профиль', icon: User },
  { key: 'invitations', label: 'Приглашения', icon: Mail },
  { key: 'applications', label: 'Мои заявки', icon: FileText },
  { key: 'events', label: 'Мои мероприятия', icon: Calendar },
  { key: 'hours', label: 'Мои часы', icon: Clock },
  { key: 'history', label: 'История участия', icon: History },
  { key: 'privacy', label: 'Приватность', icon: Shield },
  { key: 'account', label: 'Аккаунт', icon: Settings },
];

export function VolunteerDashboardPage() {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'overview';
  const [activeTab, setActiveTab] = useState<TabKey>(
    TABS.some((t) => t.key === initialTab) ? initialTab : 'overview',
  );

  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntryDTO[]>([]);
  const [invitations, setInvitations] = useState<VolunteerInvitationDTO[]>([]);
  const [hours, setHours] = useState<VolunteerHourDTO[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<EventCardDTO[]>([]);
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | ApplicationStatus>('all');

  const vp = user?.volunteerProfile;
  const [displayName, setDisplayName] = useState(vp?.displayName || '');
  const [city, setCity] = useState(vp?.city || 'Бишкек');
  const [bio, setBio] = useState(vp?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(vp?.avatarUrl || '');
  const [interestsText, setInterestsText] = useState((vp?.interests || []).join(', '));
  const [skillsText, setSkillsText] = useState((vp?.skills || []).join(', '));
  const [directions, setDirections] = useState<string[]>(vp?.volunteerDirections || []);

  const [isPublic, setIsPublic] = useState(vp?.isPublic ?? true);
  const [showInRating, setShowInRating] = useState(vp?.showInRating ?? true);
  const [isMinor, setIsMinor] = useState(vp?.isMinor ?? false);
  const [parentalConsentConfirmed, setParentalConsentConfirmed] = useState(
    vp?.parentalConsentConfirmed ?? false,
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [privacyError, setPrivacyError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!vp) return;
    setDisplayName(vp.displayName);
    setCity(vp.city);
    setBio(vp.bio);
    setAvatarUrl(vp.avatarUrl || '');
    setInterestsText(vp.interests.join(', '));
    setSkillsText(vp.skills.join(', '));
    setDirections(vp.volunteerDirections);
    setIsPublic(vp.isPublic);
    setShowInRating(vp.showInRating);
    setIsMinor(vp.isMinor);
    setParentalConsentConfirmed(vp.parentalConsentConfirmed);
  }, [vp]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [appsRes, hrsRes, waitRes, invRes, recRes] = await Promise.all([
        apiRequest<{ applications: ApplicationDTO[] }>('/api/volunteer/applications'),
        apiRequest<{ hours: VolunteerHourDTO[] }>('/api/volunteer/hours'),
        apiRequest<{ waitlist: WaitlistEntryDTO[] }>('/api/volunteer/waitlist'),
        apiRequest<{ invitations: VolunteerInvitationDTO[] }>('/api/volunteer/invitations').catch(() => ({
          invitations: [] as VolunteerInvitationDTO[],
        })),
        apiRequest<PaginatedResponse<EventCardDTO>>(
          '/api/events?status=published&onlyAvailable=true&pageSize=12',
        ).catch(() => ({ items: [] as EventCardDTO[], total: 0, page: 1, pageSize: 12, totalPages: 1 })),
      ]);
      setApplications(appsRes.applications);
      setHours(hrsRes.hours);
      setWaitlist(waitRes.waitlist);
      setInvitations(invRes.invitations);
      setRecommendedEvents(recRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить кабинет');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
  };

  const confirmedHoursTotal = useMemo(
    () => hours.filter((h) => h.status === 'confirmed').reduce((s, h) => s + h.hours, 0),
    [hours],
  );
  const completedApps = useMemo(
    () => applications.filter((a) => a.status === 'completed' || a.attendanceStatus === 'present'),
    [applications],
  );
  const upcomingAcceptedApps = useMemo(
    () =>
      applications.filter(
        (a) =>
          a.status === 'accepted' &&
          a.eventStatus === 'published' &&
          new Date(a.eventEndAt).getTime() >= Date.now(),
      ),
    [applications],
  );
  const activeAppsCount = useMemo(
    () => applications.filter((a) => a.status === 'pending' || a.status === 'accepted').length,
    [applications],
  );

  const filteredApplications = useMemo(
    () =>
      appStatusFilter === 'all'
        ? applications
        : applications.filter((a) => a.status === appStatusFilter),
    [applications, appStatusFilter],
  );

  const activeWaitlist = useMemo(
    () => waitlist.filter((w) => w.status === 'waiting' || w.status === 'invited'),
    [waitlist],
  );
  const pendingInvitations = useMemo(
    () => invitations.filter((i) => i.status === 'pending'),
    [invitations],
  );

  const handleRespondInvitation = async (invitationId: string, accept: boolean) => {
    setRespondingInviteId(invitationId);
    try {
      await apiRequest(`/api/volunteer/invitations/${invitationId}/respond`, {
        method: 'POST',
        body: { accept },
      });
      notify(
        accept
          ? 'Приглашение принято! Вы добавлены в одобренные участники мероприятия.'
          : 'Приглашение отклонено',
        accept ? 'success' : 'info',
      );
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось обработать приглашение', 'error');
    } finally {
      setRespondingInviteId(null);
    }
  };

  const profileChecklist = useMemo(() => {
    const hasBio = Boolean(vp?.bio?.trim() && vp.bio.trim().length >= 10);
    const hasAvatar = Boolean(vp?.avatarUrl?.trim());
    const hasDirections = Boolean(vp?.volunteerDirections && vp.volunteerDirections.length > 0);
    const hasSkills = Boolean(vp?.skills && vp.skills.length > 0);
    return [
      { key: 'bio', label: 'Заполнить раздел «О себе»', done: hasBio },
      { key: 'directions', label: 'Выбрать направления волонтёрства', done: hasDirections },
      { key: 'skills', label: 'Указать свои навыки', done: hasSkills },
      { key: 'avatar', label: 'Загрузить фото профиля', done: hasAvatar },
    ];
  }, [vp]);
  const profileDoneCount = profileChecklist.filter((c) => c.done).length;

  const personalizedEvents = useMemo(() => {
    const appliedIds = new Set(applications.map((a) => a.eventId));
    const userDirs = new Set(vp?.volunteerDirections || []);
    const userCity = vp?.city || '';
    return recommendedEvents
      .filter((ev) => !appliedIds.has(ev.id))
      .sort((a, b) => {
        const scoreA = (userDirs.has(a.category) ? 2 : 0) + (a.city === userCity ? 1 : 0);
        const scoreB = (userDirs.has(b.category) ? 2 : 0) + (b.city === userCity ? 1 : 0);
        return scoreB - scoreA;
      })
      .slice(0, 3);
  }, [recommendedEvents, applications, vp]);

  const toggleQuickSkill = (skill: string) => {
    const current = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((s) => s.toLowerCase() === skill.toLowerCase());
    const next = exists
      ? current.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      : [...current, skill];
    setSkillsText(next.join(', '));
  };

  const handleCancelApp = async (applicationId: string) => {
    try {
      await apiRequest(`/api/volunteer/applications/${applicationId}/cancel`, { method: 'POST' });
      notify('Заявка отозвана', 'info');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось отозвать заявку', 'error');
    }
  };

  const handleToggleChecklist = async (app: ApplicationDTO, key: string) => {
    const nextState = { ...app.checklistState, [key]: !app.checklistState[key] };
    setApplications((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, checklistState: nextState } : a)),
    );
    try {
      await apiRequest(`/api/volunteer/applications/${app.id}/checklist`, {
        method: 'PATCH',
        body: { checklistState: nextState },
      });
    } catch (err) {
      await loadData();
      notify(err instanceof Error ? err.message : 'Не удалось сохранить чек-лист', 'error');
    }
  };

  const handleRespondWaitlist = async (waitlistId: string, accept: boolean) => {
    try {
      await apiRequest(`/api/volunteer/waitlist/${waitlistId}/respond`, {
        method: 'POST',
        body: { accept },
      });
      notify(accept ? 'Приглашение подтверждено!' : 'Приглашение отклонено', accept ? 'success' : 'info');
      await loadData();
      await refreshUser();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обработки приглашения', 'error');
    }
  };

  const handleCancelWaitlist = async (waitlistId: string) => {
    try {
      await apiRequest(`/api/volunteer/waitlist/${waitlistId}/cancel`, { method: 'POST' });
      notify('Вы вышли из листа ожидания', 'info');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка отмены ожидания', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setSavingProfile(true);
    try {
      const splitList = (raw: string) =>
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      await apiRequest('/api/volunteer/profile', {
        method: 'PATCH',
        body: {
          displayName,
          city,
          bio,
          avatarUrl: avatarUrl || null,
          interests: splitList(interestsText),
          skills: splitList(skillsText),
          volunteerDirections: directions,
        },
      });
      await refreshUser();
      notify('Профиль волонтёра сохранён');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка сохранения профиля';
      setProfileError(msg);
      notify(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrivacyError(null);
    setSavingProfile(true);
    try {
      await apiRequest('/api/volunteer/profile', {
        method: 'PATCH',
        body: {
          isPublic,
          showInRating: isPublic ? showInRating : false,
          isMinor,
          parentalConsentConfirmed,
        },
      });
      await refreshUser();
      notify('Настройки приватности обновлены');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка сохранения настроек';
      setPrivacyError(msg);
      notify(msg, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setSavingPassword(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      notify('Пароль успешно изменён');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось изменить пароль';
      setPasswordError(msg);
      notify(msg, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleDirection = (slug: string) => {
    setDirections((prev) =>
      prev.includes(slug) ? prev.filter((d) => d !== slug) : [...prev, slug],
    );
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex items-center gap-3.5">
          {vp?.avatarUrl ? (
            <img
              src={vp.avatarUrl}
              alt={vp.displayName}
              className="h-14 w-14 shrink-0 rounded-2xl border border-surface-border object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand-100/80 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
              <User className="h-7 w-7" />
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-brand-700">Личный кабинет волонтёра</p>
            <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">
              Здравствуйте, {vp?.displayName || 'Волонтёр'}!
            </h1>
          </div>
        </div>
        <Link to="/events">
          <Button size="sm">Найти мероприятие</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <nav className="flex max-w-full gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => selectTab(t.key)}
                className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  activeTab === t.key
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-surface-muted text-ink-secondary hover:bg-slate-200/70 hover:text-ink lg:bg-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <t.icon className="h-4 w-4 shrink-0" />
                  <span>{t.label}</span>
                </span>
                {t.key === 'invitations' && pendingInvitations.length > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      activeTab === t.key
                        ? 'bg-white text-brand-700'
                        : 'bg-accent-500 text-white'
                    }`}
                  >
                    {pendingInvitations.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Card className="p-5">
                      <Clock className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                        {formatHours(confirmedHoursTotal)}
                      </div>
                      <p className="text-xs text-ink-muted sm:text-sm">Подтверждённых часов</p>
                    </Card>
                    <Card className="p-5">
                      <Award className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                        {completedApps.length}
                      </div>
                      <p className="text-xs text-ink-muted sm:text-sm">Завершённых мероприятий</p>
                    </Card>
                    <Card className="col-span-2 p-5 sm:col-span-1">
                      <FileText className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                        {activeAppsCount}
                      </div>
                      <p className="text-xs text-ink-muted sm:text-sm">Активных заявок</p>
                    </Card>
                  </div>

                  {profileDoneCount < profileChecklist.length && (
                    <Card className="border-brand-200/80 bg-brand-50/45 p-5 dark:border-brand-400/25 dark:bg-brand-500/10">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                          <h2 className="text-base font-bold text-ink">
                            Заполните профиль волонтёра
                          </h2>
                        </div>
                        <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
                          Готово {profileDoneCount} из {profileChecklist.length}
                        </span>
                      </div>
                      <div className="mb-3.5 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all duration-300"
                          style={{
                            width: `${(profileDoneCount / profileChecklist.length) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {profileChecklist.map((step) => (
                          <button
                            key={step.key}
                            type="button"
                            onClick={() => selectTab('profile')}
                            className={`glass-surface flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left text-sm transition-colors ${
                              step.done
                                ? 'border-brand-200/80 text-ink-muted line-through dark:border-brand-400/30'
                                : 'border-surface-border font-medium text-ink hover:border-brand-300 dark:hover:border-brand-400/50'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                                step.done
                                  ? 'bg-brand-600 text-white'
                                  : 'border border-surface-border bg-surface-muted'
                              }`}
                            >
                              {step.done && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span>{step.label}</span>
                          </button>
                        ))}
                      </div>
                    </Card>
                  )}

                  {pendingInvitations.length > 0 && (
                    <Card className="border-accent-400/70 bg-accent-50/70 p-5 dark:border-amber-400/35 dark:bg-amber-500/15">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-ink">
                          Новые приглашения от организаций ({pendingInvitations.length})
                        </h2>
                        <button
                          type="button"
                          onClick={() => selectTab('invitations')}
                          className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
                        >
                          Все приглашения →
                        </button>
                      </div>
                      <div className="space-y-2.5">
                        {pendingInvitations.slice(0, 3).map((inv) => (
                          <div
                            key={inv.id}
                            className="glass-surface flex flex-col justify-between gap-3 rounded-xl border border-surface-border p-3.5 sm:flex-row sm:items-center"
                          >
                            <div>
                              <Link
                                to={`/events/${inv.eventSlug}`}
                                className="font-bold text-ink hover:text-brand-700 dark:hover:text-brand-300"
                              >
                                {inv.eventTitle}
                              </Link>
                              <p className="text-xs text-ink-secondary">
                                {inv.organizationName} • {formatDate(inv.eventStartAt)} •{' '}
                                {inv.eventCity}
                              </p>
                              {inv.message && (
                                <p className="mt-1 text-xs text-ink-muted">«{inv.message}»</p>
                              )}
                            </div>
                            <div className="flex shrink-0 gap-2">
                              <Button
                                size="sm"
                                loading={respondingInviteId === inv.id}
                                onClick={() => handleRespondInvitation(inv.id, true)}
                              >
                                Принять участие
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                loading={respondingInviteId === inv.id}
                                onClick={() => handleRespondInvitation(inv.id, false)}
                              >
                                Отклонить
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                  {activeWaitlist.some((w) => w.status === 'invited') && (
                    <Card className="border-brand-300/80 bg-brand-50/70 p-5 dark:border-brand-400/35 dark:bg-brand-500/15">
                      <h2 className="text-base font-bold text-brand-900 dark:text-brand-100">
                        У вас есть приглашение из листа ожидания!
                      </h2>
                      <div className="mt-3 space-y-2.5">
                        {activeWaitlist
                          .filter((w) => w.status === 'invited')
                          .map((w) => (
                            <div
                              key={w.id}
                              className="glass-surface flex flex-col justify-between gap-3 rounded-xl border border-surface-border p-3.5 sm:flex-row sm:items-center"
                            >
                              <div>
                                <Link
                                  to={`/events/${w.eventSlug}`}
                                  className="font-bold text-ink hover:text-brand-700"
                                >
                                  {w.eventTitle}
                                </Link>
                                <p className="text-xs text-ink-muted">Позиция #{w.position}</p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleRespondWaitlist(w.id, true)}
                                >
                                  Подтвердить участие
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleRespondWaitlist(w.id, false)}
                                >
                                  Отказаться
                                </Button>
                              </div>
                            </div>
                          ))}
                      </div>
                    </Card>
                  )}

                  <Card className="p-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-ink">Последние заявки и действия</h2>
                      <button
                        type="button"
                        onClick={() => selectTab('applications')}
                        className="text-sm font-semibold text-brand-700 hover:underline"
                      >
                        Все заявки →
                      </button>
                    </div>
                    {applications.length === 0 ? (
                      <EmptyState
                        title="Вы ещё не подавали заявки"
                        description="Откройте каталог и выберите первое волонтёрское мероприятие."
                        action={
                          <Link to="/events">
                            <Button size="sm">Перейти в каталог</Button>
                          </Link>
                        }
                      />
                    ) : (
                      <div className="divide-y divide-surface-border">
                        {applications.slice(0, 5).map((a) => (
                          <div
                            key={a.id}
                            className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/events/${a.eventSlug}`}
                                className="font-semibold text-ink hover:text-brand-700"
                              >
                                {a.eventTitle}
                              </Link>
                              <p className="text-xs text-ink-muted">
                                {a.organizationName} • {formatDate(a.eventStartAt)}
                              </p>
                            </div>
                            <ApplicationStatusBadge status={a.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                  {personalizedEvents.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-lg font-bold text-ink">Подобрано для вас</h2>
                        <Link
                          to="/events"
                          className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-300"
                        >
                          Весь каталог →
                        </Link>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {personalizedEvents.map((ev) => (
                          <EventCard key={ev.id} event={ev} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 2. PROFILE */}
              {activeTab === 'profile' && (
                <Card className="p-6">
                  <h2 className="mb-5 text-xl font-bold text-ink">Редактирование профиля</h2>
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    {profileError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                        {profileError}
                      </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Публичное имя"
                        required
                        minLength={2}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                      />
                      <Select label="Город" value={city} onChange={(e) => setCity(e.target.value)}>
                        {CITIES.filter((c) => c !== 'Онлайн').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <ImageUploadField
                      label="Фото профиля (аватар)"
                      value={avatarUrl}
                      onChange={setAvatarUrl}
                      fallbackSrc="/favicon.svg"
                      aspect="square"
                      maxWidth={400}
                      hint="Загрузите фото с устройства или вставьте ссылку на изображение"
                    />

                    <Textarea
                      label="О себе"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Расскажите о своём опыте и почему вы занимаетесь волонтёрством..."
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Интересы (через запятую)"
                        value={interestsText}
                        onChange={(e) => setInterestsText(e.target.value)}
                        placeholder="Экология, Образование, Спорт"
                      />
                      <Input
                        label="Навыки (через запятую)"
                        value={skillsText}
                        onChange={(e) => setSkillsText(e.target.value)}
                        placeholder="Координация, Фото, Первая помощь"
                      />
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-medium text-ink-muted">
                        Быстрый выбор навыков (нажмите, чтобы добавить):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {POPULAR_VOLUNTEER_SKILLS.map((skill) => {
                          const active = skillsText
                            .toLowerCase()
                            .split(',')
                            .map((s) => s.trim())
                            .includes(skill.toLowerCase());
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => toggleQuickSkill(skill)}
                              className={`btn-tactile min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold ${
                                active
                                  ? 'border-brand-500 bg-brand-600 text-white shadow-xs'
                                  : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
                              }`}
                            >
                              {active ? '✓ ' : '+ '}
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-sm font-medium text-ink">Направления волонтёрства</p>
                      <div className="flex flex-wrap gap-2">
                        {DEFAULT_CATEGORIES.map((cat) => {
                          const selected = directions.includes(cat.slug);
                          return (
                            <button
                              key={cat.slug}
                              type="button"
                              onClick={() => toggleDirection(cat.slug)}
                              className={`btn-tactile min-h-[38px] rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                                selected
                                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/25 dark:text-brand-200'
                                  : 'glass-surface border-surface-border text-ink-secondary hover:bg-surface-muted'
                              }`}
                            >
                              {cat.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="glass-surface sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border px-4 py-3 shadow-card">
                      <span className="text-xs text-ink-muted">
                        Изменения сохранятся в вашем профиле волонтёра
                      </span>
                      <Button type="submit" loading={savingProfile}>
                        Сохранить изменения
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {/* 2b. INVITATIONS FROM ORGANIZATIONS */}
              {activeTab === 'invitations' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-bold text-ink">
                      Приглашения от организаций ({invitations.length})
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Организации могут находить открытые профили волонтёров и приглашать вас на
                      свои мероприятия напрямую
                    </p>
                  </div>

                  {invitations.length === 0 ? (
                    <EmptyState
                      title="Приглашений пока нет"
                      description="Заполните навыки и направления в профиле и оставьте его открытым в настройках приватности, чтобы организации могли вас находить."
                      action={
                        <Button size="sm" variant="outline" onClick={() => selectTab('profile')}>
                          Заполнить профиль
                        </Button>
                      }
                    />
                  ) : (
                    <div className="space-y-3">
                      {invitations.map((inv) => (
                        <Card key={inv.id} className="p-5">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <InvitationStatusBadge status={inv.status} />
                                <span className="text-xs text-ink-muted">
                                  {formatDate(inv.createdAt)}
                                </span>
                              </div>
                              <Link
                                to={`/events/${inv.eventSlug}`}
                                className="block text-lg font-bold text-ink hover:text-brand-700 dark:hover:text-brand-300"
                              >
                                {inv.eventTitle}
                              </Link>
                              <p className="text-sm text-ink-secondary">
                                Организация:{' '}
                                <Link
                                  to={`/organizations/${inv.organizationSlug}`}
                                  className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
                                >
                                  {inv.organizationName}
                                </Link>{' '}
                                • {inv.eventCity} • {formatDate(inv.eventStartAt)} (
                                {formatHours(inv.eventDurationHours)})
                              </p>
                              {inv.message && (
                                <p className="rounded-xl bg-surface-muted p-3 text-sm text-ink-secondary">
                                  «{inv.message}»
                                </p>
                              )}
                            </div>

                            {inv.status === 'pending' && (
                              <div className="flex shrink-0 flex-wrap gap-2">
                                <Button
                                  size="sm"
                                  loading={respondingInviteId === inv.id}
                                  onClick={() => handleRespondInvitation(inv.id, true)}
                                >
                                  Принять участие
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  loading={respondingInviteId === inv.id}
                                  onClick={() => handleRespondInvitation(inv.id, false)}
                                >
                                  Отклонить
                                </Button>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 3. APPLICATIONS & WAITLIST */}
              {activeTab === 'applications' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap gap-2">
                    {(['all', 'pending', 'accepted', 'rejected', 'withdrawn', 'completed'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAppStatusFilter(st)}
                          className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                            appStatusFilter === st
                              ? 'bg-brand-600 text-white'
                              : 'bg-surface-muted text-ink-secondary hover:bg-slate-200'
                          }`}
                        >
                          {st === 'all' ? 'Все' : APPLICATION_STATUS_LABELS[st]}
                        </button>
                      ),
                    )}
                  </div>

                  {filteredApplications.length === 0 ? (
                    <EmptyState
                      title="Заявок в этой категории нет"
                      description="Выберите другой фильтр или откликнитесь на новое мероприятие."
                    />
                  ) : (
                    <div className="space-y-3">
                      {filteredApplications.map((a) => (
                        <Card key={a.id} className="p-5">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="space-y-1">
                              <Link
                                to={`/events/${a.eventSlug}`}
                                className="text-lg font-bold text-ink hover:text-brand-700"
                              >
                                {a.eventTitle}
                              </Link>
                              <p className="text-sm text-ink-secondary">
                                {a.organizationName} • {a.eventCity}, {a.eventLocation}
                              </p>
                              <p className="text-xs text-ink-muted">
                                Дата: {formatDate(a.eventStartAt)} • {formatHours(a.eventDurationHours)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <ApplicationStatusBadge status={a.status} />
                              {(a.status === 'pending' ||
                                (a.status === 'accepted' &&
                                  new Date(a.eventStartAt).getTime() > Date.now())) && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleCancelApp(a.id)}
                                >
                                  Отозвать
                                </Button>
                              )}
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}

                  {/* Waitlist section */}
                  <div className="pt-2">
                    <h2 className="mb-3 text-lg font-bold text-ink">
                      Лист ожидания ({activeWaitlist.length})
                    </h2>
                    {activeWaitlist.length === 0 ? (
                      <Card className="p-5 text-sm text-ink-muted">
                        Список ожидания пуст.
                      </Card>
                    ) : (
                      <div className="space-y-3">
                        {activeWaitlist.map((w) => (
                          <Card key={w.id} className="p-5">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    to={`/events/${w.eventSlug}`}
                                    className="font-bold text-ink hover:text-brand-700"
                                  >
                                    {w.eventTitle}
                                  </Link>
                                  <WaitlistStatusBadge status={w.status} />
                                </div>
                                <p className="text-xs text-ink-muted">
                                  Позиция в очереди: #{w.position}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {w.status === 'invited' ? (
                                  <>
                                    <Button
                                      size="sm"
                                      onClick={() => handleRespondWaitlist(w.id, true)}
                                    >
                                      Подтвердить
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleRespondWaitlist(w.id, false)}
                                    >
                                      Отказаться
                                    </Button>
                                  </>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleCancelWaitlist(w.id)}
                                  >
                                    Выйти из очереди
                                  </Button>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 4. UPCOMING EVENTS + PARTICIPANT INFO & CHECKLIST */}
              {activeTab === 'events' && (
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-ink">
                    Предстоящие мероприятия — Информация для участника
                  </h2>
                  {upcomingAcceptedApps.length === 0 ? (
                    <EmptyState
                      title="Нет предстоящих одобренных мероприятий"
                      description="После того как организация одобрит вашу заявку, здесь появятся точка сбора, контакты координатора и чек-лист подготовки."
                      action={
                        <Link to="/events">
                          <Button size="sm">Найти мероприятие</Button>
                        </Link>
                      }
                    />
                  ) : (
                    upcomingAcceptedApps.map((a) => (
                      <Card key={a.id} className="space-y-4 border-brand-200 p-6">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                          <div>
                            <Link
                              to={`/events/${a.eventSlug}`}
                              className="text-xl font-bold text-ink hover:text-brand-700"
                            >
                              {a.eventTitle}
                            </Link>
                            <p className="mt-1 text-sm text-ink-secondary">
                              {formatDateTime(a.eventStartAt)} ({formatTimeRange(a.eventStartAt, a.eventEndAt)})
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                downloadEventIcs(
                                  {
                                    title: a.eventTitle,
                                    description: a.eventRequirements || a.eventTitle,
                                    startAt: a.eventStartAt,
                                    endAt: a.eventEndAt,
                                    location: `${a.eventCity}, ${a.eventLocation}`,
                                    meetingPoint: a.eventMeetingPoint || undefined,
                                    url: `${window.location.origin}/events/${a.eventSlug}`,
                                  },
                                  a.eventSlug,
                                )
                              }
                            >
                              <CalendarPlus className="h-4 w-4 text-brand-600" />
                              .ics календарь
                            </Button>
                            <Link to={`/events/${a.eventSlug}`}>
                              <Button variant="secondary" size="sm">
                                Страница события
                              </Button>
                            </Link>
                          </div>
                        </div>

                        <div className="grid gap-3 rounded-xl bg-surface-muted p-4 text-sm sm:grid-cols-2">
                          <div>
                            <span className="text-xs text-ink-muted">Точный адрес</span>
                            <p className="font-semibold text-ink">
                              {a.eventCity}, {a.eventLocation}
                            </p>
                          </div>
                          <div>
                            <span className="text-xs text-ink-muted">Точка сбора</span>
                            <p className="font-semibold text-ink">
                              {a.eventMeetingPoint || 'Указана на странице мероприятия'}
                            </p>
                          </div>
                          {a.eventWhatToBring && (
                            <div>
                              <span className="text-xs text-ink-muted">Что взять с собой</span>
                              <p className="text-ink-secondary">{a.eventWhatToBring}</p>
                            </div>
                          )}
                          {a.coordinatorSummary && (
                            <div>
                              <span className="text-xs text-ink-muted">Координатор</span>
                              <p className="font-semibold text-ink">
                                {[
                                  a.coordinatorSummary.name,
                                  a.coordinatorSummary.phone,
                                  a.coordinatorSummary.telegram,
                                ]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
                            Чек-лист подготовки
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {PARTICIPANT_CHECKLIST_ITEMS.map((item) => (
                              <label
                                key={item.key}
                                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border px-3 py-2 text-sm transition-colors hover:bg-surface-muted"
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(a.checklistState[item.key])}
                                  onChange={() => void handleToggleChecklist(a, item.key)}
                                  className="h-4 w-4 rounded border-slate-300 text-brand-600"
                                />
                                <span
                                  className={
                                    a.checklistState[item.key] ? 'text-ink-muted line-through' : 'text-ink'
                                  }
                                >
                                  {item.label}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              )}

              {/* 5. HOURS + CERTIFICATES */}
              {activeTab === 'hours' && (
                <div className="space-y-4">
                  <Card className="flex flex-col justify-between gap-2 border-brand-200/80 bg-brand-50/55 p-5 dark:border-brand-400/25 dark:bg-brand-500/15 sm:flex-row sm:items-center">
                    <div>
                      <p className="text-sm font-medium text-brand-900 dark:text-brand-100">
                        Итого подтверждённых волонтёрских часов
                      </p>
                      <p className="text-xs text-brand-800/80 dark:text-brand-200/80">
                        Для каждой подтверждённой записи доступна печатная карточка с кодом проверки.
                      </p>
                    </div>
                    <div className="font-display text-3xl font-extrabold text-brand-600 dark:text-brand-300">
                      {formatHours(confirmedHoursTotal)}
                    </div>
                  </Card>

                  {hours.length === 0 ? (
                    <Card className="border-dashed border-brand-300/70 bg-brand-50/35 p-6 text-center dark:border-brand-400/30 dark:bg-brand-500/10 sm:p-8">
                      <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-brand-600 dark:text-brand-400" />
                      <h3 className="text-lg font-bold text-ink">
                        Подтверждённых часов пока нет
                      </h3>
                      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-ink-secondary">
                        Уникальный код подтверждения вида{' '}
                        <span className="font-mono font-semibold text-brand-700 dark:text-brand-300">
                          VG-...
                        </span>{' '}
                        появится здесь автоматически после того, как вы примете участие в
                        мероприятии, а организация отметит вашу явку и подтвердит часы. Код можно
                        указать в резюме, портфолио для вуза или заявке на грант.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                        <Link to="/events">
                          <Button size="sm">Выбрать мероприятие</Button>
                        </Link>
                        <Link to="/verify">
                          <Button variant="outline" size="sm">
                            Как работает проверка кода
                          </Button>
                        </Link>
                      </div>
                    </Card>
                  ) : (
                    <div className="space-y-3">
                      {!hours.some((h) => h.status === 'confirmed') && (
                        <Card className="border-amber-200/80 bg-amber-50/60 p-4 text-sm text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
                          Код подтверждения вида <span className="font-mono font-semibold">VG-...</span>{' '}
                          появится здесь после завершения мероприятия и подтверждения ваших часов
                          организатором.
                        </Card>
                      )}
                      {hours.map((h) => (
                        <Card
                          key={h.id}
                          className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <Link
                              to={`/events/${h.eventSlug}`}
                              className="font-bold text-ink hover:text-brand-600 dark:hover:text-brand-300"
                            >
                              {h.eventTitle}
                            </Link>
                            <p className="text-sm text-ink-secondary">{h.organizationName}</p>
                            {h.certificateCode && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <span className="rounded-lg bg-brand-100/80 px-2.5 py-1 font-mono text-xs font-bold text-brand-800 dark:bg-brand-500/20 dark:text-brand-200">
                                  Код: {h.certificateCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard?.writeText(h.certificateCode || '');
                                    notify('Код подтверждения скопирован');
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                                >
                                  <Copy className="h-3.5 w-3.5" />
                                  Копировать
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-display text-lg font-extrabold text-ink">
                              {formatHours(h.hours)}
                            </span>
                            <HoursStatusBadge status={h.status} />
                            {h.status === 'confirmed' && h.certificateCode && (
                              <>
                                <Link to={`/certificates/${h.certificateCode}`}>
                                  <Button variant="outline" size="sm">
                                    <Printer className="h-4 w-4" />
                                    Подтверждение
                                  </Button>
                                </Link>
                                <Link to={`/verify/${h.certificateCode}`}>
                                  <Button variant="ghost" size="sm">
                                    Проверить
                                  </Button>
                                </Link>
                              </>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. HISTORY */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-ink">История участия</h2>
                  {completedApps.length === 0 ? (
                    <EmptyState
                      title="История участия пока пуста"
                      description="Здесь будут отображаться все завершённые мероприятия, в которых вы приняли участие."
                    />
                  ) : (
                    <div className="space-y-3">
                      {completedApps.map((a) => (
                        <Card
                          key={a.id}
                          className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <Link
                              to={`/events/${a.eventSlug}`}
                              className="font-bold text-ink hover:text-brand-700"
                            >
                              {a.eventTitle}
                            </Link>
                            <p className="text-sm text-ink-secondary">
                              {a.organizationName} • {formatDate(a.eventStartAt)}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <AttendanceStatusBadge status={a.attendanceStatus} />
                              {a.hoursRecord?.status === 'confirmed' && (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {formatHours(a.hoursRecord.hours)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {a.hoursRecord?.certificateCode && (
                              <Link to={`/certificates/${a.hoursRecord.certificateCode}`}>
                                <Button variant="secondary" size="sm">
                                  Сертификат
                                </Button>
                              </Link>
                            )}
                            <Link to={`/events/${a.eventSlug}`}>
                              <Button variant="outline" size="sm">
                                Оставить отзыв
                              </Button>
                            </Link>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 7. PRIVACY */}
              {activeTab === 'privacy' && (
                <Card className="p-6">
                  <h2 className="mb-2 text-xl font-bold text-ink">Настройки приватности</h2>
                  <p className="mb-5 text-sm text-ink-muted">
                    Управляйте видимостью вашего профиля и участием в публичном рейтинге волонтёров.
                    Ваш email и личные контакты никогда не публикуются.
                  </p>
                  <form onSubmit={handleSavePrivacy} className="space-y-4">
                    {privacyError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                        {privacyError}
                      </div>
                    )}
                    <label className="flex items-start gap-3 rounded-xl border border-surface-border p-4">
                      <input
                        type="checkbox"
                        checked={isPublic}
                        onChange={(e) => {
                          setIsPublic(e.target.checked);
                          if (!e.target.checked) setShowInRating(false);
                        }}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                      <div>
                        <span className="font-semibold text-ink">Публичный профиль волонтёра</span>
                        <p className="text-xs text-ink-muted">
                          Отображать публичное имя и город на платформе.
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 rounded-xl border border-surface-border p-4">
                      <input
                        type="checkbox"
                        checked={showInRating}
                        disabled={!isPublic}
                        onChange={(e) => setShowInRating(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 disabled:opacity-50"
                      />
                      <div>
                        <span className="font-semibold text-ink">
                          Участвовать в публичном рейтинге волонтёров
                        </span>
                        <p className="text-xs text-ink-muted">
                          Если отключить, ваши часы сохранятся в кабинете, но вы не будете
                          отображаться на странице /rating.
                        </p>
                      </div>
                    </label>

                    <div className="space-y-3 rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-400/30 dark:bg-amber-500/15">
                      <label className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isMinor}
                          onChange={(e) => setIsMinor(e.target.checked)}
                          className="mt-1 h-4 w-4 rounded border-amber-400 text-brand-600"
                        />
                        <div>
                          <span className="font-semibold text-ink">
                            Несовершеннолетний участник (до 18 лет)
                          </span>
                          <p className="text-xs text-ink-muted">
                            Личные контакты не передаются организациям, а для участия в мероприятиях
                            используется механизм согласия законных представителей.
                          </p>
                        </div>
                      </label>

                      {isMinor && (
                        <label className="flex items-start gap-3 pl-7">
                          <input
                            type="checkbox"
                            checked={parentalConsentConfirmed}
                            onChange={(e) => setParentalConsentConfirmed(e.target.checked)}
                            className="mt-1 h-4 w-4 rounded border-amber-400 text-brand-600"
                          />
                          <span className="text-xs text-ink-secondary">
                            Согласие родителей или законных представителей подтверждено.
                          </span>
                        </label>
                      )}
                    </div>

                    <Button type="submit" loading={savingProfile}>
                      Сохранить настройки приватности
                    </Button>
                  </form>
                </Card>
              )}

              {/* 8. ACCOUNT */}
              {activeTab === 'account' && (
                <div className="space-y-6">
                  <Card className="p-6">
                    <h2 className="mb-3 text-xl font-bold text-ink">Данные аккаунта</h2>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs text-ink-muted">Электронная почта</dt>
                        <dd className="font-semibold text-ink">{user?.email}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-muted">Роль</dt>
                        <dd className="font-semibold text-ink">Волонтёр</dd>
                      </div>
                    </dl>
                  </Card>

                  <Card className="p-6">
                    <div className="mb-4 flex items-center gap-2">
                      <Lock className="h-5 w-5 text-brand-600" />
                      <h2 className="text-xl font-bold text-ink">Смена пароля</h2>
                    </div>
                    <form onSubmit={handleChangePassword} className="max-w-md space-y-4">
                      {passwordError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                          {passwordError}
                        </div>
                      )}
                      <Input
                        label="Текущий пароль"
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                      />
                      <Input
                        label="Новый пароль"
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Минимум 8 символов"
                      />
                      <Button type="submit" loading={savingPassword}>
                        Обновить пароль
                      </Button>
                    </form>
                  </Card>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
