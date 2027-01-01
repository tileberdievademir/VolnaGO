import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Backpack,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Flag,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Send,
  ShieldAlert,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { EventDetailDTO, ProtectedContactsDTO } from '@shared/types';
import {
  FORMAT_LABELS,
  PARTICIPANT_CHECKLIST_ITEMS,
  getCategoryName,
} from '@shared/constants';
import { formatDate, formatHours, formatTimeRange, pluralizeSpots } from '@/lib/format';
import { buildGoogleCalendarUrl, downloadEventIcs } from '@/lib/calendar';
import { OrgAvatar } from '@/components/OrganizationCard';
import {
  ApplicationStatusBadge,
  Badge,
  Button,
  Card,
  ErrorState,
  EventDetailSkeleton,
  EventStatusBadge,
  HoursStatusBadge,
  Input,
  Modal,
  SafeEventImage,
  Select,
  Textarea,
  VerificationBadge,
  WaitlistStatusBadge,
} from '@/components/ui';

export function EventDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();

  const [event, setEvent] = useState<EventDetailDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Application modal
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyPhone, setApplyPhone] = useState('');
  const [applyMessage, setApplyMessage] = useState('');
  const [parentalConsent, setParentalConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Waitlist modal
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistPhone, setWaitlistPhone] = useState('');
  const [waitlistMessage, setWaitlistMessage] = useState('');

  // Protected contacts reveal
  const [contacts, setContacts] = useState<ProtectedContactsDTO | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);

  // Calendar dropdown
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);

  // Checklist optimistic state
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [savingChecklist, setSavingChecklist] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Недостоверная информация');
  const [reportDetails, setReportDetails] = useState('');
  const [reportLoading, setReportLoading] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ event: EventDetailDTO }>(`/api/events/${slug}`);
      setEvent(res.event);
      setChecklist(res.event.myApplication?.checklistState || {});
      setContacts(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить мероприятие');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const handleRevealContacts = async () => {
    if (!event) return;
    if (!user) {
      navigate('/login', { state: { from: `/events/${event.slug}` } });
      return;
    }
    setContactsLoading(true);
    try {
      const res = await apiRequest<{ contacts: ProtectedContactsDTO }>(
        `/api/events/${event.id}/contacts`,
      );
      setContacts(res.contacts);
      if (!res.contacts.allowed && res.contacts.reason) {
        notify(res.contacts.reason, 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось получить контакты', 'error');
    } finally {
      setContactsLoading(false);
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/events/${event.id}/apply`, {
        method: 'POST',
        body: {
          message: applyMessage,
          contactPhone: applyPhone.trim() || null,
          parentalConsentAccepted: parentalConsent,
        },
      });
      notify('Заявка успешно отправлена организатору!');
      setApplyOpen(false);
      setApplyMessage('');
      setApplyPhone('');
      await loadEvent();
      await refreshUser();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось подать заявку', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/events/${event.id}/waitlist`, {
        method: 'POST',
        body: {
          message: waitlistMessage,
          contactPhone: waitlistPhone.trim() || null,
        },
      });
      notify('Вы добавлены в лист ожидания! Мы уведомим вас, как только появится место.');
      setWaitlistOpen(false);
      setWaitlistMessage('');
      setWaitlistPhone('');
      await loadEvent();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось встать в лист ожидания', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelWaitlist = async () => {
    if (!event?.myWaitlist || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/volunteer/waitlist/${event.myWaitlist.id}/cancel`, { method: 'POST' });
      notify('Вы вышли из листа ожидания', 'info');
      await loadEvent();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка отмены ожидания', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespondInvite = async (accept: boolean) => {
    if (!event?.myWaitlist || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/volunteer/waitlist/${event.myWaitlist.id}/respond`, {
        method: 'POST',
        body: { accept },
      });
      notify(
        accept
          ? 'Участие подтверждено! Добро пожаловать в команду мероприятия.'
          : 'Приглашение отклонено',
        accept ? 'success' : 'info',
      );
      await loadEvent();
      await refreshUser();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось обработать ответ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelApplication = async () => {
    if (!event?.myApplication || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/volunteer/applications/${event.myApplication.id}/cancel`, {
        method: 'POST',
      });
      notify('Заявка отозвана', 'info');
      await loadEvent();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось отозвать заявку', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleChecklistItem = async (key: string) => {
    if (!event?.myApplication) return;
    const next = { ...checklist, [key]: !checklist[key] };
    setChecklist(next);
    setSavingChecklist(true);
    try {
      await apiRequest(`/api/volunteer/applications/${event.myApplication.id}/checklist`, {
        method: 'PATCH',
        body: { checklistState: next },
      });
    } catch (err) {
      setChecklist(checklist);
      notify(err instanceof Error ? err.message : 'Не удалось сохранить отметку чек-листа', 'error');
    } finally {
      setSavingChecklist(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setReviewLoading(true);
    try {
      await apiRequest('/api/reviews', {
        method: 'POST',
        body: { eventId: event.id, rating: reviewRating, comment: reviewComment },
      });
      notify('Спасибо! Ваш отзыв опубликован.');
      setReviewComment('');
      await loadEvent();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось отправить отзыв', 'error');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event) return;
    setReportLoading(true);
    try {
      await apiRequest('/api/reports', {
        method: 'POST',
        body: {
          targetType: 'event',
          targetId: event.id,
          reason: reportReason,
          details: reportDetails,
        },
      });
      notify('Жалоба отправлена на рассмотрение модераторам', 'info');
      setReportOpen(false);
      setReportDetails('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка отправки жалобы', 'error');
    } finally {
      setReportLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-10">
        <EventDetailSkeleton />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container-page py-12">
        <ErrorState
          message={error || 'Мероприятие не найдено'}
          onRetry={loadEvent}
          onBack={() => navigate('/events')}
        />
      </div>
    );
  }

  const app = event.myApplication;
  const waitlist = event.myWaitlist;
  const isEventEnded = new Date(event.endAt).getTime() <= Date.now();
  const isOpenForSignup = event.status === 'published' && !isEventEnded;
  const hasParticipantApplication =
    app &&
    (app.status === 'pending' || app.status === 'accepted' || app.status === 'completed');
  const hasNonWithdrawnApplication =
    app && app.status !== 'cancelled' && app.status !== 'withdrawn';
  const canApply =
    isOpenForSignup &&
    event.spotsLeft > 0 &&
    user?.role === 'volunteer' &&
    !hasNonWithdrawnApplication;
  const canJoinWaitlist =
    isOpenForSignup &&
    event.spotsLeft === 0 &&
    user?.role === 'volunteer' &&
    !hasNonWithdrawnApplication &&
    !waitlist;

  const canCancel =
    app &&
    (app.status === 'pending' ||
      (app.status === 'accepted' && new Date(event.startAt).getTime() > Date.now()));

  const canReview =
    user?.role === 'volunteer' &&
    app &&
    (app.status === 'completed' ||
      app.attendanceStatus === 'present' ||
      (app.status === 'accepted' && event.status === 'completed')) &&
    !event.reviews.some((r) => r.authorUserId === user.id);

  const eventPageUrl = `${window.location.origin}/events/${event.slug}`;
  const calendarInput = {
    title: event.title,
    description: event.description,
    startAt: event.startAt,
    endAt: event.endAt,
    location: `${event.city}, ${event.location}`,
    meetingPoint: event.meetingPoint || undefined,
    url: eventPageUrl,
  };

  const completedChecklistCount = PARTICIPANT_CHECKLIST_ITEMS.filter(
    (item) => checklist[item.key],
  ).length;

  return (
    <div className="container-page py-6 sm:py-10">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Вернуться в каталог мероприятий
      </Link>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left Main Content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Hero Photo */}
          <div className="relative overflow-hidden rounded-2xl border border-surface-border bg-surface-muted shadow-card">
            <div className="aspect-[16/9] w-full">
              <SafeEventImage
                src={event.imageUrl}
                category={event.category}
                alt={event.title}
              />
            </div>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15" />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <Badge variant="brand" className="bg-white/95 shadow-xs dark:bg-slate-900/90 dark:text-brand-200">
                {getCategoryName(event.category)}
              </Badge>
              <Badge variant="neutral" className="bg-white/95 text-slate-800 shadow-xs dark:bg-slate-900/90 dark:text-slate-100">
                {FORMAT_LABELS[event.format]}
              </Badge>
              <EventStatusBadge status={event.status} />
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold leading-tight text-ink sm:text-4xl">
              {event.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-secondary">
              <Link
                to={`/organizations/${event.organizationSlug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-ink hover:text-brand-700"
              >
                <Building2 className="h-4 w-4 text-brand-600" />
                {event.organizationName}
              </Link>
              <VerificationBadge status={event.organizationVerificationStatus} />
            </div>
          </div>

          {/* Participant Info Block + Checklist (shown only for pending/accepted/completed applications) */}
          {hasParticipantApplication && app && (
            <Card className="border-brand-200/80 bg-brand-50/50 p-6 dark:border-brand-400/30 dark:bg-brand-500/10">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                  <h2 className="text-xl font-bold text-ink">Информация для участника</h2>
                </div>
                <ApplicationStatusBadge status={app.status} />
              </div>

              <div className="glass-surface grid gap-3 rounded-xl border border-surface-border p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-ink-muted">Дата и время (Asia/Bishkek)</span>
                  <p className="font-semibold text-ink">
                    {formatDate(event.startAt)}, {formatTimeRange(event.startAt, event.endAt)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-ink-muted">Точный адрес</span>
                  <p className="font-semibold text-ink">
                    {event.city}, {event.location}
                  </p>
                </div>
                {event.meetingPoint && (
                  <div className="sm:col-span-2">
                    <span className="text-xs text-ink-muted">Точка сбора</span>
                    <p className="font-semibold text-ink">{event.meetingPoint}</p>
                  </div>
                )}
                {app.coordinatorSummary && (
                  <div className="sm:col-span-2 border-t border-slate-100 pt-3">
                    <span className="text-xs font-semibold text-brand-700">Контакт координатора</span>
                    <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink">
                      {app.coordinatorSummary.name && <span>{app.coordinatorSummary.name}</span>}
                      {app.coordinatorSummary.phone && (
                        <a
                          href={`tel:${app.coordinatorSummary.phone}`}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {app.coordinatorSummary.phone}
                        </a>
                      )}
                      {app.coordinatorSummary.email && (
                        <a
                          href={`mailto:${app.coordinatorSummary.email}`}
                          className="text-brand-700 hover:underline"
                        >
                          {app.coordinatorSummary.email}
                        </a>
                      )}
                      {app.coordinatorSummary.telegram && (
                        <span>Telegram: {app.coordinatorSummary.telegram}</span>
                      )}
                    </div>
                    {app.coordinatorSummary.note && (
                      <p className="mt-1 text-xs text-ink-secondary">{app.coordinatorSummary.note}</p>
                    )}
                  </div>
                )}
                {!app.coordinatorSummary && (
                  <div className="sm:col-span-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                    Ваша заявка находится на рассмотрении организацией. После одобрения вы
                    попадёте в список участников; контакты координатора доступны в блоке ниже.
                  </div>
                )}
              </div>

              {/* Preparation Checklist */}
              <div className="mt-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ink">Чек-лист подготовки</h3>
                  <span className="text-xs font-semibold text-brand-700">
                    Выполнено {completedChecklistCount} из {PARTICIPANT_CHECKLIST_ITEMS.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {PARTICIPANT_CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(checklist[item.key]);
                    return (
                      <label
                        key={item.key}
                        className={`glass-surface flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                          checked
                            ? 'border-brand-300/70 text-ink-muted line-through dark:border-brand-400/35'
                            : 'border-surface-border text-ink hover:border-brand-300 dark:hover:border-brand-400/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={savingChecklist}
                          onChange={() => void handleToggleChecklistItem(item.key)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        />
                        <span>{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </Card>
          )}

          {/* Description */}
          <Card className="p-6">
            <h2 className="mb-3 text-xl font-bold text-ink">Описание мероприятия</h2>
            <p className="whitespace-pre-line text-base leading-relaxed text-ink-secondary">
              {event.description}
            </p>
          </Card>

          {/* Address & Meeting Point */}
          <Card className="p-6">
            <h2 className="mb-4 text-xl font-bold text-ink">Место проведения и точка сбора</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-surface-muted p-4">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <MapPin className="h-4 w-4 text-brand-600" />
                  Город и адрес
                </p>
                <p className="font-semibold text-ink">{event.city}</p>
                <p className="mt-0.5 text-sm text-ink-secondary">{event.location}</p>
              </div>
              <div className="rounded-xl bg-surface-muted p-4">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <Navigation className="h-4 w-4 text-brand-600" />
                  Точка сбора
                </p>
                <p className="text-sm font-medium text-ink">
                  {event.meetingPoint || 'Уточняется в описании и у координатора'}
                </p>
                {event.meetingLat != null && event.meetingLng != null && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${event.meetingLat}&mlon=${event.meetingLng}#map=16/${event.meetingLat}/${event.meetingLng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    Открыть на карте
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </Card>

          {/* Requirements & What to bring */}
          <div className="grid gap-6 sm:grid-cols-2">
            <Card className="p-6">
              <h2 className="mb-3 text-lg font-bold text-ink">Требования к участникам</h2>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {event.requirements || 'Специальных требований нет — достаточно желания помочь!'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge variant="neutral">Возраст: {event.minAge}+</Badge>
                {event.requiresParentalConsent && (
                  <Badge variant="warning">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    До 18 лет — согласие родителей
                  </Badge>
                )}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ink">
                <Backpack className="h-5 w-5 text-brand-600" />
                Что взять с собой
              </h2>
              <p className="text-sm leading-relaxed text-ink-secondary">
                {event.whatToBring ||
                  'Удобная одежда по погоде, питьевая вода и заряженный телефон.'}
              </p>
            </Card>
          </div>

          {/* Protected Coordinator Contacts */}
          <Card className="p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-ink">Контакты координатора и организации</h2>
                <p className="text-xs text-ink-muted">
                  Доступны всем авторизованным пользователям VolnaGO
                </p>
              </div>
              {!contacts?.allowed && (
                <Button
                  variant="outline"
                  size="sm"
                  loading={contactsLoading}
                  onClick={handleRevealContacts}
                >
                  <Lock className="h-4 w-4" />
                  {user ? 'Показать контакты' : 'Войти, чтобы увидеть контакты'}
                </Button>
              )}
            </div>

            {contacts ? (
              contacts.allowed ? (
                <div className="mt-4 grid gap-3 rounded-xl border border-brand-200/80 bg-brand-50/55 p-4 text-sm dark:border-brand-400/25 dark:bg-brand-500/15 sm:grid-cols-2">
                  {contacts.coordinatorName && (
                    <div>
                      <span className="text-xs text-ink-muted">Координатор</span>
                      <p className="font-semibold text-ink">{contacts.coordinatorName}</p>
                    </div>
                  )}
                  {(contacts.coordinatorPhone || contacts.organizationPhone) && (
                    <div>
                      <span className="text-xs text-ink-muted">Телефон</span>
                      <p>
                        <a
                          href={`tel:${contacts.coordinatorPhone || contacts.organizationPhone}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline"
                        >
                          <Phone className="h-4 w-4" />
                          {contacts.coordinatorPhone || contacts.organizationPhone}
                        </a>
                      </p>
                    </div>
                  )}
                  {(contacts.coordinatorEmail || contacts.organizationEmail) && (
                    <div>
                      <span className="text-xs text-ink-muted">Email</span>
                      <p>
                        <a
                          href={`mailto:${contacts.coordinatorEmail || contacts.organizationEmail}`}
                          className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline"
                        >
                          <Mail className="h-4 w-4" />
                          {contacts.coordinatorEmail || contacts.organizationEmail}
                        </a>
                      </p>
                    </div>
                  )}
                  {(contacts.coordinatorTelegram || contacts.socialLinks?.telegram) && (
                    <div>
                      <span className="text-xs text-ink-muted">Telegram</span>
                      <p className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
                        <Send className="h-4 w-4 text-brand-600" />
                        {contacts.coordinatorTelegram ? (
                          <span>{contacts.coordinatorTelegram}</span>
                        ) : (
                          <a
                            href={contacts.socialLinks.telegram}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:underline"
                          >
                            {contacts.socialLinks.telegram}
                          </a>
                        )}
                      </p>
                    </div>
                  )}
                  {contacts.socialLinks?.instagram && (
                    <div>
                      <span className="text-xs text-ink-muted">Instagram организации</span>
                      <p>
                        <a
                          href={contacts.socialLinks.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {contacts.socialLinks.instagram}
                        </a>
                      </p>
                    </div>
                  )}
                  {contacts.contactInfo && (
                    <div className="sm:col-span-2 border-t border-brand-200/70 pt-2 text-xs text-ink-secondary">
                      {contacts.contactInfo}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-4 flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-500/15 dark:text-amber-200">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{contacts.reason}</span>
                </div>
              )
            ) : (
              <div className="mt-4 flex items-start gap-3 rounded-xl bg-surface-muted p-4 text-sm text-ink-muted">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                <span>
                  {user
                    ? 'Нажмите «Показать контакты», чтобы увидеть телефон, email, Telegram и Instagram организации и координатора.'
                    : 'Для гостей контакты скрыты от спама. Войдите в аккаунт и нажмите «Показать контакты», чтобы увидеть телефон, email и соцсети.'}
                </span>
              </div>
            )}
          </Card>

          {/* Reviews */}
          <Card className="p-6">
            <h2 className="mb-4 text-xl font-bold text-ink">
              Отзывы участников ({event.reviews.length})
            </h2>

            {canReview && (
              <form
                onSubmit={handleReviewSubmit}
                className="mb-6 space-y-4 rounded-xl border border-brand-200/80 bg-brand-50/45 p-4 dark:border-brand-400/25 dark:bg-brand-500/10"
              >
                <h3 className="text-base font-bold text-ink">Оцените своё участие</h3>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Оценка ${star}`}
                      className="rounded-lg p-1"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= reviewRating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-semibold text-ink-secondary">
                    {reviewRating} из 5
                  </span>
                </div>
                <Textarea
                  label="Ваш отзыв"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Расскажите о впечатлениях, организации и атмосфере..."
                  required
                  minLength={10}
                />
                <Button type="submit" size="sm" loading={reviewLoading}>
                  Опубликовать отзыв
                </Button>
              </form>
            )}

            {event.reviews.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Отзывов пока нет. Они появятся после завершения мероприятия от участников.
              </p>
            ) : (
              <div className="space-y-4">
                {event.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-xl border border-surface-border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{rev.authorName}</span>
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="h-4 w-4 fill-amber-400" />
                        <span className="text-sm font-bold text-ink">{rev.rating}</span>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-ink-secondary">{rev.comment}</p>
                    <p className="mt-2 text-xs text-ink-muted">{formatDate(rev.createdAt)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Sticky Sidebar */}
        <div className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-6">
            <h2 className="mb-4 text-lg font-bold text-ink">Детали проведения</h2>
            <dl className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <div>
                  <dt className="text-xs text-ink-muted">Дата и время</dt>
                  <dd className="font-semibold text-ink">{formatDate(event.startAt)}</dd>
                  <dd className="text-ink-secondary">
                    {formatTimeRange(event.startAt, event.endAt)} (Бишкек)
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <div>
                  <dt className="text-xs text-ink-muted">Продолжительность</dt>
                  <dd className="font-semibold text-ink">{formatHours(event.durationHours)}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <div>
                  <dt className="text-xs text-ink-muted">Локация</dt>
                  <dd className="font-semibold text-ink">{event.city}</dd>
                  <dd className="text-ink-secondary">{event.location}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                <div>
                  <dt className="text-xs text-ink-muted">
                    {event.status === 'completed' ? 'Участники' : 'Места'}
                  </dt>
                  {event.status === 'completed' ? (
                    <>
                      <dd className="font-semibold text-ink">
                        Участвовало: {event.acceptedCount}
                      </dd>
                      <dd className="text-xs text-ink-muted">Мероприятие завершено</dd>
                    </>
                  ) : (
                    <>
                      <dd className="font-semibold text-ink">
                        Набрано {event.acceptedCount} из {event.capacity}
                      </dd>
                      <dd className={event.spotsLeft > 0 ? 'text-brand-700 dark:text-brand-300' : 'text-amber-700 dark:text-amber-300'}>
                        {event.spotsLeft > 0
                          ? `Свободно: ${pluralizeSpots(event.spotsLeft)}`
                          : `Мест нет${event.waitlistCount > 0 ? ` • в очереди: ${event.waitlistCount}` : ''}`}
                      </dd>
                    </>
                  )}
                </div>
              </div>
            </dl>

            {/* Primary CTA: Apply / Waitlist / Application status */}
            <div className="mt-6 space-y-3 border-t border-surface-border pt-5">
              {hasNonWithdrawnApplication && app ? (
                <div className="space-y-3 rounded-xl bg-surface-muted p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">Ваша заявка:</span>
                    <ApplicationStatusBadge status={app.status} />
                  </div>
                  {app.status === 'rejected' && (
                    <p className="text-xs text-ink-muted">
                      Организация не смогла принять заявку на это мероприятие. Вы можете выбрать
                      другие открытые события в каталоге.
                    </p>
                  )}
                  {app.attendanceStatus === 'present' && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-brand-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Явка подтверждена организацией
                    </div>
                  )}
                  {app.hoursRecord && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2.5 text-xs">
                      <span className="font-medium text-ink-secondary">
                        Часы: {formatHours(app.hoursRecord.hours)}
                      </span>
                      <HoursStatusBadge status={app.hoursRecord.status} />
                      {app.hoursRecord.status === 'confirmed' && app.hoursRecord.certificateCode && (
                        <Link
                          to={`/certificates/${app.hoursRecord.certificateCode}`}
                          className="w-full pt-1 font-semibold text-brand-700 hover:underline"
                        >
                          Открыть карточку подтверждения →
                        </Link>
                      )}
                    </div>
                  )}
                  {canCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      loading={submitting}
                      onClick={handleCancelApplication}
                    >
                      Отозвать заявку
                    </Button>
                  )}
                </div>
              ) : waitlist ? (
                <div className="space-y-3 rounded-xl border border-amber-200/80 bg-amber-50/75 p-4 dark:border-amber-400/30 dark:bg-amber-500/15">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">Лист ожидания:</span>
                    <WaitlistStatusBadge status={waitlist.status} />
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Ваша позиция в очереди: <strong>#{waitlist.position}</strong>
                  </p>
                  {waitlist.status === 'invited' ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-brand-800">
                        Освободилось место! Организация приглашает вас принять участие.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" loading={submitting} onClick={() => handleRespondInvite(true)}>
                          Подтвердить
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          loading={submitting}
                          onClick={() => handleRespondInvite(false)}
                        >
                          Отказаться
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      loading={submitting}
                      onClick={handleCancelWaitlist}
                    >
                      Выйти из листа ожидания
                    </Button>
                  )}
                </div>
              ) : !user && isOpenForSignup ? (
                <div className="space-y-2.5">
                  <Link to="/login" state={{ from: `/events/${event.slug}` }}>
                    <Button className="w-full" size="lg">
                      {event.spotsLeft > 0 ? 'Войти, чтобы откликнуться' : 'Войти для листа ожидания'}
                    </Button>
                  </Link>
                  <p className="text-center text-xs text-ink-muted">
                    Нет аккаунта?{' '}
                    <Link to="/register" className="font-semibold text-brand-700 hover:underline">
                      Зарегистрируйтесь
                    </Link>
                  </p>
                </div>
              ) : user?.role === 'organization' && user.organization?.id === event.organizationId ? (
                <div className="space-y-2.5">
                  <p className="rounded-xl bg-brand-50/70 p-3 text-center text-xs font-semibold text-brand-800 dark:bg-brand-500/15 dark:text-brand-200">
                    Это мероприятие вашей организации
                  </p>
                  <Link to="/dashboard/organization?tab=applications" className="block">
                    <Button className="w-full" size="md">
                      Смотреть заявки
                    </Button>
                  </Link>
                  <Link to="/dashboard/organization?tab=events" className="block">
                    <Button variant="outline" className="w-full" size="sm">
                      Управлять мероприятием
                    </Button>
                  </Link>
                </div>
              ) : user?.role === 'organization' ? (
                <div className="space-y-2.5">
                  <p className="rounded-xl bg-surface-muted p-3 text-center text-xs text-ink-muted">
                    Вы вошли как организация. Чтобы создать своё событие или пригласить волонтёров,
                    перейдите в кабинет.
                  </p>
                  <Link to="/dashboard/organization" className="block">
                    <Button variant="outline" className="w-full" size="sm">
                      Кабинет организации
                    </Button>
                  </Link>
                </div>
              ) : user?.role === 'admin' ? (
                <Link to="/founder" className="block">
                  <Button variant="outline" className="w-full" size="md">
                    Кабинет создателя
                  </Button>
                </Link>
              ) : canApply ? (
                <Button className="w-full" size="lg" onClick={() => setApplyOpen(true)}>
                  Откликнуться
                </Button>
              ) : canJoinWaitlist ? (
                <Button
                  variant="secondary"
                  className="w-full border border-brand-200"
                  size="lg"
                  onClick={() => setWaitlistOpen(true)}
                >
                  Встать в лист ожидания
                </Button>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-surface-muted p-3.5 text-center text-xs font-medium text-ink-secondary">
                    {event.status === 'completed' || isEventEnded
                      ? 'Это мероприятие уже завершилось — набор закрыт.'
                      : event.status === 'cancelled'
                        ? 'Мероприятие отменено организатором.'
                        : event.status === 'archived'
                          ? 'Мероприятие перенесено в архив.'
                          : 'Набор на это мероприятие сейчас закрыт.'}
                  </div>
                  <Link to={`/events?category=${event.category}`} className="block">
                    <Button variant="outline" className="w-full" size="sm">
                      Смотреть похожие мероприятия
                    </Button>
                  </Link>
                </div>
              )}

              {/* Add to Calendar Dropdown */}
              <div className="relative">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setCalendarMenuOpen((v) => !v)}
                >
                  <CalendarPlus className="h-4 w-4 text-brand-600" />
                  Добавить в календарь
                </Button>

                {calendarMenuOpen && (
                  <div className="glass-surface mt-2 space-y-1.5 rounded-xl border border-surface-border p-2 shadow-card-hover">
                    <button
                      type="button"
                      onClick={() => {
                        downloadEventIcs(calendarInput, event.slug);
                        setCalendarMenuOpen(false);
                        notify('Файл календаря (.ics) скачан');
                      }}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-500/20 dark:hover:text-brand-200"
                    >
                      <Download className="h-4 w-4 text-brand-600" />
                      Скачать файл .ics (Apple / Outlook)
                    </button>
                    <a
                      href={buildGoogleCalendarUrl(calendarInput)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setCalendarMenuOpen(false)}
                      className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-brand-50 hover:text-brand-800"
                    >
                      <ExternalLink className="h-4 w-4 text-brand-600" />
                      Открыть в Google Calendar
                    </a>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Organizer Card */}
          <Card className="p-6">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-muted">
              <Building2 className="h-4 w-4 text-brand-600" />
              Организатор
            </div>
            <Link
              to={`/organizations/${event.organizationSlug}`}
              className="group flex items-center gap-3.5"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-surface-border bg-white dark:bg-slate-900">
                <OrgAvatar
                  logoUrl={event.organizationLogoUrl}
                  name={event.organizationName}
                  className="h-full w-full"
                  textClassName="text-base"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-ink group-hover:text-brand-700">
                  {event.organizationName}
                </p>
                <div className="mt-1">
                  <VerificationBadge status={event.organizationVerificationStatus} />
                </div>
              </div>
            </Link>
            <Link to={`/organizations/${event.organizationSlug}`} className="mt-4 block">
              <Button variant="outline" size="sm" className="w-full">
                Профиль организации
              </Button>
            </Link>
          </Card>

          {user && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-ink-muted transition-colors hover:bg-surface-muted hover:text-red-600 dark:hover:text-red-400"
            >
              <Flag className="h-3.5 w-3.5" />
              Пожаловаться на мероприятие
            </button>
          )}
        </div>
      </div>

      {/* Apply Modal */}
      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title="Отклик на мероприятие">
        <form onSubmit={handleApply} className="space-y-4">
          <div className="rounded-xl bg-surface-muted p-4 text-sm">
            <p className="font-bold text-ink">{event.title}</p>
            <p className="mt-1 text-xs text-ink-secondary">
              {formatDate(event.startAt)}, {formatTimeRange(event.startAt, event.endAt)} • {event.city}
            </p>
          </div>

          <Input
            label="Ваше имя"
            value={user?.volunteerProfile?.displayName || ''}
            disabled
          />

          {!user?.volunteerProfile?.isMinor && (
            <Input
              label="Контактный телефон для организатора (необязательно)"
              type="tel"
              value={applyPhone}
              onChange={(e) => setApplyPhone(e.target.value)}
              placeholder="+996 XXX XXX XXX"
              hint="Формат Кыргызстана +996. Виден только организатору мероприятия."
            />
          )}

          <Textarea
            label="Сообщение организации (необязательно)"
            value={applyMessage}
            onChange={(e) => setApplyMessage(e.target.value)}
            placeholder="Кратко расскажите о себе, опыте или задайте вопрос координатору..."
          />

          {user?.volunteerProfile?.isMinor && (
            <label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
              <input
                type="checkbox"
                checked={parentalConsent}
                onChange={(e) => setParentalConsent(e.target.checked)}
                required
                className="mt-1 h-4 w-4 rounded border-amber-400 text-brand-600 focus:ring-brand-500"
              />
              <span>
                Подтверждаю соответствие возрастным требованиям ({event.minAge}+) и наличие согласия
                родителей или законных представителей на участие в мероприятии.
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" loading={submitting}>
              Подтвердить отклик
            </Button>
          </div>
        </form>
      </Modal>

      {/* Waitlist Modal */}
      <Modal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        title="Встать в лист ожидания"
      >
        <form onSubmit={handleJoinWaitlist} className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Все места на <strong className="text-ink">{event.title}</strong> сейчас заняты. Если
            кто-то отменит участие, организация сможет пригласить вас в порядке очереди.
          </p>

          {!user?.volunteerProfile?.isMinor && (
            <Input
              label="Контактный телефон (необязательно)"
              type="tel"
              value={waitlistPhone}
              onChange={(e) => setWaitlistPhone(e.target.value)}
              placeholder="+996 XXX XXX XXX"
            />
          )}

          <Textarea
            label="Комментарий организатору (необязательно)"
            value={waitlistMessage}
            onChange={(e) => setWaitlistMessage(e.target.value)}
            placeholder="Укажите, если готовы присоединиться в день мероприятия..."
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" onClick={() => setWaitlistOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" loading={submitting}>
              Записаться в очередь
            </Button>
          </div>
        </form>
      </Modal>

      {/* Report Modal */}
      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Сообщить о нарушении">
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <Select
            label="Причина жалобы"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          >
            <option value="Недостоверная информация">Недостоверная информация</option>
            <option value="Нарушение правил безопасности">Нарушение правил безопасности</option>
            <option value="Спам или реклама">Спам или реклама</option>
            <option value="Другое">Другое</option>
          </Select>
          <Textarea
            label="Подробности"
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Опишите проблему для проверки модератором..."
          />
          <div className="flex justify-end gap-2.5">
            <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="danger" loading={reportLoading}>
              Отправить жалобу
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
