import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Clock, EyeOff, Medal, ShieldCheck, Trophy, UserPlus } from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { RatingEntryDTO } from '@shared/types';
import { CITIES } from '@shared/constants';
import { formatHours, pluralizeRu } from '@/lib/format';
import {
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  Select,
} from '@/components/ui';

export function RatingPage() {
  const { user } = useAuth();
  const [city, setCity] = useState('all');
  const [entries, setEntries] = useState<RatingEntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQueryString({ city });
      const res = await apiRequest<{ entries: RatingEntryDTO[] }>(`/api/rating${qs}`);
      setEntries(res.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить рейтинг');
    } finally {
      setLoading(false);
    }
  }, [city]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Рейтинг волонтёров</h1>
          <p className="mt-2 text-base text-ink-muted">
            Формируется исключительно по официально подтверждённым волонтёрским часам
          </p>
        </div>

        <div className="w-full sm:w-56">
          <Select label="Фильтр по городу" value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="all">Все города</option>
            {CITIES.filter((c) => c !== 'Онлайн').map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <Card className="mb-6 flex flex-col gap-3 border-brand-200/80 bg-brand-50/70 p-4 dark:border-brand-400/25 dark:bg-brand-500/15 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 text-sm text-brand-950 dark:text-brand-100">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-600 dark:text-brand-400" />
          <div>
            <p className="font-semibold">Приватность и честный подсчёт</p>
            <p className="text-brand-900/80 dark:text-brand-200/90">
              В рейтинге отображаются только публичное имя и подтверждённые организаторами часы.
              Email, телефоны и личные данные скрыты. Вы можете отключить участие в рейтинге в
              настройках приватности кабинета.
            </p>
          </div>
        </div>
        {user?.role === 'volunteer' && (
          <Link
            to="/dashboard/volunteer?tab=privacy"
            className="btn-tactile glass-surface inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand-300/80 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:border-brand-400/35 dark:text-brand-200 dark:hover:bg-brand-500/25"
          >
            <EyeOff className="h-4 w-4" />
            Настройки приватности
          </Link>
        )}
        {user?.role === 'organization' && (
          <Link
            to="/dashboard/organization?tab=volunteers"
            className="btn-tactile glass-surface inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-brand-300/80 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 dark:border-brand-400/35 dark:text-brand-200 dark:hover:bg-brand-500/25"
          >
            <UserPlus className="h-4 w-4" />
            Пригласить волонтёров
          </Link>
        )}
      </Card>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="В рейтинге пока нет записей"
          description="Как только организации подтвердят участие волонтёров, здесь появятся лидеры по подтверждённым часам."
          action={
            !user ? (
              <Link to="/register">
                <Button>Стать волонтёром</Button>
              </Link>
            ) : user.role === 'volunteer' ? (
              <Link to="/events">
                <Button>Найти мероприятие</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="divide-y divide-surface-border">
            {entries.map((entry) => (
              <div
                key={entry.userId}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-base font-extrabold ${
                      entry.rank === 1
                        ? 'bg-amber-100 text-amber-800'
                        : entry.rank === 2
                          ? 'bg-slate-200 text-slate-800'
                          : entry.rank === 3
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-surface-muted text-ink-secondary'
                    }`}
                  >
                    {entry.rank === 1 ? (
                      <Trophy className="h-5 w-5" />
                    ) : entry.rank <= 3 ? (
                      <Medal className="h-5 w-5" />
                    ) : (
                      `#${entry.rank}`
                    )}
                  </div>

                  <div>
                    <span className="font-bold text-ink">{entry.displayName}</span>
                    <p className="text-xs text-ink-muted">{entry.city}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 pl-14 sm:pl-0">
                  <div className="text-left sm:text-right">
                    <div className="flex items-center gap-1.5 text-base font-extrabold text-brand-700">
                      <Clock className="h-4 w-4" />
                      {formatHours(entry.confirmedHours)}
                    </div>
                    <div className="text-xs text-ink-muted">подтверждено</div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="flex items-center gap-1.5 text-base font-bold text-ink">
                      <Award className="h-4 w-4 text-slate-400" />
                      {entry.completedEvents}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {pluralizeRu(entry.completedEvents, 'мероприятие', 'мероприятия', 'мероприятий')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
