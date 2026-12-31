import crypto from 'node:crypto';
import { eq, isNull, or } from 'drizzle-orm';
import type { VolungoDb } from './index';
import * as schema from './schema';
import { DEFAULT_CATEGORIES } from '../../shared/constants';
import { hashPassword } from '../auth/crypto';

export interface SeedReport {
  categoriesInserted: number;
  usersInserted: number;
  organizationsInserted: number;
  eventsInserted: number;
  applicationsInserted: number;
  hoursInserted: number;
  updatedMetadata: number;
  skipped: number;
}

function addDays(base: Date, days: number, hour: number, minute = 0): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function generateCertificateCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let raw = '';
  for (let i = 0; i < 12; i++) {
    raw += alphabet[bytes[i] % alphabet.length];
  }
  return `VG-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export async function ensureBaseData(db: VolungoDb): Promise<{ categoriesInserted: number }> {
  let categoriesInserted = 0;

  // 1. Reference volunteering categories (required for filters and event creation)
  for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
    const cat = DEFAULT_CATEGORIES[i];
    const existing = await db
      .select({ id: schema.categories.id })
      .from(schema.categories)
      .where(eq(schema.categories.slug, cat.slug))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(schema.categories).values({
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        sortOrder: i + 1,
        isActive: true,
      });
      categoriesInserted++;
    }
  }

  // 2. Platform system settings
  const defaultSettings = [
    {
      key: 'platform_region',
      value: {
        defaultCity: 'Бишкек',
        country: 'Кыргызстан',
        timezone: 'Asia/Bishkek',
        supportedLanguages: ['ru', 'ky', 'en'],
      },
      description: 'Региональные настройки платформы VolnaGO',
    },
    {
      key: 'minor_safety_policy',
      value: { minVolunteerAge: 14, requireParentalConsentUnder: 18, hideMinorContacts: true },
      description: 'Правила безопасности для несовершеннолетних волонтёров',
    },
  ];
  for (const s of defaultSettings) {
    await db
      .insert(schema.systemSettings)
      .values(s)
      .onConflictDoNothing({ target: schema.systemSettings.key });
  }

  return { categoriesInserted };
}

export async function seedDatabase(db: VolungoDb): Promise<SeedReport> {
  const report: SeedReport = {
    categoriesInserted: 0,
    usersInserted: 0,
    organizationsInserted: 0,
    eventsInserted: 0,
    applicationsInserted: 0,
    hoursInserted: 0,
    updatedMetadata: 0,
    skipped: 0,
  };

  // 1. Categories & system settings
  const base = await ensureBaseData(db);
  report.categoriesInserted = base.categoriesInserted;
  report.skipped += DEFAULT_CATEGORIES.length - base.categoriesInserted;

  const ensureUser = async (
    email: string,
    password: string,
    role: 'volunteer' | 'organization' | 'admin',
    isDemo = true,
  ): Promise<string> => {
    const found = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1);
    if (found.length > 0) {
      report.skipped++;
      return found[0].id;
    }
    const [created] = await db
      .insert(schema.users)
      .values({
        email,
        passwordHash: hashPassword(password),
        role,
        isDemo,
      })
      .returning({ id: schema.users.id });
    report.usersInserted++;
    return created.id;
  };

  const adminId = await ensureUser('admin@volungo.kg', 'AdminVolunGo2026!', 'admin', true);

  const demoVolunteers = [
    {
      email: 'aigerim.demo@volungo.kg',
      name: 'Айгерим Садыкова',
      city: 'Бишкек',
      bio: 'Студентка факультета экологии, помогаю организовывать городские субботники и посадки деревьев в Бишкеке.',
      interests: ['Экология', 'Образование', 'Культура'],
      skills: ['Координация групп', 'Фотосъёмка', 'Кыргызский и русский языки'],
      directions: ['ecology', 'education'],
    },
    {
      email: 'timur.demo@volungo.kg',
      name: 'Тимур Асанов',
      city: 'Бишкек',
      bio: 'Программист и волонтёр выходного дня. Провожу бесплатные занятия по цифровой грамотности для школьников и пожилых.',
      interests: ['Образование', 'Помощь пожилым людям', 'Спорт'],
      skills: ['Компьютерная грамотность', 'Наставничество', 'Логистика'],
      directions: ['education', 'elderly', 'sport'],
    },
    {
      email: 'bermet.demo@volungo.kg',
      name: 'Бермет Токтогулова',
      city: 'Бишкек',
      bio: 'Помогаю приютам для животных и участвую в благотворительных акциях.',
      interests: ['Животные', 'Благотворительность', 'Помощь детям'],
      skills: ['Уход за животными', 'SMM и тексты', 'Первая помощь'],
      directions: ['animals', 'charity', 'children'],
    },
    {
      email: 'daniyar.demo@volungo.kg',
      name: 'Данияр Бектуров',
      city: 'Ош',
      bio: 'Координатор молодёжных инициатив и спортивных волонтёрских стартов.',
      interests: ['Спорт', 'Социальные проекты', 'Экология'],
      skills: ['Судейство', 'Организация мероприятий', 'Коммуникация'],
      directions: ['sport', 'social', 'ecology'],
    },
    {
      email: 'madina.demo@volungo.kg',
      name: 'Мадина Жумабаева',
      city: 'Бишкек',
      bio: 'Будущий врач, участвую в профилактических акциях и помощи детским центрам.',
      interests: ['Медицина', 'Помощь детям', 'Благотворительность'],
      skills: ['Первая медицинская помощь', 'Организация регистрации'],
      directions: ['medicine', 'children'],
    },
  ];

  const volunteerIds: string[] = [];
  for (const v of demoVolunteers) {
    const uid = await ensureUser(v.email, 'VolunteerDemo2026!', 'volunteer', true);
    volunteerIds.push(uid);
    const existingProfile = await db
      .select()
      .from(schema.volunteerProfiles)
      .where(eq(schema.volunteerProfiles.userId, uid))
      .limit(1);
    if (existingProfile.length === 0) {
      await db.insert(schema.volunteerProfiles).values({
        userId: uid,
        displayName: v.name,
        city: v.city,
        bio: v.bio,
        interests: v.interests,
        skills: v.skills,
        volunteerDirections: v.directions,
        isPublic: true,
        showInRating: true,
        isMinor: false,
      });
    }
  }

  // Starter organizations — verified with clean slugs (no -demo suffix)
  const demoOrgsData = [
    {
      email: 'ecobishkek.demo@volungo.kg',
      phone: '+996555210101',
      name: 'Инициатива «Зелёный Бишкек»',
      slug: 'zelenyi-bishkek',
      legacySlug: 'zelenyi-bishkek-demo',
      organizationType: 'Общественная инициатива',
      city: 'Бишкек',
      address: 'ул. Киевская, 114',
      website: 'https://volnago.kg/organizations/zelenyi-bishkek',
      socialLinks: { telegram: 'https://t.me/zelenyi_bishkek', instagram: 'https://instagram.com/zelenyi.bishkek' },
      description:
        'Городское экологическое сообщество, объединяющее жителей Бишкека для озеленения парков, раздельного сбора отходов и очистки берегов рек Ала-Арча и Аламедин.',
      mission: 'Сделать Бишкек чистым, зелёным и комфортным городом силами активных горожан.',
      focusAreas: ['ecology', 'education'],
      logoUrl: '/images/orgs/eco-bishkek.svg',
    },
    {
      email: 'dobrye-ruki.demo@volungo.kg',
      phone: '+996700320202',
      name: 'Фонд «Жылуу Жүрөк»',
      slug: 'zhyluu-zhurok',
      legacySlug: 'zhyluu-zhurok-demo',
      organizationType: 'Благотворительный фонд',
      city: 'Бишкек',
      address: 'пр. Чуй, 207',
      website: 'https://volnago.kg/organizations/zhyluu-zhurok',
      socialLinks: { telegram: 'https://t.me/zhyluu_zhurok', instagram: 'https://instagram.com/zhyluu.zhurok' },
      description:
        'Поддержка одиноких пожилых людей, многодетных семей и детских социальных центров в Бишкеке и Чуйской области.',
      mission: 'Оказывать системную и бережную поддержку тем, кто особенно нуждается в заботе и внимании.',
      focusAreas: ['elderly', 'charity', 'children'],
      logoUrl: '/images/orgs/zhyluu-zhurok.svg',
    },
    {
      email: 'bilim-hub.demo@volungo.kg',
      phone: '+996772430303',
      name: 'Образовательный центр «Билим Ордо»',
      slug: 'bilim-ordo',
      legacySlug: 'bilim-ordo-demo',
      organizationType: 'Образовательное учреждение',
      city: 'Бишкек',
      address: 'ул. Тыныстанова, 193',
      website: 'https://volnago.kg/organizations/bilim-ordo',
      socialLinks: { telegram: 'https://t.me/bilim_ordo_kg' },
      description:
        'Открытая образовательная площадка, где студенты и специалисты проводят бесплатные занятия по математике, языкам, программированию и профориентации для подростков.',
      mission: 'Открыть равный доступ к современным знаниям и наставничеству для молодёжи Кыргызстана.',
      focusAreas: ['education', 'children', 'social'],
      logoUrl: '/images/orgs/bilim-ordo.svg',
    },
    {
      email: 'lapki-kg.demo@volungo.kg',
      phone: '+996550540404',
      name: 'Приют «Дос Лапки»',
      slug: 'dos-lapki',
      legacySlug: 'dos-lapki-demo',
      organizationType: 'НКО',
      city: 'Бишкек',
      address: 'с. Новопокровка, ул. Ленина, 42',
      website: 'https://volnago.kg/organizations/dos-lapki',
      socialLinks: { instagram: 'https://instagram.com/dos.lapki.kg' },
      description:
        'Центр помощи бездомным животным: уход, социализация, поиск ответственных хозяев и просветительские встречи о гуманном отношении к животным.',
      mission: 'Дать каждому животному шанс на заботливый дом и формировать культуру ответственного отношения.',
      focusAreas: ['animals', 'social'],
      logoUrl: '/images/orgs/dos-lapki.svg',
    },
    {
      email: 'ala-too-run.demo@volungo.kg',
      phone: '+996705650505',
      name: 'Спортивное сообщество «Ала-Тоо Старт»',
      slug: 'ala-too-start',
      legacySlug: 'ala-too-start-demo',
      organizationType: 'Общественная организация',
      city: 'Бишкек',
      address: 'ул. Ахунбаева, 97',
      website: 'https://volnago.kg/organizations/ala-too-start',
      socialLinks: { telegram: 'https://t.me/alatoo_start', instagram: 'https://instagram.com/alatoo.start' },
      description:
        'Организация благотворительных забегов, инклюзивных спортивных фестивалей и открытых тренировок в парках Бишкека и Оша.',
      mission: 'Объединять людей вокруг здорового образа жизни и благотворительных спортивных инициатив.',
      focusAreas: ['sport', 'medicine', 'culture'],
      logoUrl: '/images/orgs/ala-too-start.svg',
    },
    {
      email: 'muras-culture.demo@volungo.kg',
      phone: '+996551760606',
      name: 'Культурная платформа «Мурас»',
      slug: 'muras-culture',
      legacySlug: 'muras-culture-demo',
      organizationType: 'НКО',
      city: 'Каракол',
      address: 'ул. Токтогула, 250',
      website: 'https://volnago.kg/organizations/muras-culture',
      socialLinks: { instagram: 'https://instagram.com/muras.karakol' },
      description:
        'Поддержка региональных библиотек, культурных фестивалей, выставок молодых художников и проектов по сохранению исторического наследия.',
      mission: 'Развивать доступную культурную среду в городах и регионах Кыргызстана.',
      focusAreas: ['culture', 'education', 'other'],
      logoUrl: '/images/orgs/muras-culture.svg',
    },
  ];

  const orgMap = new Map<string, string>();
  for (const o of demoOrgsData) {
    const ownerId = await ensureUser(o.email, 'OrgDemo2026!', 'organization', true);
    const existingOrg = await db
      .select()
      .from(schema.organizations)
      .where(
        or(
          eq(schema.organizations.slug, o.slug),
          eq(schema.organizations.slug, o.legacySlug),
          eq(schema.organizations.ownerUserId, ownerId),
        ),
      )
      .limit(1);
    if (existingOrg.length > 0) {
      orgMap.set(o.slug, existingOrg[0].id);
      orgMap.set(o.legacySlug, existingOrg[0].id);
      if (
        !existingOrg[0].contactPhone ||
        existingOrg[0].slug !== o.slug ||
        existingOrg[0].verificationStatus !== 'verified'
      ) {
        await db
          .update(schema.organizations)
          .set({
            slug: o.slug,
            website: o.website,
            contactPhone: o.phone,
            socialLinks: o.socialLinks,
            verificationStatus: 'verified',
            verifiedAt: existingOrg[0].verifiedAt ?? new Date(),
            verifiedBy: existingOrg[0].verifiedBy ?? adminId,
            updatedAt: new Date(),
          })
          .where(eq(schema.organizations.id, existingOrg[0].id));
        report.updatedMetadata++;
      } else {
        report.skipped++;
      }
    } else {
      const [createdOrg] = await db
        .insert(schema.organizations)
        .values({
          ownerUserId: ownerId,
          name: o.name,
          slug: o.slug,
          organizationType: o.organizationType,
          city: o.city,
          address: o.address,
          website: o.website,
          socialLinks: o.socialLinks,
          contactsPrivacy: 'authenticated',
          contactEmail: o.email,
          contactPhone: o.phone,
          description: o.description,
          mission: o.mission,
          focusAreas: o.focusAreas,
          logoUrl: o.logoUrl,
          verificationStatus: 'verified',
          verifiedAt: new Date(),
          verifiedBy: adminId,
          isDemo: true,
        })
        .returning({ id: schema.organizations.id });
      orgMap.set(o.slug, createdOrg.id);
      orgMap.set(o.legacySlug, createdOrg.id);
      report.organizationsInserted++;
    }
  }

  // Events with rich fields & authentic editorial photography (.png)
  const now = new Date();
  const demoEvents = [
    {
      orgSlug: 'zelenyi-bishkek-demo',
      slug: 'posadka-derevev-botanicheskii-sad',
      title: 'Посадка саженцев в Ботаническом саду',
      category: 'ecology',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Ботанический сад им. Э. Гареева, ул. Ахунбаева, 1А',
      meetingPoint: 'У центральных ворот со стороны ул. Ахунбаева',
      meetingLat: '42.846800',
      meetingLng: '74.614300',
      startAt: addDays(now, 4, 9, 30),
      endAt: addDays(now, 4, 13, 30),
      durationHours: '4.00',
      capacity: 40,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: 'Удобная закрытая обувь и готовность к работе на свежем воздухе. Перчатки и инвентарь выдаём на месте.',
      whatToBring: 'Многоразовая бутылка для воды, головной убор, солнцезащитный крем, сменная футболка.',
      coordinatorName: 'Айбек Токтосунов',
      coordinatorPhone: '+996555210110',
      coordinatorEmail: 'aibek.eco@volungo.kg',
      coordinatorTelegram: '@aibek_ecobishkek',
      contactInfo: 'Сбор у главного входа с 09:15, ориентир — баннер VolnaGO',
      imageUrl: '/images/events/ecology.jpg',
      status: 'published' as const,
      description:
        'Присоединяйтесь к посадке 150 саженцев клёна, дуба и ясеня. Дендрологи сада проведут краткий инструктаж по правильной посадке и уходу, а после работы участников ждёт горячий чай и знакомство с командой.',
    },
    {
      orgSlug: 'zelenyi-bishkek-demo',
      slug: 'subbotnik-reka-ala-archa',
      title: 'Эко-акция по очистке берега реки Ала-Арча',
      category: 'ecology',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Набережная реки Ала-Арча, район Южной магистрали',
      meetingPoint: 'Возле пешеходного моста на пересечении с Южной магистралью',
      meetingLat: '42.828900',
      meetingLng: '74.597600',
      startAt: addDays(now, 9, 10, 0),
      endAt: addDays(now, 9, 13, 0),
      durationHours: '3.00',
      capacity: 35,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Плотная одежда по погоде, соблюдение техники безопасности у береговой линии.',
      whatToBring: 'Питьевая вода, удобные кроссовки, лёгкий перекус.',
      coordinatorName: 'Нурзат Калыкова',
      coordinatorPhone: '+996555210112',
      coordinatorEmail: 'nurzat.eco@volungo.kg',
      coordinatorTelegram: '@nurzat_eco',
      contactInfo: 'Инструктаж начинается ровно в 10:00 у моста',
      imageUrl: '/images/events/ecology-river.jpg',
      status: 'published' as const,
      description:
        'Собираем пластик, стекло и бытовой мусор вдоль береговой линии с последующей сортировкой и отправкой вторсырья на переработку.',
    },
    {
      orgSlug: 'zhyluu-zhurok-demo',
      slug: 'tvorcheskii-den-v-detskom-centre',
      title: 'Творческая мастерская для детей из социального центра',
      category: 'children',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Центр поддержки семьи, мкр. Джал, ул. Тыналиева, 18',
      meetingPoint: 'Главный вход центра, холл первого этажа',
      meetingLat: '42.842100',
      meetingLng: '74.562400',
      startAt: addDays(now, 6, 14, 0),
      endAt: addDays(now, 6, 17, 0),
      durationHours: '3.00',
      capacity: 15,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Доброжелательность, готовность работать в малых группах. Все материалы подготовлены.',
      whatToBring: 'Сменная обувь (или бахилы выдадут на входе), хорошее настроение.',
      coordinatorName: 'Гульнара Исмаилова',
      coordinatorPhone: '+996700320210',
      coordinatorEmail: 'gulnara@volungo.kg',
      coordinatorTelegram: '@gulnara_zhurok',
      contactInfo: 'Вход со двора центра, попросить позвать куратора Гульнару',
      imageUrl: '/images/events/children.jpg',
      status: 'published' as const,
      description:
        'Проведём субботний творческий день: рисование, настольные игры и создание открыток вместе с детьми от 6 до 12 лет.',
    },
    {
      orgSlug: 'zhyluu-zhurok-demo',
      slug: 'adresnaya-pomosh-pozhilym-bishkek',
      title: 'Адресная доставка продуктовых наборов пожилым жителям',
      category: 'elderly',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Офис фонда «Жылуу Жүрөк», пр. Чуй, 207',
      meetingPoint: 'Склад выдачи наборов, вход со стороны ул. Турусбекова',
      meetingLat: '42.875900',
      meetingLng: '74.588200',
      startAt: addDays(now, 5, 10, 0),
      endAt: addDays(now, 5, 14, 0),
      durationHours: '4.00',
      capacity: 20,
      minAge: 18,
      requiresParentalConsent: false,
      requirements: 'Ответственность и пунктуальность. Приветствуются автоволонтёры и пешие пары.',
      whatToBring: 'Заряженный телефон для навигации, удобная обувь.',
      coordinatorName: 'Эркин Бакиров',
      coordinatorPhone: '+996700320215',
      coordinatorEmail: 'erkin@volungo.kg',
      coordinatorTelegram: '@erkin_delivery',
      contactInfo: 'Выдача маршрутных листов начинается в 09:45',
      imageUrl: '/images/events/elderly.jpg',
      status: 'published' as const,
      description:
        'Помогите расфасовать и доставить 40 ежемесячных продуктовых наборов одиноким пенсионерам в Свердловском и Первомайском районах.',
    },
    {
      orgSlug: 'zhyluu-zhurok-demo',
      slug: 'sbor-i-sortirovka-teplyh-veshei',
      title: 'Сортировка тёплой одежды и школьных наборов',
      category: 'charity',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Пункт приёма, ул. Ибраимова, 103',
      meetingPoint: 'Вход №2 со стороны парковки',
      meetingLat: '42.874200',
      meetingLng: '74.616400',
      startAt: addDays(now, 8, 11, 0),
      endAt: addDays(now, 8, 15, 0),
      durationHours: '4.00',
      capacity: 25,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: 'Внимательность при сортировке вещей по размерам и сезонам.',
      whatToBring: 'Удобная повседневная одежда, бутылка воды.',
      coordinatorName: 'Алина Мамытова',
      coordinatorPhone: '+996700320220',
      coordinatorEmail: 'alina@volungo.kg',
      coordinatorTelegram: '@alina_charity',
      contactInfo: 'Помещение на 1 этаже, вывеска «Пункт помощи»',
      imageUrl: '/images/events/charity.jpg',
      status: 'published' as const,
      description:
        'Разбираем поступившую одежду по размерам и сезонам, проверяем состояние вещей и формируем адресные комплекты для семей в регионах.',
    },
    {
      orgSlug: 'bilim-ordo-demo',
      slug: 'cifrovaya-gramotnost-dlya-pozhilyh',
      title: 'Занятие по цифровой грамотности для старшего поколения',
      category: 'elderly',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Центр «Билим Ордо», ул. Тыныстанова, 193',
      meetingPoint: 'Ресепшн центра, аудитория №2 (2-й этаж)',
      meetingLat: '42.873300',
      meetingLng: '74.607500',
      startAt: addDays(now, 7, 15, 0),
      endAt: addDays(now, 7, 17, 30),
      durationHours: '2.50',
      capacity: 12,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: 'Уверенное владение смартфоном, терпеливость и умение понятно объяснять.',
      whatToBring: 'Личный смартфон или планшет для демонстрации примеров, блокнот.',
      coordinatorName: 'Салтанат Омурова',
      coordinatorPhone: '+996772430310',
      coordinatorEmail: 'saltanat@volungo.kg',
      coordinatorTelegram: '@saltanat_bilim',
      contactInfo: 'Короткий инструктаж волонтёров за 15 минут до начала в аудитории №2',
      imageUrl: '/images/events/elderly-digital.jpg',
      status: 'published' as const,
      description:
        'Помогаем пожилым участникам освоить мессенджеры, запись к врачу онлайн, проверку коммунальных счетов и базовую защиту от телефонных мошенников.',
    },
    {
      orgSlug: 'bilim-ordo-demo',
      slug: 'besplatnyi-razgovornyi-klub-angliiskogo',
      title: 'Разговорный клуб английского языка для школьников',
      category: 'education',
      format: 'hybrid' as const,
      city: 'Бишкек',
      location: 'ул. Тыныстанова, 193 и онлайн-комната',
      meetingPoint: 'Аудитория №4 или ссылка в Zoom (для онлайн-наставников)',
      meetingLat: '42.873300',
      meetingLng: '74.607500',
      startAt: addDays(now, 10, 16, 0),
      endAt: addDays(now, 10, 18, 0),
      durationHours: '2.00',
      capacity: 10,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Уровень английского от B1/B2, желание помогать подросткам преодолеть языковой барьер.',
      whatToBring: 'Блокнот и ручка; для онлайн-формата — гарнитура и стабильный интернет.',
      coordinatorName: 'Дастан Кыдыров',
      coordinatorPhone: '+996772430315',
      coordinatorEmail: 'dastan@volungo.kg',
      coordinatorTelegram: '@dastan_english',
      contactInfo: 'Ссылка на онлайн-комнату и темы обсуждения отправляются одобренным волонтёрам',
      imageUrl: '/images/events/education-english.jpg',
      status: 'published' as const,
      description:
        'Ищем модераторов мини-групп для практической разговорной встречи со старшеклассниками из государственных школ Бишкека.',
    },
    {
      orgSlug: 'bilim-ordo-demo',
      slug: 'onlain-nastavnichestvo-po-matematike',
      title: 'Онлайн-наставничество по подготовке к ОРТ',
      category: 'education',
      format: 'online' as const,
      city: 'Онлайн',
      location: 'Онлайн-платформа «Билим Ордо»',
      meetingPoint: 'Онлайн-комната (ссылка открывается после одобрения заявки)',
      meetingLat: null,
      meetingLng: null,
      startAt: addDays(now, 12, 18, 0),
      endAt: addDays(now, 12, 20, 0),
      durationHours: '2.00',
      capacity: 18,
      minAge: 17,
      requiresParentalConsent: true,
      requirements: 'Хорошее знание школьной математики или логики, стабильный интернет и микрофон.',
      whatToBring: 'Ноутбук/ПК с микрофоном, подборка типовых задач предоставляется.',
      coordinatorName: 'Салтанат Омурова',
      coordinatorPhone: '+996772430310',
      coordinatorEmail: 'saltanat@volungo.kg',
      coordinatorTelegram: '@saltanat_bilim',
      contactInfo: 'Приглашение в учебную комнату и методичка приходят после одобрения заявки',
      imageUrl: '/images/events/education-online.jpg',
      status: 'published' as const,
      description:
        'Помогаем выпускникам из отдалённых районов Кыргызстана разбирать типовые задачи ОРТ в дружелюбном онлайн-формате.',
    },
    {
      orgSlug: 'dos-lapki-demo',
      slug: 'vyguly-i-uhod-v-priyute-dos-lapki',
      title: 'День заботы и выгула собак в приюте «Дос Лапки»',
      category: 'animals',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'с. Новопокровка, ул. Ленина, 42',
      meetingPoint: 'Восточный вход ЦУМ «Айчурек» (трансфер в 09:30) или сразу у ворот приюта',
      meetingLat: '42.876400',
      meetingLng: '74.614900',
      startAt: addDays(now, 3, 10, 0),
      endAt: addDays(now, 3, 14, 0),
      durationHours: '4.00',
      capacity: 16,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Отсутствие аллергии на шерсть, бережное и спокойное обращение с животными.',
      whatToBring: 'Рабочая одежда и закрытая обувь, которую не жалко испачкать, вода, перчатки.',
      coordinatorName: 'Елена Ким',
      coordinatorPhone: '+996550540410',
      coordinatorEmail: 'elena.lapki@volungo.kg',
      coordinatorTelegram: '@dos_lapki_coord',
      contactInfo: 'Микроавтобус отправляется от восточного входа ЦУМа ровно в 09:30',
      imageUrl: '/images/events/animals-dogs.jpg',
      status: 'published' as const,
      description:
        'Погуляем с подопечными приюта, поможем обновить вольеры, сделаем качественные фотографии животных для поиска новых хозяев.',
    },
    {
      orgSlug: 'dos-lapki-demo',
      slug: 'fotoden-dlya-pristroistva-kotikov',
      title: 'Фотодень и выставка-пристройство животных',
      category: 'animals',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Парк им. Ататюрка, центральная аллея',
      meetingPoint: 'Палатка «Дос Лапки» у главного фонтана',
      meetingLat: '42.838400',
      meetingLng: '74.602200',
      startAt: addDays(now, 14, 11, 0),
      endAt: addDays(now, 14, 16, 0),
      durationHours: '5.00',
      capacity: 14,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: 'Любовь к животным, аккуратность, помощь на стойке информации и с фотозоной.',
      whatToBring: 'Удобная обувь, головной убор, бутылка воды.',
      coordinatorName: 'Елена Ким',
      coordinatorPhone: '+996550540410',
      coordinatorEmail: 'elena.lapki@volungo.kg',
      coordinatorTelegram: '@dos_lapki_coord',
      contactInfo: 'Сбор в 10:30 для установки фотозоны и информационной стойки',
      imageUrl: '/images/events/animals-cats.jpg',
      status: 'published' as const,
      description:
        'Открытая городская встреча, где гости могут познакомиться с животными из приюта и узнать, как ответственно взять питомца домой.',
    },
    {
      orgSlug: 'ala-too-start-demo',
      slug: 'blagotvoritelnyi-zabeg-bishkek-green-run',
      title: 'Волонтёры на благотворительный забег Bishkek Green Run',
      category: 'sport',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Парк Победы им. Д. Асанова',
      meetingPoint: 'Стартовая арка у главной аллеи парка',
      meetingLat: '42.826600',
      meetingLng: '74.611900',
      startAt: addDays(now, 11, 7, 30),
      endAt: addDays(now, 11, 12, 30),
      durationHours: '5.00',
      capacity: 60,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: 'Энергичность, пунктуальность, спортивная обувь.',
      whatToBring: 'Удобная спортивная одежда, ветровка на утро, заряженный телефон. Манишку и завтрак выдаём.',
      coordinatorName: 'Руслан Абдрахманов',
      coordinatorPhone: '+996705650511',
      coordinatorEmail: 'ruslan.run@volungo.kg',
      coordinatorTelegram: '@ruslan_alatoo',
      contactInfo: 'Штаб волонтёров открыт с 07:15 у стартовой арки',
      imageUrl: '/images/events/sport.jpg',
      status: 'published' as const,
      description:
        'Нужны помощники на пунктах выдачи воды, навигации по трассе, камере хранения и вручении медалей финишёрам.',
    },
    {
      orgSlug: 'ala-too-start-demo',
      slug: 'den-donora-i-profilaktiki-zdorovya',
      title: 'Сопровождение акции «День добровольного донора»',
      category: 'medicine',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Республиканский центр крови, пр. Ч. Айтматова, 60',
      meetingPoint: 'Холл 1-го этажа у стойки регистрации',
      meetingLat: '42.843900',
      meetingLng: '74.587700',
      startAt: addDays(now, 13, 8, 30),
      endAt: addDays(now, 13, 13, 30),
      durationHours: '5.00',
      capacity: 18,
      minAge: 18,
      requiresParentalConsent: false,
      requirements: 'Вежливость, внимательность, готовность помогать с регистрацией и зоной отдыха доноров.',
      whatToBring: 'Удостоверение личности, аккуратная удобная одежда, сменная обувь или бахилы.',
      coordinatorName: 'Айнура Султанова',
      coordinatorPhone: '+996705650520',
      coordinatorEmail: 'ainura.med@volungo.kg',
      coordinatorTelegram: '@ainura_donor',
      contactInfo: 'Инструктаж волонтёров в холле центра в 08:15',
      imageUrl: '/images/events/medicine.jpg',
      status: 'published' as const,
      description:
        'Помогаем организовать комфортный поток участников донорской акции: встречаем гостей, выдаём памятки и тёплый сладкий чай после сдачи крови.',
    },
    {
      orgSlug: 'bilim-ordo-demo',
      slug: 'inklyuzivnyi-forum-molodezhi-bishkek',
      title: 'Волонтёрская команда инклюзивного молодёжного форума',
      category: 'social',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Дворец молодёжи, пр. Манаса, 45',
      meetingPoint: 'Центральное фойе, стойка регистрации волонтёров',
      meetingLat: '42.871200',
      meetingLng: '74.587100',
      startAt: addDays(now, 16, 9, 0),
      endAt: addDays(now, 16, 15, 0),
      durationHours: '6.00',
      capacity: 30,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Умение работать в команде, соблюдение этики инклюзивного общения (проводим короткий брифинг).',
      whatToBring: 'Удобная опрятная одежда, блокнот, заряженный телефон.',
      coordinatorName: 'Бекзат Нурланов',
      coordinatorPhone: '+996772430322',
      coordinatorEmail: 'bekzat@volungo.kg',
      coordinatorTelegram: '@bekzat_forum',
      contactInfo: 'Брифинг волонтёров в 08:30 в день форума',
      imageUrl: '/images/events/social.jpg',
      status: 'published' as const,
      description:
        'Помогаем спикерам и участникам с разным опытом и возможностями здоровья чувствовать себя максимально комфортно на всех площадках форума.',
    },
    {
      orgSlug: 'muras-culture-demo',
      slug: 'festival-knig-i-bibliotek-karakol',
      title: 'Книжный фестиваль и обновление сельских библиотек',
      category: 'culture',
      format: 'offline' as const,
      city: 'Каракол',
      location: 'Городская библиотека и центральная площадь, ул. Токтогула, 250',
      meetingPoint: 'Вход в читальный зал городской библиотеки',
      meetingLat: '42.490700',
      meetingLng: '78.393600',
      startAt: addDays(now, 15, 10, 0),
      endAt: addDays(now, 15, 16, 0),
      durationHours: '6.00',
      capacity: 22,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: 'Аккуратность при работе с книгами, дружелюбие в общении с посетителями.',
      whatToBring: 'Тёплая кофта по погоде, вода, по желанию — 1–2 книги для книгообмена.',
      coordinatorName: 'Жылдыз Эсенкулова',
      coordinatorPhone: '+996551760610',
      coordinatorEmail: 'zhyldyz@volungo.kg',
      coordinatorTelegram: '@muras_karakol',
      contactInfo: 'Координатор Жылдыз встречает волонтёров у входа в 09:40',
      imageUrl: '/images/events/culture.jpg',
      status: 'published' as const,
      description:
        'Организуем книгообмен, приём книг на кыргызском и русском языках для школьных библиотек Иссык-Кульской области и детскую зону чтения.',
    },
    {
      orgSlug: 'muras-culture-demo',
      slug: 'cifrovoi-arhiv-staryh-fotografii-kg',
      title: 'Оцифровка и описание исторических фотографий Кыргызстана',
      category: 'culture',
      format: 'online' as const,
      city: 'Онлайн',
      location: 'Удалённо через общую базу проекта «Мурас»',
      meetingPoint: 'Онлайн-пространство (доступ высылается одобренным волонтёрам)',
      meetingLat: null,
      meetingLng: null,
      startAt: addDays(now, 18, 17, 0),
      endAt: addDays(now, 18, 20, 0),
      durationHours: '3.00',
      capacity: 25,
      minAge: 14,
      requiresParentalConsent: false,
      requirements: 'Ноутбук, грамотная письменная речь и внимательность к деталям.',
      whatToBring: 'Компьютер или ноутбук со стабильным интернетом.',
      coordinatorName: 'Жылдыз Эсенкулова',
      coordinatorPhone: '+996551760610',
      coordinatorEmail: 'zhyldyz@volungo.kg',
      coordinatorTelegram: '@muras_karakol',
      contactInfo: 'Инструкция и ссылка на рабочий документ открываются после одобрения заявки',
      imageUrl: '/images/events/culture-archive.jpg',
      status: 'published' as const,
      description:
        'Помогаем составлять текстовые описания, даты и географические метки к архивным снимкам городов и культурных событий XX века.',
    },
    {
      orgSlug: 'ala-too-start-demo',
      slug: 'otkrytaya-zaryadka-osh-park',
      title: 'Помощь в проведении инклюзивного спортивного утра в Оше',
      category: 'sport',
      format: 'offline' as const,
      city: 'Ош',
      location: 'Парк им. Токтогула Сатылганова, г. Ош',
      meetingPoint: 'У главной сцены парка',
      meetingLat: '40.528300',
      meetingLng: '72.798500',
      startAt: addDays(now, 17, 8, 30),
      endAt: addDays(now, 17, 11, 30),
      durationHours: '3.00',
      capacity: 20,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: 'Спортивная форма и позитивный настрой.',
      whatToBring: 'Спортивная одежда, кепка, бутылка воды.',
      coordinatorName: 'Максат Жолдошев',
      coordinatorPhone: '+996705650530',
      coordinatorEmail: 'maksat.osh@volungo.kg',
      coordinatorTelegram: '@maksat_osh_sport',
      contactInfo: 'Сбор у главной сцены парка в 08:15',
      imageUrl: '/images/events/sport-morning.jpg',
      status: 'published' as const,
      description:
        'Проводим семейные эстафеты, разминку и командные игры для школьников и жителей Оша.',
    },
    {
      orgSlug: 'zhyluu-zhurok-demo',
      slug: 'blagotvoritelnaya-yarmarka-remeslennikov',
      title: 'Организационная помощь на благотворительной ярмарке',
      category: 'other',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Бульвар Эркиндик, район Дубового парка',
      meetingPoint: 'Информационная стойка в центре бульвара напротив галереи',
      meetingLat: '42.877800',
      meetingLng: '74.605600',
      startAt: addDays(now, 20, 10, 0),
      endAt: addDays(now, 20, 15, 0),
      durationHours: '5.00',
      capacity: 24,
      minAge: 15,
      requiresParentalConsent: true,
      requirements: 'Коммуникабельность и готовность помогать участникам ярмарки с расстановкой столов и навигацией.',
      whatToBring: 'Удобная обувь, вода, панама или кепка.',
      coordinatorName: 'Алина Мамытова',
      coordinatorPhone: '+996700320220',
      coordinatorEmail: 'alina@volungo.kg',
      coordinatorTelegram: '@alina_charity',
      contactInfo: 'Брифинг участников ярмарки в 09:30 у информационной стойки',
      imageUrl: '/images/events/other.jpg',
      status: 'published' as const,
      description:
        'Средства от ярмарки направляются на покупку развивающих наборов для детских реабилитационных центров.',
    },
    // Completed past events
    {
      orgSlug: 'zelenyi-bishkek-demo',
      slug: 'osennii-eko-marafon-karagachevaya-roshcha',
      title: 'Эко-марафон по уборке Карагачёвой рощи',
      category: 'ecology',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'Карагачёвая роща, центральный вход',
      meetingPoint: 'У главного входа в парк',
      meetingLat: '42.898100',
      meetingLng: '74.614000',
      startAt: addDays(now, -18, 9, 30),
      endAt: addDays(now, -18, 13, 30),
      durationHours: '4.00',
      capacity: 50,
      minAge: 14,
      requiresParentalConsent: true,
      requirements: 'Удобная обувь и одежда по сезону.',
      whatToBring: 'Бутылка воды, рабочая одежда.',
      coordinatorName: 'Айбек Токтосунов',
      coordinatorPhone: '+996555210110',
      coordinatorEmail: 'aibek.eco@volungo.kg',
      coordinatorTelegram: '@aibek_ecobishkek',
      contactInfo: 'Мероприятие завершено',
      imageUrl: '/images/events/ecology-park.jpg',
      status: 'completed' as const,
      description:
        'Совместная городская акция по очистке парковой зоны и сбору вторсырья в Карагачёвой роще.',
    },
    {
      orgSlug: 'bilim-ordo-demo',
      slug: 'shkola-volontera-bishkek-start',
      title: 'Вводный тренинг «Школа волонтёра Бишкека»',
      category: 'education',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'ул. Тыныстанова, 193, конференц-зал',
      meetingPoint: 'Конференц-зал, 1-й этаж',
      meetingLat: '42.873300',
      meetingLng: '74.607500',
      startAt: addDays(now, -10, 14, 0),
      endAt: addDays(now, -10, 17, 0),
      durationHours: '3.00',
      capacity: 30,
      minAge: 14,
      requiresParentalConsent: false,
      requirements: 'Желание развиваться в волонтёрстве.',
      whatToBring: 'Блокнот и ручка.',
      coordinatorName: 'Салтанат Омурова',
      coordinatorPhone: '+996772430310',
      coordinatorEmail: 'saltanat@volungo.kg',
      coordinatorTelegram: '@saltanat_bilim',
      contactInfo: 'Мероприятие завершено',
      imageUrl: '/images/events/education.jpg',
      status: 'completed' as const,
      description:
        'Практический тренинг по безопасности на мероприятиях, командной работе и эффективной коммуникации с благополучателями.',
    },
    {
      orgSlug: 'dos-lapki-demo',
      slug: 'zimnee-uteplenie-volerov-priyuta',
      title: 'Утепление вольеров и сбор корма для приюта',
      category: 'animals',
      format: 'offline' as const,
      city: 'Бишкек',
      location: 'с. Новопокровка, ул. Ленина, 42',
      meetingPoint: 'Ворота приюта «Дос Лапки»',
      meetingLat: '42.885100',
      meetingLng: '74.712400',
      startAt: addDays(now, -5, 10, 0),
      endAt: addDays(now, -5, 14, 30),
      durationHours: '4.50',
      capacity: 20,
      minAge: 16,
      requiresParentalConsent: true,
      requirements: 'Тёплая рабочая одежда и перчатки.',
      whatToBring: 'Сменные перчатки, термос с чаем.',
      coordinatorName: 'Елена Ким',
      coordinatorPhone: '+996550540410',
      coordinatorEmail: 'elena.lapki@volungo.kg',
      coordinatorTelegram: '@dos_lapki_coord',
      contactInfo: 'Мероприятие завершено',
      imageUrl: '/images/events/animals.jpg',
      status: 'completed' as const,
      description:
        'Подготовили вольеры к прохладному сезону, заменили подстилки и разгрузили партию корма.',
    },
  ];

  const eventMap = new Map<string, { id: string; orgId: string; duration: string; startAt: Date }>();
  for (const e of demoEvents) {
    const orgId = orgMap.get(e.orgSlug);
    if (!orgId) continue;
    const existing = await db
      .select()
      .from(schema.events)
      .where(eq(schema.events.slug, e.slug))
      .limit(1);
    if (existing.length > 0) {
      eventMap.set(e.slug, {
        id: existing[0].id,
        orgId,
        duration: e.durationHours,
        startAt: existing[0].startAt,
      });
      // Non-destructively upgrade old .svg/.png or duplicated generic category covers on seeded events
      const isGenericCategoryCover = existing[0].imageUrl === `/images/events/${e.category}.jpg`;
      if (
        existing[0].imageUrl.endsWith('.svg') ||
        existing[0].imageUrl.endsWith('.png') ||
        (isGenericCategoryCover && existing[0].imageUrl !== e.imageUrl) ||
        !existing[0].meetingPoint
      ) {
        await db
          .update(schema.events)
          .set({
            imageUrl: e.imageUrl,
            meetingPoint: e.meetingPoint,
            meetingLat: e.meetingLat,
            meetingLng: e.meetingLng,
            whatToBring: e.whatToBring,
            coordinatorName: e.coordinatorName,
            coordinatorPhone: e.coordinatorPhone,
            coordinatorEmail: e.coordinatorEmail,
            coordinatorTelegram: e.coordinatorTelegram,
          })
          .where(eq(schema.events.id, existing[0].id));
        report.updatedMetadata++;
      } else {
        report.skipped++;
      }
    } else {
      const [created] = await db
        .insert(schema.events)
        .values({
          organizationId: orgId,
          title: e.title,
          slug: e.slug,
          description: e.description,
          category: e.category,
          format: e.format,
          city: e.city,
          location: e.location,
          meetingPoint: e.meetingPoint,
          meetingLat: e.meetingLat,
          meetingLng: e.meetingLng,
          startAt: e.startAt,
          endAt: e.endAt,
          durationHours: e.durationHours,
          capacity: e.capacity,
          requirements: e.requirements,
          whatToBring: e.whatToBring,
          minAge: e.minAge,
          requiresParentalConsent: e.requiresParentalConsent,
          coordinatorName: e.coordinatorName,
          coordinatorPhone: e.coordinatorPhone,
          coordinatorEmail: e.coordinatorEmail,
          coordinatorTelegram: e.coordinatorTelegram,
          contactInfo: e.contactInfo,
          imageUrl: e.imageUrl,
          status: e.status,
          isDemo: true,
        })
        .returning({ id: schema.events.id, startAt: schema.events.startAt });
      eventMap.set(e.slug, { id: created.id, orgId, duration: e.durationHours, startAt: created.startAt });
      report.eventsInserted++;
    }
  }

  // Applications & Confirmed Hours
  const completedPairs: Array<{
    volunteerIdx: number;
    eventSlug: string;
    status: 'completed' | 'accepted' | 'pending';
    confirmHours?: string;
  }> = [
    { volunteerIdx: 0, eventSlug: 'osennii-eko-marafon-karagachevaya-roshcha', status: 'completed', confirmHours: '4.00' },
    { volunteerIdx: 0, eventSlug: 'shkola-volontera-bishkek-start', status: 'completed', confirmHours: '3.00' },
    { volunteerIdx: 0, eventSlug: 'posadka-derevev-botanicheskii-sad', status: 'accepted' },
    { volunteerIdx: 1, eventSlug: 'osennii-eko-marafon-karagachevaya-roshcha', status: 'completed', confirmHours: '4.00' },
    { volunteerIdx: 1, eventSlug: 'shkola-volontera-bishkek-start', status: 'completed', confirmHours: '3.00' },
    { volunteerIdx: 1, eventSlug: 'zimnee-uteplenie-volerov-priyuta', status: 'completed', confirmHours: '4.50' },
    { volunteerIdx: 1, eventSlug: 'cifrovaya-gramotnost-dlya-pozhilyh', status: 'pending' },
    { volunteerIdx: 2, eventSlug: 'zimnee-uteplenie-volerov-priyuta', status: 'completed', confirmHours: '4.50' },
    { volunteerIdx: 2, eventSlug: 'vyguly-i-uhod-v-priyute-dos-lapki', status: 'accepted' },
    { volunteerIdx: 3, eventSlug: 'shkola-volontera-bishkek-start', status: 'completed', confirmHours: '3.00' },
    { volunteerIdx: 4, eventSlug: 'osennii-eko-marafon-karagachevaya-roshcha', status: 'completed', confirmHours: '4.00' },
  ];

  for (const item of completedPairs) {
    const vId = volunteerIds[item.volunteerIdx];
    const ev = eventMap.get(item.eventSlug);
    if (!vId || !ev) continue;

    const insertedApps = await db
      .insert(schema.applications)
      .values({
        eventId: ev.id,
        volunteerUserId: vId,
        status: item.status,
        message: 'Рад(а) присоединиться к мероприятию и помочь команде!',
        parentalConsentAccepted: true,
        attendanceConfirmed: item.status === 'completed',
        attendanceStatus: item.status === 'completed' ? 'present' : 'unmarked',
        attendanceConfirmedAt: item.status === 'completed' ? addDays(now, -4, 18, 0) : null,
        attendanceMarkedAt: item.status === 'completed' ? addDays(now, -4, 18, 0) : null,
        attendanceMarkedBy: item.status === 'completed' ? adminId : null,
        reviewedBy: adminId,
        reviewedAt: addDays(now, -6, 12, 0),
        isDemo: true,
      })
      .onConflictDoNothing()
      .returning({ id: schema.applications.id });

    if (insertedApps.length > 0) {
      report.applicationsInserted++;
      if (item.confirmHours) {
        const confirmedAt = addDays(now, -3, 15, 0);
        const insertedHrs = await db
          .insert(schema.volunteerHours)
          .values({
            volunteerUserId: vId,
            eventId: ev.id,
            applicationId: insertedApps[0].id,
            organizationId: ev.orgId,
            hours: item.confirmHours,
            status: 'confirmed',
            note: 'Участие подтверждено организатором',
            certificateCode: generateCertificateCode(),
            issuedAt: confirmedAt,
            participatedAt: ev.startAt,
            confirmedBy: adminId,
            confirmedAt,
            isDemo: true,
          })
          .onConflictDoNothing()
          .returning({ id: schema.volunteerHours.id });
        if (insertedHrs.length > 0) {
          report.hoursInserted++;
        }
      }
    } else {
      report.skipped++;
    }
  }

  // Backfill certificate codes on any existing confirmed hours that lack one
  const missingCertRows = await db
    .select({
      id: schema.volunteerHours.id,
      confirmedAt: schema.volunteerHours.confirmedAt,
      eventStartAt: schema.events.startAt,
    })
    .from(schema.volunteerHours)
    .innerJoin(schema.events, eq(schema.volunteerHours.eventId, schema.events.id))
    .where(isNull(schema.volunteerHours.certificateCode));

  for (const row of missingCertRows) {
    await db
      .update(schema.volunteerHours)
      .set({
        certificateCode: generateCertificateCode(),
        issuedAt: row.confirmedAt || new Date(),
        participatedAt: row.eventStartAt,
      })
      .where(eq(schema.volunteerHours.id, row.id));
    report.updatedMetadata++;
  }

  return report;
}
