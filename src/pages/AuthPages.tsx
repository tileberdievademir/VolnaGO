import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, KeyRound, ShieldCheck, User } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type { AuthUser } from '@shared/types';
import { CITIES, DEFAULT_CATEGORIES, ORGANIZATION_TYPES, ROLE_LABELS } from '@shared/constants';
import { Button, Card, Input, Select, Textarea } from '@/components/ui';

function AlreadySignedInCard({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => Promise<void>;
}) {
  const dashboardPath =
    user.role === 'admin'
      ? '/founder'
      : user.role === 'organization'
        ? '/dashboard/organization'
        : '/dashboard/volunteer';
  const accountName =
    user.organization?.name || user.volunteerProfile?.displayName || user.email;

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <Card className="w-full max-w-md space-y-5 p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100/80 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
          {user.role === 'organization' ? (
            <Building2 className="h-6 w-6" />
          ) : (
            <User className="h-6 w-6" />
          )}
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Вы уже вошли в VolnaGO</h1>
          <p className="mt-2 text-sm text-ink-secondary">
            Текущий аккаунт: <strong>{accountName}</strong> ({ROLE_LABELS[user.role]})
          </p>
        </div>
        <div className="flex flex-col gap-2.5">
          <Link to={dashboardPath}>
            <Button className="w-full" size="lg">
              Перейти в мой кабинет
            </Button>
          </Link>
          <Button variant="outline" className="w-full" onClick={() => void onLogout()}>
            Выйти и сменить аккаунт
          </Button>
        </div>
      </Card>
    </div>
  );
}

