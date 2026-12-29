import { Link } from 'react-router-dom';
import { Button, Card } from '@/components/ui';

export function PrivacyPolicyPage() {
  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <Card className="space-y-5 p-6 sm:p-10">
        <h1 className="text-3xl font-extrabold text-ink">Политика конфиденциальности VolunGo</h1>
        <p className="text-sm text-ink-muted">Актуальная редакция для пользователей платформы VolunGo</p>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">1. Минимизация сбора данных</h2>
          <p className="text-base text-ink-secondary">
            VolunGo запрашивает только сведения, необходимые для участия в волонтёрских
            мероприятиях и подтверждения часов: электронную почту, публичное имя, город и
            добровольно указанные навыки и интересы.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">2. Защита данных несовершеннолетних</h2>
          <p className="text-base text-ink-secondary">
            Для пользователей младше 18 лет по умолчанию отключается публикация профиля в открытом
            рейтинге, не публикуются контактные данные и точные адреса, а для участия в выездных и
            очных мероприятиях предусмотрено подтверждение согласия родителей или законных
            представителей.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">3. Управление приватностью</h2>
          <p className="text-base text-ink-secondary">
            Каждый волонтёр может в любой момент скрыть свой профиль и отключить отображение в
            публичном рейтинге в разделе «Настройки приватности» личного кабинета.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">4. Безопасность хранения</h2>
          <p className="text-base text-ink-secondary">
            Пароли хранятся исключительно в виде криптографических хэшей (scrypt с индивидуальной
            солью), сессии защищены HttpOnly-cookie, а доступ к базе данных осуществляется только на
            стороне сервера.
          </p>
        </section>
      </Card>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="container-page max-w-4xl py-10 sm:py-14">
      <Card className="space-y-5 p-6 sm:p-10">
        <h1 className="text-3xl font-extrabold text-ink">Пользовательское соглашение VolunGo</h1>
        <p className="text-sm text-ink-muted">Правила использования цифровой платформы VolunGo</p>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">1. Назначение сервиса</h2>
          <p className="text-base text-ink-secondary">
            VolunGo предоставляет площадку для взаимодействия добровольцев и организаций,
            проводящих общественно полезные и благотворительные мероприятия.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">2. Ответственность организаций</h2>
          <p className="text-base text-ink-secondary">
            Организации обязуются указывать достоверные сведения о мероприятиях, обеспечивать
            безопасные условия участия и объективно подтверждать фактически отработанные
            волонтёрские часы.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">3. Модерация и верификация</h2>
          <p className="text-base text-ink-secondary">
            Администрация платформы вправе проверять организации, модерировать мероприятия и отзывы,
            рассматривать жалобы пользователей и ограничивать доступ при нарушении правил.
          </p>
        </section>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-display text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">Страница не найдена</h1>
      <p className="mt-2 max-w-md text-base text-ink-muted">
        Возможно, мероприятие было перемещено или ссылка устарела.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/">
          <Button>На главную</Button>
        </Link>
        <Link to="/events">
          <Button variant="outline">Каталог мероприятий</Button>
        </Link>
      </div>
    </div>
  );
}
