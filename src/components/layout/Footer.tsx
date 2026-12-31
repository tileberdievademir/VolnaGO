import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function Footer() {
  const { user } = useAuth();
  return (
    <footer className="no-print border-t border-surface-border bg-white/65 backdrop-blur-md transition-colors duration-300 dark:bg-[#0d1612]/80">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2.5 text-xl font-extrabold text-ink">
              <img src="/favicon.svg" alt="VolnaGO" className="h-8 w-8 rounded-lg" />
              <span>
                Volna
                <span className="bg-gradient-to-r from-brand-700 to-brand-500 bg-clip-text text-transparent dark:from-brand-300 dark:to-brand-400">
                  GO
                </span>
              </span>
            </Link>
            <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">
              Твоя помощь меняет мир
            </p>
            <p className="text-sm leading-relaxed text-ink-muted">
              Цифровая платформа, объединяющая волонтёров, НКО, благотворительные фонды и
              общественные инициативы в Бишкеке и по всему Кыргызстану.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink">Платформа</h3>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link to="/events" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Каталог мероприятий
                </Link>
              </li>
              <li>
                <Link to="/organizations" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Организации и фонды
                </Link>
              </li>
              {user?.role === 'organization' && (
                <li>
                  <Link to="/volunteers" className="hover:text-brand-600 dark:hover:text-brand-300">
                    Каталог волонтёров
                  </Link>
                </li>
              )}
              <li>
                <Link to="/rating" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Рейтинг волонтёров
                </Link>
              </li>
              <li>
                <Link
                  to="/verify"
                  className="inline-flex items-center gap-1.5 hover:text-brand-600 dark:hover:text-brand-300"
                >
                  <ShieldCheck className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  Проверка подтверждения часов
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink">Документы</h3>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li>
                <Link to="/privacy" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Политика конфиденциальности
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Пользовательское соглашение
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="hover:text-brand-600 dark:hover:text-brand-300">
                  Восстановление доступа
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-ink">Контакты</h3>
            <ul className="space-y-2.5 text-sm text-ink-secondary">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                <span>Бишкек, Кыргызстан</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" />
                <a
                  href="mailto:support@volnago.kg"
                  className="hover:text-brand-600 dark:hover:text-brand-300"
                >
                  support@volnago.kg
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-surface-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} VolnaGO. Все права защищены.</p>
          <p>Развитие волонтёрского сообщества в Бишкеке и Кыргызстане.</p>
        </div>
      </div>
    </footer>
  );
}