export function LoginPage() {
  const { user, setUser, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <AlreadySignedInCard
        user={user}
        onLogout={async () => {
          await logout();
          notify('Вы вышли из аккаунта', 'info');
        }}
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setUser(res.user);
      notify('С возвращением в VolnaGO!');
      if (from) {
        navigate(from, { replace: true });
      } else if (res.user.role === 'admin') {
        navigate('/founder', { replace: true });
      } else if (res.user.role === 'organization') {
        navigate('/dashboard/organization', { replace: true });
      } else {
        navigate('/dashboard/volunteer', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-ink">Вход в VolnaGO</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Войдите, чтобы управлять заявками, мероприятиями и волонтёрскими часами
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
              label="Электронная почта"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            <Input
              label="Пароль"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль"
            />

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-sm font-semibold text-brand-700 hover:underline"
              >
                Забыли пароль?
              </Link>
            </div>

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Войти
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Ещё нет аккаунта?{' '}
            <Link to="/register" className="font-semibold text-brand-700 hover:underline">
              Зарегистрироваться
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { user, setUser, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialType =
    searchParams.get('type') === 'organization' ? 'organization' : 'volunteer';
  const [accountType, setAccountType] = useState<'volunteer' | 'organization'>(initialType);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [city, setCity] = useState('Бишкек');
  const [organizationType, setOrganizationType] = useState<string>(ORGANIZATION_TYPES[0]);
  const [orgDescription, setOrgDescription] = useState('');
  const [orgPhone, setOrgPhone] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [isMinor, setIsMinor] = useState(false);
  const [parentalConsentConfirmed, setParentalConsentConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return (
      <AlreadySignedInCard
        user={user}
        onLogout={async () => {
          await logout();
          notify('Вы вышли из аккаунта', 'info');
        }}
      />
    );
  }

  const toggleArea = (slug: string) => {
    setSelectedAreas((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug],
    );
  };

  if (user) {
    return (
      <AlreadySignedInCard
        user={user}
        onLogout={async () => {
          await logout();
          notify('Вы вышли из аккаунта — теперь можно зарегистрировать новый', 'info');
        }}
      />
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: {
          email,
          password,
          accountType,
          displayName,
          city,
          ...(accountType === 'organization'
            ? {
                organizationType,
                ...(orgDescription.trim() ? { description: orgDescription.trim() } : {}),
                ...(orgPhone.trim() ? { contactPhone: orgPhone.trim() } : {}),
                ...(selectedAreas.length > 0 ? { focusAreas: selectedAreas } : {}),
              }
            : {
                isMinor,
                parentalConsentConfirmed,
                ...(selectedAreas.length > 0 ? { volunteerDirections: selectedAreas } : {}),
              }),
        },
      });
      setUser(res.user);
      notify('Аккаунт успешно создан! Добро пожаловать в VolnaGO.');
      navigate(
        accountType === 'organization' ? '/dashboard/organization' : '/dashboard/volunteer',
        { replace: true },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <div className="w-full max-w-lg space-y-5">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-ink">Создать аккаунт</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Выберите роль, чтобы начать участвовать в мероприятиях или публиковать их
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          {/* Role selector */}
          <div className="mb-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountType('volunteer')}
              className={`btn-tactile flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all ${
                accountType === 'volunteer'
                  ? 'border-brand-500 bg-brand-50/80 text-brand-900 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-100'
                  : 'glass-surface border-surface-border text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              <User className="h-6 w-6 text-brand-600 dark:text-brand-400" />
              <span className="text-sm font-bold">Я волонтёр</span>
              <span className="text-xs text-ink-muted">Ищу мероприятия и часы</span>
            </button>

            <button
              type="button"
              onClick={() => setAccountType('organization')}
              className={`btn-tactile flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all ${
                accountType === 'organization'
                  ? 'border-brand-500 bg-brand-50/80 text-brand-900 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-100'
                  : 'glass-surface border-surface-border text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              <Building2 className="h-6 w-6 text-brand-600 dark:text-brand-400" />
              <span className="text-sm font-bold">Я организация</span>
              <span className="text-xs text-ink-muted">НКО, фонд, инициатива</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                {error}
              </div>
            )}

            <Input
              label={accountType === 'organization' ? 'Название организации' : 'Публичное имя'}
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={
                accountType === 'organization'
                  ? 'Например: Фонд «Добрый Бишкек»'
                  : 'Например: Азамат Касымов'
              }
            />

            {accountType === 'organization' && (
              <>
                <Select
                  label="Тип организации"
                  value={organizationType}
                  onChange={(e) => setOrganizationType(e.target.value)}
                >
                  {ORGANIZATION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Контактный телефон (+996, необязательно)"
                  type="tel"
                  value={orgPhone}
                  onChange={(e) => setOrgPhone(e.target.value)}
                  placeholder="+996 555 123 456"
                />

                <Textarea
                  label="Кратко об организации (необязательно)"
                  value={orgDescription}
                  onChange={(e) => setOrgDescription(e.target.value)}
                  placeholder="Чем занимается ваша организация и в каких инициативах нужна помощь волонтёров..."
                />
              </>
            )}

            <Select label="Город" value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.filter((c) => c !== 'Онлайн').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>

            <Input
              label="Электронная почта"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />

            <Input
              label="Пароль"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 8 символов"
              hint="Используйте не менее 8 символов"
            />

            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                {accountType === 'organization'
                  ? 'Направления деятельности (необязательно)'
                  : 'Интересные направления волонтёрства (необязательно)'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_CATEGORIES.slice(0, 8).map((cat) => {
                  const active = selectedAreas.includes(cat.slug);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => toggleArea(cat.slug)}
                      className={`btn-tactile min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold ${
                        active
                          ? 'border-brand-500 bg-brand-600 text-white shadow-xs'
                          : 'border-surface-border bg-surface-muted text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {accountType === 'volunteer' && (
              <div className="space-y-2.5 rounded-xl border border-surface-border bg-surface-muted p-4 text-sm">
                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={isMinor}
                    onChange={(e) => setIsMinor(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-ink-secondary">
                    Мне меньше 18 лет (автоматически включаются усиленные настройки приватности)
                  </span>
                </label>

                {isMinor && (
                  <label className="flex items-start gap-2.5 pl-6">
                    <input
                      type="checkbox"
                      checked={parentalConsentConfirmed}
                      onChange={(e) => setParentalConsentConfirmed(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span className="text-xs text-ink-muted">
                      У меня есть согласие родителей или законных представителей на участие в
                      волонтёрской деятельности.
                    </span>
                  </label>
                )}
              </div>
            )}

            {accountType === 'organization' && (
              <div className="flex items-start gap-2.5 rounded-xl border border-brand-200/70 bg-brand-50/70 p-3.5 text-xs text-brand-900 dark:border-brand-400/25 dark:bg-brand-500/15 dark:text-brand-200">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                <span>
                  После регистрации ваша организация получит статус «На проверке» и сможет
                  пройти верификацию администраторами VolnaGO.
                </span>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              Зарегистрироваться
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Уже есть аккаунт?{' '}
            <Link to="/login" className="font-semibold text-brand-700 hover:underline">
              Войти
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; devResetToken?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; devResetToken?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', body: { email } },
      );
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка запроса');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="mb-5 text-center">
          <KeyRound className="mx-auto mb-3 h-10 w-10 text-brand-600" />
          <h1 className="text-2xl font-extrabold text-ink">Восстановление доступа</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Укажите email, привязанный к вашему аккаунту
          </p>
        </div>

        {result ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900 dark:border-brand-400/30 dark:bg-brand-500/15 dark:text-brand-100">
              {result.message}
            </div>
            {result.devResetToken && (
              <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 text-xs text-brand-950 dark:border-brand-400/25 dark:bg-brand-500/10 dark:text-brand-200">
                <p className="font-semibold">Ссылка для смены пароля сформирована:</p>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(result.devResetToken)}`}
                  className="mt-2 inline-block font-semibold text-brand-600 underline dark:text-brand-300"
                >
                  Перейти к установке нового пароля →
                </Link>
              </div>
            )}
            <Link to="/login" className="block">
              <Button variant="outline" className="w-full">
                Вернуться ко входу
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}
            <Input
              label="Электронная почта"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
            <Button type="submit" className="w-full" loading={loading}>
              Отправить инструкцию
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { token, newPassword },
      });
      notify('Пароль обновлён! Войдите с новым паролем.');
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить пароль');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex min-h-[calc(100vh-14rem)] items-center justify-center py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="mb-2 text-2xl font-extrabold text-ink">Новый пароль</h1>
        <p className="mb-5 text-sm text-ink-muted">
          Введите токен восстановления и задайте новый надёжный пароль
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <Input
            label="Токен восстановления"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <Input
            label="Новый пароль"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Минимум 8 символов"
          />
          <Button type="submit" className="w-full" loading={loading}>
            Сохранить пароль
          </Button>
        </form>
      </Card>
    </div>
  );
}
