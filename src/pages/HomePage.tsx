import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Compass,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { formatHours, pluralizeRu } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import type {
  EventCardDTO,
  OrganizationSummaryDTO,
  PaginatedResponse,
  PlatformStatsDTO,
  PublicVolunteerDTO,
} from '@shared/types';
import { DEFAULT_CATEGORIES, getCategoryName } from '@shared/constants';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  EventCardSkeleton,
  OrgCardSkeleton,
} from '@/components/ui';
import { EventCard } from '@/components/EventCard';
import { OrganizationCard } from '@/components/OrganizationCard';

type HomeSectionTab = 'events' | 'organizations' | 'volunteers' | 'how' | 'about';

const BASE_HOME_TABS: { key: HomeSectionTab; label: string; icon: typeof CalendarCheck }[] = [
  { key: 'events', label: 'Мероприятия', icon: CalendarCheck },
  { key: 'organizations', label: 'Организации', icon: Building2 },
  { key: 'how', label: 'Как это работает', icon: Compass },
  { key: 'about', label: 'О платформе', icon: Sparkles },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'Зарегистрируйся',
    desc: 'Создай профиль волонтёра за минуту, укажи город, навыки и интересные направления.',
  },
  {
    step: '02',
    icon: Search,
    title: 'Найди мероприятие',
    desc: 'Выбери событие в Бишкеке, других городах или онлайн по дате, категории и формату.',
  },
  {
    step: '03',
    icon: CalendarCheck,
    title: 'Откликнись',
    desc: 'Отправь заявку организатору и отслеживай её статус в личном кабинете.',
  },
  {
    step: '04',
    icon: HeartHandshake,
    title: 'Участвуй',
    desc: 'Помоги сообществу вместе с командой и координаторами на месте или онлайн.',
  },
  {
    step: '05',
    icon: Award,
    title: 'Подтверди часы',
    desc: 'Организация отметит явку, подтвердит часы и выдаст электронное подтверждение VG-...',
  },
];

const BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Честный учёт часов',
    desc: 'Волонтёрские часы подтверждаются организатором после отметки явки и защищены кодом проверки подлинности.',
  },
  {
    icon: Building2,
    title: 'Прозрачные организации',
    desc: 'Каждая организация проходит ручную проверку администраторами, а статус отображается на карточке.',
  },
  {
    icon: Users,
    title: 'Защита контактов и приватности',
    desc: 'Контакты координаторов скрыты от спама, а для несовершеннолетних действуют усиленные настройки безопасности.',
  },
  {
    icon: Sparkles,
    title: 'Удобство с любого экрана',
    desc: 'Быстрый поиск, добавление в календарь, чек-лист подготовки и лист ожидания работают на смартфоне и ПК.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<HomeSectionTab>('events');
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<PlatformStatsDTO | null>(null);
  const [events, setEvents] = useState<EventCardDTO[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationSummaryDTO[]>([]);
  const [volunteers, setVolunteers] = useState<PublicVolunteerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isOrganization = user?.role === 'organization';
  const homeTabs = isOrganization
    ? [
        BASE_HOME_TABS[0],
        BASE_HOME_TABS[1],
        { key: 'volunteers' as const, label: 'Волонтёры', icon: Users },
        BASE_HOME_TABS[2],
        BASE_HOME_TABS[3],
      ]
    : BASE_HOME_TABS;

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, eventsRes, orgsRes] = await Promise.all([
        apiRequest<PlatformStatsDTO>('/api/public/stats'),
        apiRequest<PaginatedResponse<EventCardDTO>>('/api/events?status=published&pageSize=6'),
        apiRequest<{ organizations: OrganizationSummaryDTO[] }>('/api/organizations'),
      ]);
      setStats(statsRes);
      setEvents(eventsRes.items);
      setOrganizations(orgsRes.organizations.slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!isOrganization) {
      setVolunteers([]);
      if (activeTab === 'volunteers') setActiveTab('events');
      return;
    }
    void apiRequest<{ volunteers: PublicVolunteerDTO[] }>('/api/organization/volunteers')
      .then((res) => setVolunteers(res.volunteers.slice(0, 6)))
      .catch((err) => {
        console.warn(
          '[VolnaGO HomePage] Не удалось загрузить превью каталога волонтёров:',
          err instanceof Error ? err.message : err,
        );
      });
  }, [isOrganization, activeTab]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/events?search=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <div>
      {/* Compact Hero Section with blurred real Bishkek photography */}
      <section className="relative overflow-hidden border-b border-surface-border">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <img
            src="/images/bg/hero-bishkek.jpg"
            alt=""
            className="h-full w-full scale-105 object-cover opacity-20 blur-md saturate-110 dark:opacity-28"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#f4f8f5]/92 via-[#f7faf8]/88 to-[#f5f7f5]/96 dark:from-[#0a110e]/86 dark:via-[#101c17]/82 dark:to-[#0a110e]/94" />
        </div>

        <div className="container-page py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="glass-surface mb-5 inline-flex items-center gap-2 rounded-full border border-brand-300/80 px-4 py-1.5 text-sm font-semibold text-brand-800 shadow-xs dark:border-brand-400/30 dark:text-brand-200">
              <span className="h-2 w-2 rounded-full bg-brand-600 dark:bg-accent-400" />
              Волонтёрская платформа Бишкека и Кыргызстана
            </div>

            <h1 className="text-3xl font-extrabold leading-[1.14] text-ink sm:text-5xl lg:text-[56px]">
              Твоя{' '}
              <span className="relative inline-block">
                <span className="font-editorial bg-gradient-to-r from-[#16382b] via-[#245944] to-[#2e6c53] bg-clip-text text-[1.18em] font-bold italic tracking-normal text-transparent dark:from-[#c4e3d2] dark:via-[#8ec7ac] dark:to-[#e4bf76]">
                  помощь меняет мир
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 320 14"
                  fill="none"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-3 w-full text-brand-600/80 dark:text-accent-400/85"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M3 10.5C78 3.2 212 1.8 317 9.5"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base font-medium leading-relaxed text-[#1f322a] dark:text-[#d5e2dc] sm:text-lg">
              VolnaGO объединяет волонтёров, НКО, благотворительные фонды и общественные инициативы.
              Находите мероприятия, откликайтесь онлайн и получайте официальное подтверждение часов.
            </p>

            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск мероприятий: экология, дети, приют..."
                  className="glass-surface h-12 w-full rounded-xl border border-surface-border pl-11 pr-4 text-base text-ink shadow-soft placeholder:text-ink-muted focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Найти
              </Button>
            </form>

            <div className="mt-5 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              {user?.role === 'organization' ? (
                <>
                  <Link to="/dashboard/organization?tab=create">
                    <Button size="lg" className="w-full sm:w-auto">
                      Создать мероприятие
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Link to="/volunteers">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto">
                      Каталог волонтёров
                    </Button>
                  </Link>
                </>
              ) : user?.role === 'volunteer' ? (
                <>
                  <Link to="/events">
                    <Button size="lg" className="w-full sm:w-auto">
                      Найти мероприятие
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Link to="/dashboard/volunteer">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto">
                      Мой кабинет
                    </Button>
                  </Link>
                </>
              ) : user?.role === 'admin' ? (
                <>
                  <Link to="/founder">
                    <Button size="lg" className="w-full sm:w-auto">
                      Кабинет создателя
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Link to="/events">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto">
                      Каталог мероприятий
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/events">
                    <Button size="lg" className="w-full sm:w-auto">
                      Найти мероприятие
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                  <Link to="/register?type=organization">
                    <Button variant="outline" size="lg" className="w-full sm:w-auto">
                      Стать партнёром
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Live Stats Strip */}
          {stats && (
            <div className="mx-auto mt-10 max-w-4xl">
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {[
                  {
                    label: pluralizeRu(stats.volunteersCount, 'Волонтёр', 'Волонтёра', 'Волонтёров'),
                    value: stats.volunteersCount,
                    icon: Users,
                  },
                  {
                    label: pluralizeRu(
                      stats.organizationsCount,
                      'Организация',
                      'Организации',
                      'Организаций',
                    ),
                    value: stats.organizationsCount,
                    icon: Building2,
                  },
                  {
                    label: pluralizeRu(stats.eventsCount, 'Мероприятие', 'Мероприятия', 'Мероприятий'),
                    value: stats.eventsCount,
                    icon: CalendarCheck,
                  },
                  {
                    label: pluralizeRu(
                      stats.confirmedHours,
                      'Подтверждённый час',
                      'Подтверждённых часа',
                      'Подтверждённых часов',
                    ),
                    value: stats.confirmedHours,
                    icon: Clock,
                  },
                ].map((item) => (
                  <Card
                    key={item.label}
                    className="p-4 text-center transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <item.icon className="mx-auto mb-1.5 h-5 w-5 text-brand-600 dark:text-brand-400" />
                    <div className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                      {item.value}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-ink-muted sm:text-sm">
                      {item.label}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Dedicated Tabbed Workspace — each section lives in its own focused space */}
      <section className="py-10 sm:py-14">
        <div className="container-page">
          {/* Tactile Tab Bar */}
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div
              role="tablist"
              aria-label="Разделы главной страницы"
              className="glass-surface inline-flex max-w-full gap-1.5 overflow-x-auto rounded-2xl border border-surface-border p-1.5 shadow-soft"
            >
              {homeTabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.key)}
                    className={`btn-tactile flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 ${
                      isActive
                        ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-btn-brand'
                        : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                    }`}
                  >
                    <tab.icon className="h-4 w-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'events' && (
              <Link to="/events">
                <Button variant="outline" size="sm">
                  Открыть весь каталог
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
            {activeTab === 'organizations' && (
              <Link to="/organizations">
                <Button variant="outline" size="sm">
                  Все организации
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
            {activeTab === 'volunteers' && isOrganization && (
              <Link to="/volunteers">
                <Button variant="outline" size="sm">
                  Открыть каталог волонтёров
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
            {activeTab === 'how' && (
              <Link to="/verify">
                <Button variant="outline" size="sm">
                  Проверка кода VG-...
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>

          {/* TAB 1: EVENTS + CATEGORIES */}
          {activeTab === 'events' && (
            <div key="tab-events" className="animate-tab-in space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                {DEFAULT_CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/events?category=${cat.slug}`}
                    className="btn-tactile glass-surface inline-flex min-h-[38px] items-center rounded-full border border-surface-border px-3.5 py-1 text-sm font-medium text-ink-secondary shadow-xs hover:border-brand-400/70 hover:bg-brand-50/90 hover:text-brand-700 dark:hover:bg-brand-500/20 dark:hover:text-brand-200"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>

              {loading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <EventCardSkeleton key={n} />
                  ))}
                </div>
              ) : error ? (
                <ErrorState message={error} onRetry={loadData} />
              ) : events.length === 0 ? (
                <EmptyState
                  title="Мероприятия скоро появятся"
                  description="На платформе пока нет открытых волонтёрских акций. Организации могут опубликовать первое мероприятие уже сейчас."
                  action={
                    user?.role === 'organization' ? (
                      <Link to="/dashboard/organization?tab=create">
                        <Button>Создать мероприятие</Button>
                      </Link>
                    ) : user?.role === 'volunteer' ? (
                      <Link to="/dashboard/volunteer">
                        <Button variant="outline">Заполнить профиль волонтёра</Button>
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
                  {events.map((ev) => (
                    <EventCard key={ev.id} event={ev} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ORGANIZATIONS */}
          {activeTab === 'organizations' && (
            <div key="tab-organizations" className="animate-tab-in">
              {loading ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <OrgCardSkeleton key={n} />
                  ))}
                </div>
              ) : error ? (
                <ErrorState message={error} onRetry={loadData} />
              ) : organizations.length === 0 ? (
                <EmptyState
                  title="Партнёрские организации подключаются"
                  description="В каталоге отображаются только организации, прошедшие проверку. Зарегистрируйте свою НКО, фонд или инициативу, чтобы появиться здесь."
                  action={
                    user?.role === 'organization' ? (
                      <Link to="/dashboard/organization?tab=profile">
                        <Button>Перейти в кабинет организации</Button>
                      </Link>
                    ) : user?.role === 'admin' ? (
                      <Link to="/founder">
                        <Button>Открыть кабинет создателя</Button>
                      </Link>
                    ) : (
                      <Link to="/register?type=organization">
                        <Button>Стать партнёром VolnaGO</Button>
                      </Link>
                    )
                  }
                />
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {organizations.map((org) => (
                    <OrganizationCard key={org.id} org={org} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2.5: VOLUNTEERS (strictly for organizations) */}
          {activeTab === 'volunteers' && isOrganization && (
            <div key="tab-volunteers" className="animate-tab-in">
              {volunteers.length === 0 ? (
                <EmptyState
                  title="Открытые профили волонтёров скоро появятся"
                  description="Как только волонтёры зарегистрируются и откроют профиль, вы сможете находить их здесь и приглашать на мероприятия."
                  action={
                    <Link to="/volunteers">
                      <Button>Перейти в каталог волонтёров</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {volunteers.map((vol) => (
                    <Card key={vol.userId} className="flex flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start gap-3.5">
                          {vol.avatarUrl ? (
                            <img
                              src={vol.avatarUrl}
                              alt={vol.displayName}
                              className="h-12 w-12 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 to-brand-500 font-display text-base font-extrabold text-white">
                              {vol.displayName.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate text-base font-bold text-ink">
                              {vol.displayName}
                            </h3>
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                              <MapPin className="h-3.5 w-3.5 text-brand-600" />
                              {vol.city}
                            </p>
                          </div>
                        </div>

                        {vol.bio && (
                          <p className="mt-3 line-clamp-2 text-sm text-ink-secondary">{vol.bio}</p>
                        )}

                        {vol.volunteerDirections.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {vol.volunteerDirections.slice(0, 3).map((d) => (
                              <Badge key={d} variant="brand">
                                {getCategoryName(d)}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3 text-xs">
                        <span className="font-semibold text-brand-700 dark:text-brand-300">
                          {formatHours(vol.confirmedHours)} • {vol.completedEvents}{' '}
                          {pluralizeRu(vol.completedEvents, 'событие', 'события', 'событий')}
                        </span>
                        <Link
                          to="/volunteers"
                          className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
                        >
                          Пригласить →
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HOW IT WORKS */}
          {activeTab === 'how' && (
            <div key="tab-how" className="animate-tab-in space-y-6">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                {HOW_IT_WORKS.map((item) => (
                  <Card
                    key={item.step}
                    className="flex flex-col p-5 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100/80 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-sm font-extrabold text-brand-500/80 dark:text-brand-300/80">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-ink">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: ABOUT & CTA */}
          {activeTab === 'about' && (
            <div key="tab-about" className="animate-tab-in space-y-8">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {BENEFITS.map((b) => (
                  <Card
                    key={b.title}
                    className="p-6 transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100/80 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                      <b.icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-base font-bold text-ink">{b.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{b.desc}</p>
                  </Card>
                ))}
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-brand-400/30 px-6 py-10 text-center text-white shadow-card-hover sm:px-12">
                <img
                  src="/images/bg/ambient-lake.jpg"
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover blur-md"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-900/93 via-brand-800/90 to-stone-900/92"
                />
                <div className="relative z-10">
                  <CheckCircle2 className="mx-auto mb-3 h-9 w-9 text-accent-400" />
                  <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                    Присоединяйтесь к сообществу VolnaGO
                  </h2>
                  <p className="mx-auto mt-2.5 max-w-2xl text-base text-brand-100">
                    Начните помогать уже на этих выходных или опубликуйте мероприятия своей
                    организации и найдите мотивированных волонтёров.
                  </p>
                  <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    {user?.role === 'organization' ? (
                      <>
                        <Link to="/dashboard/organization?tab=create">
                          <Button
                            size="lg"
                            className="w-full bg-white text-brand-800 shadow-lg hover:bg-brand-50 sm:w-auto"
                          >
                            Создать мероприятие
                          </Button>
                        </Link>
                        <Link to="/volunteers">
                          <Button
                            variant="outline"
                            size="lg"
                            className="w-full border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white sm:w-auto"
                          >
                            Каталог волонтёров
                          </Button>
                        </Link>
                      </>
                    ) : user?.role === 'volunteer' ? (
                      <>
                        <Link to="/events">
                          <Button
                            size="lg"
                            className="w-full bg-white text-brand-800 shadow-lg hover:bg-brand-50 sm:w-auto"
                          >
                            Выбрать мероприятие
                          </Button>
                        </Link>
                        <Link to="/dashboard/volunteer?tab=hours">
                          <Button
                            variant="outline"
                            size="lg"
                            className="w-full border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white sm:w-auto"
                          >
                            Мои волонтёрские часы
                          </Button>
                        </Link>
                      </>
                    ) : user?.role === 'admin' ? (
                      <Link to="/founder">
                        <Button
                          size="lg"
                          className="w-full bg-white text-brand-800 shadow-lg hover:bg-brand-50 sm:w-auto"
                        >
                          Открыть кабинет создателя
                        </Button>
                      </Link>
                    ) : (
                      <>
                        <Link to="/register">
                          <Button
                            size="lg"
                            className="w-full bg-white text-brand-800 shadow-lg hover:bg-brand-50 sm:w-auto"
                          >
                            Создать аккаунт волонтёра
                          </Button>
                        </Link>
                        <Link to="/register?type=organization">
                          <Button
                            variant="outline"
                            size="lg"
                            className="w-full border-white/40 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:text-white sm:w-auto"
                          >
                            Зарегистрировать организацию
                          </Button>
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
