import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Plus, RotateCcw, Search } from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { EventCardDTO, OrganizationSummaryDTO, PaginatedResponse } from '@shared/types';
import { CITIES, DEFAULT_CATEGORIES, FORMAT_LABELS } from '@shared/constants';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  EventCardSkeleton,
  Pagination,
  Select,
  inputBaseClass,
} from '@/components/ui';
import { EventCard } from '@/components/EventCard';

export function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(searchParams.get('city') || 'all');
  const [format, setFormat] = useState(searchParams.get('format') || 'all');
  const [organizationId, setOrganizationId] = useState(searchParams.get('organizationId') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [onlyAvailable, setOnlyAvailable] = useState(searchParams.get('onlyAvailable') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date_asc');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [organizations, setOrganizations] = useState<OrganizationSummaryDTO[]>([]);
  const [data, setData] = useState<PaginatedResponse<EventCardDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void apiRequest<{ organizations: OrganizationSummaryDTO[] }>('/api/organizations')
      .then((res) => setOrganizations(res.organizations))
      .catch((err) => {
        console.warn(
          '[VolunGo EventsPage] Не удалось загрузить список организаций для фильтра:',
          err instanceof Error ? err.message : err,
        );
      });
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString({
        search,
        category,
        city,
        format,
        organizationId,
        status,
        dateFrom,
        onlyAvailable: onlyAvailable ? 'true' : undefined,
        sort,
        page,
        pageSize: 9,
      });
      const res = await apiRequest<PaginatedResponse<EventCardDTO>>(`/api/events${qs}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить каталог мероприятий');
    } finally {
      setLoading(false);
    }
  }, [search, category, city, format, organizationId, status, dateFrom, onlyAvailable, sort, page]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('search', search.trim());
    if (category !== 'all') next.set('category', category);
    if (city !== 'all') next.set('city', city);
    if (format !== 'all') next.set('format', format);
    if (organizationId !== 'all') next.set('organizationId', organizationId);
    if (status !== 'all') next.set('status', status);
    if (dateFrom) next.set('dateFrom', dateFrom);
    if (onlyAvailable) next.set('onlyAvailable', 'true');
    if (sort !== 'date_asc') next.set('sort', sort);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
    void fetchEvents();
  }, [
    fetchEvents,
    search,
    category,
    city,
    format,
    organizationId,
    status,
    dateFrom,
    onlyAvailable,
    sort,
    page,
    setSearchParams,
  ]);

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setCity('all');
    setFormat('all');
    setOrganizationId('all');
    setStatus('all');
    setDateFrom('');
    setOnlyAvailable(false);
    setSort('date_asc');
    setPage(1);
  };

  const hasFilters =
    search.trim() !== '' ||
    category !== 'all' ||
    city !== 'all' ||
    format !== 'all' ||
    organizationId !== 'all' ||
    status !== 'all' ||
    dateFrom !== '' ||
    onlyAvailable ||
    sort !== 'date_asc';

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Каталог мероприятий</h1>
          <p className="mt-2 text-base text-ink-muted">
            Выбирайте волонтёрские акции по направлению, городу, организации, дате и наличию мест
          </p>
        </div>
        {user?.role === 'organization' && (
          <Link to="/dashboard/organization?tab=create">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Создать мероприятие
            </Button>
          </Link>
        )}
        {user?.role === 'volunteer' && (
          <Link to="/dashboard/volunteer?tab=applications">
            <Button variant="outline" size="sm">
              Мои заявки
            </Button>
          </Link>
        )}
      </div>

      {/* Filters Panel */}
      <Card className="mb-8 p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <Filter className="h-4 w-4 text-brand-600" />
            Поиск и фильтры
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить все
            </button>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="events-search" className="mb-1.5 block text-sm font-medium text-ink">
              Поиск по названию, описанию или месту
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="events-search"
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Например: посадка деревьев, приют, обучение..."
                className={`${inputBaseClass} pl-10`}
              />
            </div>
          </div>

          <Select
            label="Категория"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Все категории</option>
            {DEFAULT_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Город"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Все города</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            label="Формат"
            value={format}
            onChange={(e) => {
              setFormat(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Любой формат</option>
            {Object.entries(FORMAT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </Select>

          <Select
            label="Организация"
            value={organizationId}
            onChange={(e) => {
              setOrganizationId(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Все организации</option>
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </Select>

          <Select
            label="Статус"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">Все актуальные</option>
            <option value="published">Открыт набор</option>
            <option value="completed">Завершённые</option>
          </Select>

          <div>
            <label htmlFor="events-date" className="mb-1.5 block text-sm font-medium text-ink">
              Дата начиная с
            </label>
            <input
              id="events-date"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className={inputBaseClass}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-surface-border pt-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => {
                  setOnlyAvailable(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Только со свободными местами
            </label>
            <span className="text-sm text-ink-muted">
              {data ? `Найдено: ${data.total}` : 'Загрузка...'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <label htmlFor="events-sort" className="text-sm font-medium text-ink-secondary">
              Сортировка:
            </label>
            <select
              id="events-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="min-h-[40px] rounded-xl border border-surface-border bg-white/90 px-3 py-1.5 text-sm text-ink focus:border-brand-500 focus:outline-none dark:bg-slate-900/80"
            >
              <option value="date_asc">Сначала ближайшие</option>
              <option value="newest">Сначала новые</option>
              <option value="date_desc">По дате (поздние)</option>
              <option value="duration_desc">По длительности</option>
              <option value="spots_desc">По числу мест</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <EventCardSkeleton key={n} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={fetchEvents} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="Мероприятия не найдены"
          description="По выбранным параметрам пока нет подходящих мероприятий. Попробуйте ослабить фильтры."
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Сбросить все фильтры
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
