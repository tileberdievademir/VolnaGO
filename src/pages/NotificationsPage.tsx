import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { NotificationDTO } from '@shared/types';
import { formatDateTime } from '@/lib/format';
import { Button, Card, DashboardSkeleton, EmptyState, ErrorState } from '@/components/ui';

export function NotificationsPage() {
  const { refreshUser } = useAuth();
  const { notify } = useToast();
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ notifications: NotificationDTO[] }>('/api/notifications');
      setItems(res.notifications);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки уведомлений');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      await refreshUser();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось обновить статус уведомления', 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      await refreshUser();
      notify('Все уведомления отмечены прочитанными');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось отметить уведомления', 'error');
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="container-page max-w-4xl py-8 sm:py-12">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Уведомления</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Статусы заявок, подтверждение часов и важные обновления мероприятий
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Прочитать все ({unreadCount})
          </Button>
        )}
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Уведомлений пока нет"
          description="Здесь будут появляться новости о ваших заявках, мероприятиях и подтверждённых часах."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card
              key={n.id}
              className={`p-5 transition-colors ${
                n.isRead
                  ? ''
                  : 'border-brand-300/80 bg-brand-50/60 dark:border-brand-400/35 dark:bg-brand-500/15'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      n.isRead
                        ? 'bg-surface-muted text-ink-muted'
                        : 'bg-brand-100 text-brand-700 dark:bg-brand-500/25 dark:text-brand-200'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-ink">{n.title}</h2>
                    <p className="mt-1 text-sm text-ink-secondary">{n.body}</p>
                    <p className="mt-2 text-xs text-ink-muted">{formatDateTime(n.createdAt)}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.link && (
                    <Link to={n.link} onClick={() => !n.isRead && void markRead(n.id)}>
                      <Button variant="secondary" size="sm">
                        Открыть
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  )}
                  {!n.isRead && (
                    <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>
                      Прочитано
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
