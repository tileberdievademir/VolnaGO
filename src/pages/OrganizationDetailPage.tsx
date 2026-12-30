import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Globe, Lock, Mail, MapPin, Phone, ShieldCheck, Star } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type {
  EventCardDTO,
  OrganizationSummaryDTO,
  ProtectedContactsDTO,
  ReviewDTO,
} from '@shared/types';
import { getCategoryName } from '@shared/constants';
import { formatDate } from '@/lib/format';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  EventDetailSkeleton,
  VerificationBadge,
} from '@/components/ui';
import { EventCard } from '@/components/EventCard';
import { getOrganizationCover, OrgAvatar } from '@/components/OrganizationCard';

export function OrganizationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();

  const [org, setOrg] = useState<OrganizationSummaryDTO | null>(null);
  const [events, setEvents] = useState<EventCardDTO[]>([]);
  const [reviews, setReviews] = useState<ReviewDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<ProtectedContactsDTO | null>(null);
  const [contactsLoading, setContactsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{
        organization: OrganizationSummaryDTO;
        events: EventCardDTO[];
        reviews: ReviewDTO[];
      }>(`/api/organizations/${slug}`);
      setOrg(res.organization);
      setEvents(res.events);
      setReviews(res.reviews);
      setContacts(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Организация не найдена');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRevealContacts = async () => {
    if (!org) return;
    if (!user) {
      navigate('/login', { state: { from: `/organizations/${org.slug}` } });
      return;
    }
    setContactsLoading(true);
    try {
      const res = await apiRequest<{ contacts: ProtectedContactsDTO }>(
        `/api/organizations/${org.id}/contacts`,
      );
      setContacts(res.contacts);
      if (!res.contacts.allowed && res.contacts.reason) {
        notify(res.contacts.reason, 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось загрузить контакты', 'error');
    } finally {
      setContactsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-12">
        <EventDetailSkeleton />
      </div>
    );
  }

  if (error || !org) {
    return (
      <div className="container-page py-12">
        <ErrorState
          message={error || 'Организация не найдена'}
          onRetry={load}
          onBack={() => navigate('/organizations')}
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/organizations"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-secondary hover:text-brand-700 dark:hover:text-brand-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Все организации
        </Link>

        {user?.role === 'organization' && user.organization?.id === org.id && (
          <div className="flex flex-wrap gap-2">
            <Link to="/dashboard/organization?tab=profile">
              <Button variant="outline" size="sm">
                Редактировать профиль
              </Button>
            </Link>
            <Link to="/dashboard/organization?tab=create">
              <Button size="sm">Создать мероприятие</Button>
            </Link>
          </div>
        )}
      </div>

      <Card className="mb-8 overflow-hidden">
        {/* Visual Cover Banner */}
        <div className="relative h-40 w-full overflow-hidden bg-surface-muted sm:h-52">
          <img
            src={getOrganizationCover(org)}
            alt={org.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent" />
          <div className="absolute right-4 top-4 flex flex-wrap gap-2">
            <VerificationBadge status={org.verificationStatus} />
            <span className="rounded-full bg-slate-950/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              {org.organizationType}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            <div className="-mt-16 h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg dark:border-slate-900 dark:bg-slate-900 sm:-mt-20 sm:h-28 sm:w-28">
              <OrgAvatar
                logoUrl={org.logoUrl}
                name={org.name}
                className="h-full w-full"
                textClassName="text-3xl"
              />
            </div>
            <div className="flex-1 space-y-2.5">
              <h1 className="text-2xl font-extrabold text-ink sm:text-4xl">{org.name}</h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  {org.city}
                  {org.address ? `, ${org.address}` : ''}
                </span>
                {org.website && (
                  <a
                    href={org.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-brand-600 hover:underline dark:text-brand-300"
                  >
                    <Globe className="h-4 w-4" />
                    Веб-сайт
                  </a>
                )}
                {org.socialLinks?.telegram && (
                  <a
                    href={org.socialLinks.telegram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-600 hover:underline dark:text-brand-300"
                  >
                    Telegram
                  </a>
                )}
                {org.socialLinks?.instagram && (
                  <a
                    href={org.socialLinks.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-brand-600 hover:underline dark:text-brand-300"
                  >
                    Instagram
                  </a>
                )}
                {org.averageRating !== null && (
                  <span className="inline-flex items-center gap-1 font-bold text-ink">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {org.averageRating} ({org.reviewsCount} отз.)
                  </span>
                )}
              </div>

              {org.focusAreas.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {org.focusAreas.map((area) => (
                    <Badge key={area} variant="brand">
                      {getCategoryName(area)}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-6 border-t border-surface-border pt-6 md:grid-cols-2">
          <div>
            <h2 className="mb-2 text-lg font-bold text-ink">Об организации</h2>
            <p className="whitespace-pre-line text-base leading-relaxed text-ink-secondary">
              {org.description || 'Описание ещё не добавлено.'}
            </p>
          </div>
          <div className="space-y-4">
            {org.mission && (
              <div>
                <h2 className="mb-2 text-lg font-bold text-ink">Миссия</h2>
                <p className="text-base leading-relaxed text-ink-secondary">{org.mission}</p>
              </div>
            )}

            <div className="rounded-xl bg-surface-muted p-4 text-sm text-ink-secondary">
              <div className="mb-1 flex items-center gap-2 font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-brand-600" />
                Статус проверки на платформе
              </div>
              {org.verificationStatus === 'verified'
                ? 'Организация прошла проверку администраторами VolunGo.'
                : org.verificationStatus === 'rejected'
                  ? 'Проверка организации не пройдена.'
                  : 'Организация находится на этапе проверки администраторами.'}
            </div>

            {/* Protected Contacts */}
            <div className="rounded-xl border border-surface-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink">Контактные данные</span>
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
                  <div className="mt-3 space-y-1.5 text-sm">
                    {contacts.organizationPhone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-brand-600" />
                        <a
                          href={`tel:${contacts.organizationPhone}`}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {contacts.organizationPhone}
                        </a>
                      </p>
                    )}
                    {contacts.organizationEmail && (
                      <p className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-brand-600" />
                        <a
                          href={`mailto:${contacts.organizationEmail}`}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {contacts.organizationEmail}
                        </a>
                      </p>
                    )}
                    {contacts.socialLinks?.telegram && (
                      <p className="text-sm">
                        Telegram:{' '}
                        <a
                          href={contacts.socialLinks.telegram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {contacts.socialLinks.telegram}
                        </a>
                      </p>
                    )}
                    {contacts.socialLinks?.instagram && (
                      <p className="text-sm">
                        Instagram:{' '}
                        <a
                          href={contacts.socialLinks.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {contacts.socialLinks.instagram}
                        </a>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-amber-800">{contacts.reason}</p>
                )
              ) : (
                <p className="mt-2 text-xs text-ink-muted">
                  {user
                    ? 'Нажмите «Показать контакты», чтобы увидеть телефон, email и соцсети организации.'
                    : 'Войдите в аккаунт и нажмите «Показать контакты», чтобы увидеть контакты организации.'}
                </p>
              )}
            </div>
          </div>
        </div>
        </div>
      </Card>

      <section className="mb-10">
        <h2 className="mb-5 text-2xl font-extrabold text-ink">
          Мероприятия организации ({events.length})
        </h2>
        {events.length === 0 ? (
          <EmptyState
            title="Пока нет опубликованных мероприятий"
            description="Организация ещё не разместила активные волонтёрские события."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-extrabold text-ink">
          Отзывы волонтёров ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <Card className="p-6 text-sm text-ink-muted">
            Отзывы появятся после того, как участники завершённых мероприятий поделятся своим опытом.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <Card key={rev.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-ink">{rev.authorName}</p>
                    {rev.eventTitle && <p className="text-xs text-ink-muted">{rev.eventTitle}</p>}
                  </div>
                  <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-sm font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {rev.rating}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{rev.comment}</p>
                <p className="mt-2 text-xs text-ink-muted">{formatDate(rev.createdAt)}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
