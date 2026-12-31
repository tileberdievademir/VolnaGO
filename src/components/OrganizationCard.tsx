import { Link } from 'react-router-dom';
import { ArrowRight, CalendarCheck, MapPin, Star } from 'lucide-react';
import type { OrganizationSummaryDTO } from '@shared/types';
import { getCategoryName } from '@shared/constants';
import { Badge, VerificationBadge } from './ui';

const SLUG_COVERS: Record<string, string> = {
  'zelenyi-bishkek': '/images/events/ecology.jpg',
  'zhyluu-zhurok': '/images/events/charity.jpg',
  'bilim-ordo': '/images/events/education-english.jpg',
  'dos-lapki': '/images/events/animals-dogs.jpg',
  'ala-too-start': '/images/events/sport.jpg',
  'muras-culture': '/images/events/culture.jpg',
};

const FOCUS_COVERS: Record<string, string> = {
  ecology: '/images/events/ecology-park.jpg',
  children: '/images/events/children.jpg',
  elderly: '/images/events/elderly.jpg',
  charity: '/images/events/charity.jpg',
  education: '/images/events/education.jpg',
  animals: '/images/events/animals-cats.jpg',
  medicine: '/images/events/medicine.jpg',
  social: '/images/events/social.jpg',
  culture: '/images/events/culture-archive.jpg',
  sport: '/images/events/sport-morning.jpg',
  other: '/images/events/other.jpg',
};

export function getOrganizationCover(org: { slug: string; focusAreas?: string[] }): string {
  if (SLUG_COVERS[org.slug]) return SLUG_COVERS[org.slug];
  const primaryArea = org.focusAreas?.[0];
  if (primaryArea && FOCUS_COVERS[primaryArea]) {
    return FOCUS_COVERS[primaryArea];
  }
  return '/images/bg/hero-bishkek.jpg';
}

const MONOGRAM_GRADIENTS = [
  'from-brand-700 to-brand-500',
  'from-emerald-800 to-teal-700',
  'from-stone-600 to-brand-700',
  'from-brand-600 to-emerald-700',
  'from-amber-700 to-amber-600',
  'from-teal-800 to-brand-600',
];

function getOrgInitials(name: string): string {
  const cleaned = name.replace(/[«»"'()]/g, ' ').trim();
  const words = cleaned.split(/\s+/).filter((w) => w.length > 0);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase() || 'ОР';
}

function getMonogramGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return MONOGRAM_GRADIENTS[hash % MONOGRAM_GRADIENTS.length];
}

export function OrgAvatar({
  logoUrl,
  name,
  className = 'h-16 w-16',
  textClassName = 'text-lg',
}: {
  logoUrl?: string | null;
  name: string;
  className?: string;
  textClassName?: string;
}) {
  if (logoUrl && logoUrl !== '/favicon.svg') {
    return (
      <img
        src={logoUrl}
        alt={`Логотип ${name}`}
        className={`${className} object-cover`}
      />
    );
  }
  return (
    <div
      aria-label={`Логотип ${name}`}
      className={`${className} flex items-center justify-center bg-gradient-to-br ${getMonogramGradient(name)} font-display font-extrabold tracking-tight text-white select-none ${textClassName}`}
    >
      {getOrgInitials(name)}
    </div>
  );
}

export function OrganizationCard({ org }: { org: OrganizationSummaryDTO }) {
  const coverSrc = getOrganizationCover(org);

  return (
    <Link
      to={`/organizations/${org.slug}`}
      className="glass-surface group flex flex-col overflow-hidden rounded-2xl border border-surface-border shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-300/80 hover:shadow-card-hover dark:hover:border-brand-400/50"
    >
      {/* Visual Thematic Cover Strip */}
      <div className="relative h-32 w-full overflow-hidden bg-surface-muted">
        <img
          src={coverSrc}
          alt={org.name}
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          onError={(e) => {
            if (!e.currentTarget.src.endsWith('/images/bg/hero-bishkek.jpg')) {
              e.currentTarget.src = '/images/bg/hero-bishkek.jpg';
            }
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-slate-950/15" />

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
            {org.organizationType}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <VerificationBadge status={org.verificationStatus} />
        </div>
      </div>

      {/* Content */}
      <div className="relative flex flex-1 flex-col px-5 pb-5 pt-0">
        {/* Elevated overlapping logo */}
        <div className="-mt-8 mb-3 flex items-end justify-between gap-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md dark:border-slate-800 dark:bg-slate-900">
            <OrgAvatar logoUrl={org.logoUrl} name={org.name} className="h-full w-full" textClassName="text-xl" />
          </div>
          {org.averageRating !== null && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/95 px-2.5 py-1 text-xs font-bold text-amber-800 shadow-xs dark:border-amber-400/30 dark:bg-amber-500/20 dark:text-amber-200">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {org.averageRating}
            </span>
          )}
        </div>

        <h2 className="line-clamp-1 text-lg font-bold text-ink transition-colors group-hover:text-brand-600 dark:group-hover:text-brand-300">
          {org.name}
        </h2>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-500 dark:text-brand-400" />
          <span className="truncate">{org.city}</span>
        </p>

        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-secondary">
          {org.description || org.mission || 'Общественная инициатива, открытая для сотрудничества с волонтёрами.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {org.focusAreas.length > 0 ? (
            org.focusAreas.slice(0, 3).map((area) => (
              <Badge key={area} variant="neutral">
                {getCategoryName(area)}
              </Badge>
            ))
          ) : (
            <Badge variant="neutral">Волонтёрская инициатива</Badge>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3.5 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 text-ink-secondary">
            <CalendarCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            Мероприятий: {org.eventsCount}
          </span>
          <span className="inline-flex items-center gap-1 text-brand-600 transition-transform duration-200 group-hover:translate-x-0.5 dark:text-brand-300">
            Профиль
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
