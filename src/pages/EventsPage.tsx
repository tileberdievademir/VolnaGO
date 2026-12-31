import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  List,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { EventCardDTO, OrganizationSummaryDTO, PaginatedResponse } from '@shared/types';
import { CITIES, DEFAULT_CATEGORIES, FORMAT_LABELS, getCategoryName } from '@shared/constants';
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

function getTodayIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bishkek',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value || '01';
  return `${g('year')}-${g('month')}-${g('day')}`;
}

function getPlusDaysIso(days: number): string {
  const d = new Date(Date.now() + days * 86400000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bishkek',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value || '01';
  return `${g('year')}-${g('month')}-${g('day')}`;
}

export function EventsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(searchParams.get('city') || 'all');
  const [format, setFormat] = useState(searchParams.get('format') || 'all');
  const [organizationId, setOrganizationId] = useState(searchParams.get('organizationId') || 'all');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [onlyAvailable, setOnlyAvailable] = useState(searchParams.get('onlyAvailable') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'date_asc');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(
      (searchParams.get('city') && searchParams.get('city') !== 'all') ||
        (searchParams.get('organizationId') && searchParams.get('organizationId') !== 'all') ||
        searchParams.get('dateFrom') ||
        searchParams.get('dateTo'),
    ),
  );

  const [organizations, setOrganizations] = useState<OrganizationSummaryDTO[]>([]);
  const [data, setData] = useState<PaginatedResponse<EventCardDTO> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce search input for smooth typing without flickering API requests
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void apiRequest<{ organizations: OrganizationSummaryDTO[] }>('/api/organizations')
      .then((res) => setOrganizations(res.organizations))
      .catch((err) => {
        console.warn(
          '[VolnaGO EventsPage] Не удалось загрузить список организаций для фильтра:',
          err instanceof Error ? err.message : err,
        );
      });
  }, []);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString({
        search: debouncedSearch,
        category,
        city,
        format,
        organizationId,
        status,
        dateFrom,
        dateTo,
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
  }, [
    debouncedSearch,
    category,
    city,
    format,
    organizationId,
    status,
    dateFrom,
    dateTo,
    onlyAvailable,
    sort,
    page,
  ]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    if (category !== 'all') next.set('category', category);
    if (city !== 'all') next.set('city', city);
    if (format !== 'all') next.set('format', format);
    if (organizationId !== 'all') next.set('organizationId', organizationId);
    if (status !== 'all') next.set('status', status);
    if (dateFrom) next.set('dateFrom', dateFrom);
    if (dateTo) next.set('dateTo', dateTo);
    if (onlyAvailable) next.set('onlyAvailable', 'true');
    if (sort !== 'date_asc') next.set('sort', sort);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
    void fetchEvents();
  }, [
    fetchEvents,
    debouncedSearch,
    category,
    city,
    format,
    organizationId,
    status,
    dateFrom,
    dateTo,
    onlyAvailable,
    sort,
    page,
    setSearchParams,
  ]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('all');
    setCity('all');
    setFormat('all');
    setOrganizationId('all');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
    setOnlyAvailable(false);
    setSort('date_asc');
    setPage(1);
  };

  const todayIso = getTodayIso();
  const weekIso = getPlusDaysIso(7);
  const isThisWeekActive = dateFrom === todayIso && dateTo === weekIso;

  const toggleThisWeek = () => {
    if (isThisWeekActive) {
      setDateFrom('');
      setDateTo('');
    } else {
      setDateFrom(todayIso);
      setDateTo(weekIso);
    }
    setPage(1);
  };

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (debouncedSearch.trim()) {
      chips.push({
        key: 'search',
        label: `Поиск: «${debouncedSearch.trim()}»`,
        clear: () => {
          setSearchInput('');
          setDebouncedSearch('');
          setPage(1);
        },
      });
    }
    if (category !== 'all') {
      chips.push({
        key: 'category',
        label: `Направление: ${getCategoryName(category)}`,
        clear: () => {
          setCategory('all');
          setPage(1);
        },
      });
    }
    if (city !== 'all') {
      chips.push({
        key: 'city',
        label: `Город: ${city}`,
        clear: () => {
          setCity('all');
          setPage(1);
        },
      });
    }
    if (format !== 'all') {
      chips.push({
        key: 'format',
        label: `Формат: ${FORMAT_LABELS[format as keyof typeof FORMAT_LABELS] || format}`,
        clear: () => {
          setFormat('all');
          setPage(1);
        },
      });
    }
    if (organizationId !== 'all') {
      const orgName = organizations.find((o) => o.id === organizationId)?.name || 'Организация';
      chips.push({
        key: 'org',
        label: orgName,
        clear: () => {
          setOrganizationId('all');
          setPage(1);
        },
      });
    }
    if (status !== 'all') {
      chips.push({
        key: 'status',
        label: status === 'published' ? 'Открыт набор' : 'Завершённые',
        clear: () => {
          setStatus('all');
          setPage(1);
        },
      });
    }
    if (dateFrom || dateTo) {
      chips.push({
        key: 'date',
        label: isThisWeekActive
          ? 'Ближайшие 7 дней'
          : `Даты: ${dateFrom || '...'} — ${dateTo || '...'}`,
        clear: () => {
          setDateFrom('');
          setDateTo('');
          setPage(1);
        },
      });
    }
    if (onlyAvailable) {
      chips.push({
        key: 'avail',
        label: 'Есть свободные места',
        clear: () => {
          setOnlyAvailable(false);
          setPage(1);
        },
      });
    }
    return chips;
  }, [
    debouncedSearch,
    category,
    city,
    format,
    organizationId,
    organizations,
    status,
    dateFrom,
    dateTo,
    isThisWeekActive,
    onlyAvailable,
  ]);

  const hasFilters = activeFilterChips.length > 0 || sort !== 'date_asc';
  const openSpotsOnPage = useMemo(
    () => (data?.items || []).reduce((sum, ev) => sum + (ev.status === 'published' ? ev.spotsLeft : 0), 0),
    [data],
  );

  return (
    <div className="container-page py-8 sm:py-12">
      {/* Header + Live Counters + Role CTA */}
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Каталог мероприятий</h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Выбирайте волонтёрские акции по направлению, городу, формату, дате и наличию свободных
            мест
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!loading && data && (
            <div className="glass-surface flex flex-wrap items-center gap-4 rounded-2xl border border-surface-border px-4 py-2.5 text-sm shadow-soft">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <CalendarCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                Найдено: {data.total}
              </span>
              <span className="h-4 w-px bg-surface-border" />
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Users className="h-4 w-4 text-accent-500" />
                Свободных мест на стр.: {openSpotsOnPage}
              </span>
            </div>
          )}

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
      </div>

      {/* 1-Click Category Ribbon */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setCategory('all');
            setPage(1);
          }}
          className={`btn-tactile min-h-[38px] shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${
            category === 'all'
              ? 'border-brand-500 bg-brand-600 text-white shadow-btn-brand'
              : 'glass-surface border-surface-border text-ink-secondary hover:text-ink'
          }`}
        >
          Все направления
        </button>
        {DEFAULT_CATEGORIES.map((c) => (
          <button
            key={c.slug}
            type="button"
            onClick={() => {
              setCategory(category === c.slug ? 'all' : c.slug);
              setPage(1);
            }}
            className={`btn-tactile min-h-[38px] shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${
              category === c.slug
                ? 'border-brand-500 bg-brand-600 text-white shadow-btn-brand'
                : 'glass-surface border-surface-border text-ink-secondary hover:text-ink'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* Search + Quick Presets + Expandable Detailed Filters */}
      <Card className="mb-6 p-4 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              id="events-search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Поиск по названию, описанию, парку или организации..."
              className={`${inputBaseClass} pl-10`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={showAdvanced ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowAdvanced((v) => !v)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Фильтры
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>

            <div className="glass-surface inline-flex rounded-xl border border-surface-border p-1">
              <button
                type="button"
                aria-label="Показать сеткой"
                title="Сетка"
                onClick={() => setViewMode('grid')}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-brand-600 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Показать списком"
                title="Список"
                onClick={() => setViewMode('list')}
                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-brand-600 text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 1-Click Quick Presets */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyAvailable((v) => !v);
              setPage(1);
            }}
            className={`btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              onlyAvailable
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-200'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Только со свободными местами
          </button>

          <button
            type="button"
            onClick={toggleThisWeek}
            className={`btn-tactile inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isThisWeekActive
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-200'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" />
            На этой неделе
          </button>

          <button
            type="button"
            onClick={() => {
              setFormat(format === 'online' ? 'all' : 'online');
              setPage(1);
            }}
            className={`btn-tactile inline-flex min-h-[34px] items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              format === 'online'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-200'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            Онлайн
          </button>

          <button
            type="button"
            onClick={() => {
              setFormat(format === 'offline' ? 'all' : 'offline');
              setPage(1);
            }}
            className={`btn-tactile inline-flex min-h-[34px] items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              format === 'offline'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-200'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            Офлайн
          </button>

          <button
            type="button"
            onClick={() => {
              setStatus(status === 'published' ? 'all' : 'published');
              setPage(1);
            }}
            className={`btn-tactile inline-flex min-h-[34px] items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              status === 'published'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-200'
                : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
            }`}
          >
            Открыт набор
          </button>

          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="events-sort" className="hidden text-xs font-medium text-ink-muted sm:inline">
              Сортировка:
            </label>
            <select
              id="events-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="min-h-[36px] rounded-xl border border-surface-border bg-white/90 px-3 py-1 text-xs font-semibold text-ink focus:border-brand-500 focus:outline-none dark:bg-slate-900/80"
            >
              <option value="date_asc">Сначала ближайшие</option>
              <option value="newest">Сначала новые</option>
              <option value="date_desc">По дате (поздние)</option>
              <option value="duration_desc">По длительности</option>
              <option value="spots_desc">По числу мест</option>
            </select>
          </div>
        </div>

        {/* Advanced Filter Grid */}
        {showAdvanced && (
          <div className="mt-4 grid gap-3.5 border-t border-surface-border pt-4 sm:grid-cols-2 lg:grid-cols-5">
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
              <label htmlFor="events-date-from" className="mb-1.5 block text-sm font-medium text-ink">
                Дата от
              </label>
              <input
                id="events-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className={inputBaseClass}
              />
            </div>

            <div>
              <label htmlFor="events-date-to" className="mb-1.5 block text-sm font-medium text-ink">
                Дата до
              </label>
              <input
                id="events-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className={inputBaseClass}
              />
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-surface-border pt-3.5">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-100/80 px-3 py-1 text-xs font-semibold text-brand-800 transition-colors hover:bg-brand-200/80 dark:bg-brand-500/25 dark:text-brand-200"
              >
                <span>{chip.label}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить все
            </button>
          </div>
        )}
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
          title={hasFilters ? 'Мероприятия не найдены' : 'Пока нет опубликованных мероприятий'}
          description={
            hasFilters
              ? 'По выбранным параметрам пока нет подходящих мероприятий. Попробуйте ослабить фильтры.'
              : 'Организации и инициативы скоро опубликуют здесь первые волонтёрские акции. Вы можете стать первыми!'
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={resetFilters}>
                Сбросить все фильтры
              </Button>
            ) : user?.role === 'organization' ? (
              <Link to="/dashboard/organization?tab=create">
                <Button>Создать первое мероприятие</Button>
              </Link>
            ) : !user ? (
              <Link to="/register?type=organization">
                <Button>Зарегистрировать организацию</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {viewMode === 'list' ? (
            <div className="space-y-4">
              {data.items.map((ev) => (
                <EventCard key={ev.id} event={ev} layout="list" />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((ev) => (
                <EventCard key={ev.id} event={ev} layout="grid" />
              ))}
            </div>
          )}
          <Pagination page={data.page} totalPages={data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
