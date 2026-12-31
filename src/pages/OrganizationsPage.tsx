import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarCheck, Plus, Search, Settings, ShieldCheck, X } from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { pluralizeRu } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import type { OrganizationSummaryDTO } from '@shared/types';
import { CITIES, DEFAULT_CATEGORIES } from '@shared/constants';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  OrgCardSkeleton,
  Select,
  inputBaseClass,
} from '@/components/ui';
import { OrganizationCard } from '@/components/OrganizationCard';

export function OrganizationsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('all');
  const [focusArea, setFocusArea] = useState('all');

  const [orgs, setOrgs] = useState<OrganizationSummaryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString({ search, city, focusArea });
      const res = await apiRequest<{ organizations: OrganizationSummaryDTO[] }>(
        `/api/organizations${qs}`,
      );
      setOrgs(res.organizations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки организаций');
    } finally {
      setLoading(false);
    }
  }, [search, city, focusArea]);

  useEffect(() => {
    void load();
  }, [load]);

  const verifiedCount = orgs.filter((o) => o.verificationStatus === 'verified').length;
  const totalEventsCount = orgs.reduce((sum, o) => sum + o.eventsCount, 0);
  const hasFilters = Boolean(search.trim() || city !== 'all' || focusArea !== 'all');

  const resetFilters = () => {
    setSearch('');
    setCity('all');
    setFocusArea('all');
  };

  return (
    <div className="container-page py-8 sm:py-12">
      {/* Header + Stats Strip */}
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Организации и фонды</h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            НКО, благотворительные фонды, образовательные центры и городские инициативы Бишкека и
            Кыргызстана
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!loading && !error && (
            <div className="glass-surface flex flex-wrap items-center gap-4 rounded-2xl border border-surface-border px-4 py-2.5 text-sm shadow-soft">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Building2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                {orgs.length} орг.
              </span>
              <span className="h-4 w-px bg-surface-border" />
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                {verifiedCount} проверено
              </span>
              <span className="h-4 w-px bg-surface-border" />
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <CalendarCheck className="h-4 w-4 text-accent-500" />
                {totalEventsCount}{' '}
                {pluralizeRu(totalEventsCount, 'мероприятие', 'мероприятия', 'мероприятий')}
              </span>
            </div>
          )}

          {!user ? (
            <Link to="/register?type=organization">
              <Button size="sm">
                <Plus className="h-4 w-4" />
                Зарегистрировать организацию
              </Button>
            </Link>
          ) : user.role === 'organization' ? (
            <div className="flex flex-wrap gap-2">
              <Link to="/dashboard/organization?tab=profile">
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4" />
                  Моя организация
                </Button>
              </Link>
              <Link to="/dashboard/organization?tab=create">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Создать мероприятие
                </Button>
              </Link>
            </div>
          ) : user.role === 'admin' ? (
            <Link to="/founder">
              <Button size="sm">Управление организациями</Button>
            </Link>
          ) : (
            <Link to="/events">
              <Button size="sm">Найти мероприятие</Button>
            </Link>
          )}
        </div>
      </div>

      {/* Filters Card */}
      <Card className="mb-6 p-4 sm:p-6">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="org-search" className="mb-1.5 block text-sm font-medium text-ink">
              Поиск организации
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="org-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Название или описание..."
                className={`${inputBaseClass} pl-10`}
              />
            </div>
          </div>

          <Select label="Город" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">Все города</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            label="Направление"
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value)}
          >
            <option value="all">Все направления</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        {/* Quick Focus-Area Filter Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-surface-border pt-4">
          <button
            type="button"
            onClick={() => setFocusArea('all')}
            className={`btn-tactile min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold ${
              focusArea === 'all'
                ? 'border-brand-500 bg-brand-600 text-white shadow-xs'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            Все направления
          </button>
          {DEFAULT_CATEGORIES.slice(0, 8).map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setFocusArea(focusArea === c.slug ? 'all' : c.slug)}
              className={`btn-tactile min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold ${
                focusArea === c.slug
                  ? 'border-brand-500 bg-brand-600 text-white shadow-xs'
                  : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
              }`}
            >
              {c.name}
            </button>
          ))}
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-300"
            >
              <X className="h-3.5 w-3.5" />
              Сбросить фильтры
            </button>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <OrgCardSkeleton key={n} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : orgs.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'Организации не найдены' : 'Пока нет подтверждённых организаций'}
          description={
            hasFilters
              ? 'Попробуйте ослабить фильтры или введите другой поисковый запрос.'
              : 'Зарегистрируйте свою НКО, благотворительный фонд или общественную инициативу — после проверки организация появится в каталоге.'
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Сбросить фильтры
              </Button>
            ) : user?.role === 'organization' ? (
              <Link to="/dashboard/organization?tab=profile">
                <Button>Заполнить профиль организации</Button>
              </Link>
            ) : user?.role === 'admin' ? (
              <Link to="/founder">
                <Button>Проверить заявки в кабинете создателя</Button>
              </Link>
            ) : (
              <Link to="/register?type=organization">
                <Button>Зарегистрировать организацию</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((org) => (
            <OrganizationCard key={org.id} org={org} />
          ))}
        </div>
      )}
    </div>
  );
}
