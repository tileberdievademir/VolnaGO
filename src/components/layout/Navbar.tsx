import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Menu, X, LogOut, LayoutDashboard, Shield, Sun, Moon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui';

const baseNavLinks = [
  { to: '/', label: 'Главная', end: true },
  { to: '/events', label: 'Мероприятия' },
  { to: '/organizations', label: 'Организации' },
  { to: '/rating', label: 'Рейтинг' },
  { to: '/verify', label: 'Проверка часов' },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks =
    user?.role === 'organization'
      ? [
          baseNavLinks[0],
          baseNavLinks[1],
          baseNavLinks[2],
          { to: '/volunteers', label: 'Волонтёры' },
          baseNavLinks[3],
          baseNavLinks[4],
        ]
      : baseNavLinks;

  const dashboardPath =
    user?.role === 'admin'
      ? '/founder'
      : user?.role === 'organization'
        ? '/dashboard/organization'
        : '/dashboard/volunteer';

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    notify('Вы вышли из аккаунта', 'info');
    navigate('/');
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-surface-border bg-white/95 shadow-xs backdrop-blur-xl transition-colors duration-300 dark:bg-[#0d1612]/95">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link
          to="/"
          className="group flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-ink focus:outline-none"
          onClick={() => setMobileOpen(false)}
        >
          <img
            src="/favicon.svg"
            alt="Логотип VolnaGO"
            className="h-9 w-9 rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105"
          />
          <span>
            Volna
            <span className="bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent dark:from-brand-300 dark:to-brand-400">
              GO
            </span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Основная навигация">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `btn-tactile relative rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                  isActive
                    ? 'bg-brand-50/90 text-brand-700 after:absolute after:bottom-0.5 after:left-4 after:right-4 after:h-0.5 after:rounded-full after:bg-brand-600 dark:bg-brand-500/20 dark:text-brand-200 dark:after:bg-brand-400'
                    : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
            className="btn-tactile flex h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-white/70 text-ink-secondary hover:border-brand-300 hover:text-brand-600 dark:bg-slate-800/70 dark:text-amber-300 dark:hover:border-brand-400/50"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon className="h-5 w-5 transition-transform duration-300 hover:-rotate-12" />
            )}
          </button>

          {user ? (
            <>
              <Link
                to="/notifications"
                className="btn-tactile relative flex h-10 w-10 items-center justify-center rounded-xl text-ink-secondary hover:bg-surface-muted hover:text-ink"
                aria-label="Уведомления"
              >
                <Bell className="h-5 w-5" />
                {user.unreadNotificationsCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white shadow-xs">
                    {user.unreadNotificationsCount > 9 ? '9+' : user.unreadNotificationsCount}
                  </span>
                )}
              </Link>
              <Link to={dashboardPath}>
                <Button variant="secondary" size="sm">
                  {user.role === 'admin' ? (
                    <Shield className="h-4 w-4" />
                  ) : (
                    <LayoutDashboard className="h-4 w-4" />
                  )}
                  {user.role === 'admin' ? 'Кабинет создателя' : 'Кабинет'}
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Выйти">
                <LogOut className="h-4 w-4" />
                Выйти
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Войти
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Регистрация
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu controls */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            className="btn-tactile flex h-11 w-11 items-center justify-center rounded-xl border border-surface-border bg-white/75 text-ink-secondary dark:bg-slate-800/80 dark:text-amber-300"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {user && (
            <Link
              to="/notifications"
              className="relative flex h-11 w-11 items-center justify-center rounded-xl text-ink-secondary hover:bg-surface-muted"
              aria-label="Уведомления"
            >
              <Bell className="h-5 w-5" />
              {user.unreadNotificationsCount > 0 && (
                <span className="absolute right-2 top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                  {user.unreadNotificationsCount}
                </span>
              )}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
            className="btn-tactile flex h-11 w-11 items-center justify-center rounded-xl border border-surface-border bg-white/75 text-ink dark:bg-slate-800/80"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-surface-border bg-white/95 px-4 pb-5 pt-3 shadow-xl backdrop-blur-xl lg:hidden dark:bg-[#0d1612]/95">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `relative flex min-h-[44px] items-center rounded-xl px-4 text-base font-semibold transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700 before:absolute before:bottom-2 before:left-1.5 before:top-2 before:w-1 before:rounded-full before:bg-brand-600 dark:bg-brand-500/20 dark:text-brand-200 dark:before:bg-brand-400'
                      : 'text-ink-secondary hover:bg-surface-muted'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-surface-border pt-4">
            {user ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    {user.role === 'admin' ? 'Кабинет создателя' : 'Личный кабинет'}
                  </Button>
                </Link>
                <Link to="/notifications" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Уведомления ({user.unreadNotificationsCount})
                  </Button>
                </Link>
                <Button variant="ghost" className="w-full" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Выйти из аккаунта
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Войти
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Регистрация
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
