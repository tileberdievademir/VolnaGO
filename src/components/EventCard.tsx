import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, Building2, ArrowRight, BadgeCheck } from 'lucide-react';
import type { EventCardDTO } from '@shared/types';
import { FORMAT_LABELS, getCategoryName } from '@shared/constants';
import { formatDate, formatHours, formatTimeRange, pluralizeSpots } from '@/lib/format';
import { Badge, EventStatusBadge, SafeEventImage } from './ui';

export function EventCard({
  event,
  layout = 'grid',
}: {
  event: EventCardDTO;
  layout?: 'grid' | 'list';
}) {
  const isPublished = event.status === 'published';
  const actionLabel = !isPublished
    ? 'Подробнее'
    : event.spotsLeft > 0
      ? 'Участвовать'
      : 'Лист ожидания';

  if (layout === 'list') {
    return (
      <article className="glass-surface group flex flex-col overflow-hidden rounded-2xl border border-surface-border shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:border-brand-300/80 hover:shadow-card-hover dark:hover:border-brand-400/50 sm:flex-row">
        <Link
          to={`/events/${event.slug}`}
          className="relative block aspect-[16/10] w-full shrink-0 overflow-hidden bg-slate-200 dark:bg-slate-800 sm:aspect-auto sm:w-60"
        >
          <SafeEventImage
            src={event.imageUrl}
            category={event.category}
            alt={event.title}
            className="transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/15" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge
              variant="brand"
              className="bg-white/95 text-brand-800 shadow-xs backdrop-blur-sm dark:bg-slate-900/90 dark:text-brand-200"
            >
              {getCategoryName(event.category)}
            </Badge>
          </div>
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-semibold text-white">
            <span>{formatDate(event.startAt)}</span>
            <span className="rounded-full bg-slate-950/60 px-2 py-0.5">
              {formatHours(event.durationHours)}
            </span>
          </div>
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-3 p-5">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
                <Link
                  to={`/organizations/${event.organizationSlug}`}
                  className="hover:text-brand-600 hover:underline dark:hover:text-brand-300"
                >
                  {event.organizationName}
                </Link>
                {event.organizationVerificationStatus === 'verified' && (
                  <BadgeCheck
                    className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400"
                    aria-label="Проверенная организация"
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="neutral">{FORMAT_LABELS[event.format]}</Badge>
                {!isPublished && <EventStatusBadge status={event.status} />}
              </div>
            </div>

            <Link to={`/events/${event.slug}`} className="block">
              <h3 className="text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-300">
                {event.title}
              </h3>
            </Link>
            <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">{event.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-border pt-3 text-xs font-semibold text-ink-secondary">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                {event.city}, {event.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                {formatTimeRange(event.startAt, event.endAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                {event.status === 'completed' ? (
                  <span>Участвовало: {event.acceptedCount}</span>
                ) : !isPublished ? (
                  <span className="text-ink-muted">Набор закрыт</span>
                ) : event.spotsLeft > 0 ? (
                  <span>Свободно: {pluralizeSpots(event.spotsLeft)}</span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-300">Лист ожидания</span>
                )}
              </span>
            </div>

            <Link
              to={`/events/${event.slug}`}
              className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors ${
                isPublished && event.spotsLeft === 0
                  ? 'text-amber-600 hover:text-amber-700 dark:text-amber-300'
                  : 'text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200'
              }`}
            >
              {actionLabel}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="glass-surface group flex flex-col overflow-hidden rounded-2xl border border-surface-border shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-300/80 hover:shadow-card-hover dark:hover:border-brand-400/50">
      <Link
        to={`/events/${event.slug}`}
        className="relative block aspect-[16/10] overflow-hidden bg-slate-200 dark:bg-slate-800"
      >
        <SafeEventImage
          src={event.imageUrl}
          category={event.category}
          alt={event.title}
          className="transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-slate-950/20" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge
            variant="brand"
            className="bg-white/95 text-brand-800 shadow-xs backdrop-blur-sm dark:bg-slate-900/90 dark:text-brand-200"
          >
            {getCategoryName(event.category)}
          </Badge>
          {!isPublished && <EventStatusBadge status={event.status} />}
        </div>

        <div className="absolute right-3 top-3">
          <Badge
            variant="neutral"
            className="bg-white/95 text-slate-800 shadow-xs backdrop-blur-sm dark:bg-slate-900/90 dark:text-slate-100"
          >
            {FORMAT_LABELS[event.format]}
          </Badge>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs font-semibold text-white">
          <span className="inline-flex items-center gap-1.5 truncate drop-shadow-xs">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-300" />
            {formatDate(event.startAt)}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/55 px-2.5 py-0.5 backdrop-blur-xs">
            <Clock className="h-3 w-3 text-accent-400" />
            {formatHours(event.durationHours)}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-brand-600 dark:text-brand-400" />
          <Link
            to={`/organizations/${event.organizationSlug}`}
            className="truncate hover:text-brand-600 hover:underline dark:hover:text-brand-300"
          >
            {event.organizationName}
          </Link>
          {event.organizationVerificationStatus === 'verified' && (
            <BadgeCheck
              className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400"
              aria-label="Проверенная организация"
            />
          )}
        </div>

        <Link to={`/events/${event.slug}`} className="mb-2 block">
          <h3 className="line-clamp-2 text-lg font-bold leading-snug text-ink transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-300">
            {event.title}
          </h3>
        </Link>

        <p className="mb-4 line-clamp-2 text-sm text-ink-muted">{event.description}</p>

        <div className="mt-auto space-y-2.5 border-t border-surface-border pt-3.5 text-sm text-ink-secondary">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
            <span className="line-clamp-1">
              {event.city}, {event.location}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
              <Users className="h-4 w-4 text-brand-600 dark:text-brand-400" />
              {event.status === 'completed' ? (
                <span>Участвовало: {event.acceptedCount}</span>
              ) : !isPublished ? (
                <span>Набор закрыт</span>
              ) : event.spotsLeft > 0 ? (
                <span>Свободно: {pluralizeSpots(event.spotsLeft)}</span>
              ) : (
                <span className="text-amber-600 dark:text-amber-300">Лист ожидания</span>
              )}
            </span>

            <Link
              to={`/events/${event.slug}`}
              className={`inline-flex items-center gap-1 text-sm font-semibold transition-colors ${
                isPublished && event.spotsLeft === 0
                  ? 'text-amber-600 hover:text-amber-700 dark:text-amber-300'
                  : 'text-brand-600 hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200'
              }`}
            >
              {actionLabel}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
