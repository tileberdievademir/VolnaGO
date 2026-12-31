import { useState } from 'react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { AuthUser } from '@shared/types';
import { Button, Card, Input } from '@/components/ui';
import { AdminDashboardPage } from './AdminDashboardPage';

export function FounderPortalPage() {
  const { user, loading: authLoading, setUser, refreshUser } = useAuth();
  const { notify } = useToast();

  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [accessKey, setAccessKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div className="container-page flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  // Already signed in with server-verified founder/admin role -> open Founder Console directly
  if (user?.role === 'admin') {
    return <AdminDashboardPage />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/founder/authenticate', {
        method: 'POST',
        body: {
          email: email.trim(),
          password,
          accessKey: accessKey.trim(),
        },
      });
      setUser(res.user);
      await refreshUser();
      notify('Добро пожаловать в Кабинет создателя VolnaGO!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Доступ отклонён');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-700 to-brand-500 text-white shadow-btn-brand">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">
            Кабинет создателя VolnaGO
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Закрытый доступ исключительно для владельца платформы. Проверка организаций, модерация
            и управление системой.
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                {error}
              </div>
            )}

            <Input
              label="Email создателя"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your-email@example.com"
            />

            <Input
              label="Пароль аккаунта"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 8 символов"
              hint="Если на новой базе аккаунта ещё нет, он создастся автоматически при верном ключе."
            />

            <Input
              label="Секретный ключ создателя"
              type="password"
              required
              autoComplete="off"
              value={accessKey}
              onChange={(e) => setAccessKey(e.target.value)}
              placeholder="Введите FOUNDER_ACCESS_KEY"
            />

            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              <KeyRound className="h-4 w-4" />
              Войти в кабинет создателя
            </Button>
          </form>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-surface-muted p-3.5 text-xs text-ink-muted">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
            <span>
              Ключ проверяется строго на сервере (переменная{' '}
              <code className="font-mono text-ink">FOUNDER_ACCESS_KEY</code> в Vercel). Обычные
              пользователи и организации не могут получить права создателя.
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
}
