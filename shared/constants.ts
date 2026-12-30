export const USER_ROLES = ['volunteer', 'organization', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const CONTACTS_PRIVACY_MODES = ['authenticated', 'accepted_only', 'hidden'] as const;
export type ContactsPrivacyMode = (typeof CONTACTS_PRIVACY_MODES)[number];

export const EVENT_FORMATS = ['offline', 'online', 'hybrid'] as const;
export type EventFormat = (typeof EVENT_FORMATS)[number];

export const EVENT_STATUSES = [
  'draft',
  'published',
  'cancelled',
  'completed',
  'archived',
  'moderated_hidden',
] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const APPLICATION_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'withdrawn',
  'completed',
  'waitlisted',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const ATTENDANCE_STATUSES = ['unmarked', 'present', 'absent'] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const WAITLIST_STATUSES = ['waiting', 'invited', 'accepted', 'declined', 'cancelled'] as const;
export type WaitlistStatus = (typeof WAITLIST_STATUSES)[number];

export const INVITATION_STATUSES = ['pending', 'accepted', 'declined', 'cancelled'] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const HOURS_STATUSES = ['pending', 'confirmed', 'rejected'] as const;
export type HoursStatus = (typeof HOURS_STATUSES)[number];

export const REVIEW_MODERATION_STATUSES = ['pending', 'approved', 'hidden'] as const;
export type ReviewModerationStatus = (typeof REVIEW_MODERATION_STATUSES)[number];

export const REPORT_STATUSES = ['open', 'in_review', 'resolved', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_TARGET_TYPES = ['event', 'organization', 'user', 'review'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export interface CategoryMeta {
  slug: string;
  name: string;
  description: string;
  icon: string;
}

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  { slug: 'ecology', name: 'Экология', description: 'Озеленение, субботники, переработка и защита природы', icon: 'leaf' },
  { slug: 'children', name: 'Помощь детям', description: 'Наставничество, творческие мастер-классы и поддержка детей', icon: 'baby' },
  { slug: 'elderly', name: 'Помощь пожилым людям', description: 'Забота, адресная помощь и общение с пожилыми', icon: 'heart-handshake' },
  { slug: 'charity', name: 'Благотворительность', description: 'Сборы вещей, продуктовые наборы и гуманитарные акции', icon: 'gift' },
  { slug: 'education', name: 'Образование', description: 'Бесплатные уроки, цифровая грамотность и языковые клубы', icon: 'book-open' },
  { slug: 'animals', name: 'Животные', description: 'Помощь приютам, выгул и уход за бездомными животными', icon: 'paw-print' },
  { slug: 'medicine', name: 'Медицина', description: 'Донорство, профилактика и сопровождение медицинских акций', icon: 'stethoscope' },
  { slug: 'social', name: 'Социальные проекты', description: 'Инклюзия, городские инициативы и поддержка уязвимых групп', icon: 'users' },
  { slug: 'culture', name: 'Культура', description: 'Фестивали, музеи, библиотеки и сохранение наследия', icon: 'palette' },
  { slug: 'sport', name: 'Спорт', description: 'Благотворительные забеги, турниры и здоровый образ жизни', icon: 'trophy' },
  { slug: 'other', name: 'Другое', description: 'Прочие общественно полезные инициативы и акции', icon: 'sparkles' },
];

export const CITIES = [
  'Бишкек',
  'Ош',
  'Каракол',
  'Джалал-Абад',
  'Токмок',
  'Нарын',
  'Талас',
  'Баткен',
  'Онлайн',
] as const;

export const ORGANIZATION_TYPES = [
  'НКО',
  'Благотворительный фонд',
  'Образовательное учреждение',
  'Общественная инициатива',
  'Общественная организация',
  'Социальный бизнес',
] as const;

export const POPULAR_VOLUNTEER_SKILLS = [
  'Организация мероприятий',
  'Фото и видео',
  'Первая помощь',
  'Английский язык',
  'Работа с детьми',
  'Перевод КР/РУ',
  'SMM и дизайн',
  'IT и компьютеры',
  'Водительские права',
] as const;

export const FORMAT_LABELS: Record<EventFormat, string> = {
  offline: 'Офлайн',
  online: 'Онлайн',
  hybrid: 'Гибрид',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: 'Черновик',
  published: 'Открыт набор',
  cancelled: 'Отменено',
  completed: 'Завершено',
  archived: 'В архиве',
  moderated_hidden: 'Скрыто модератором',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'На рассмотрении',
  accepted: 'Одобрена',
  rejected: 'Отклонена',
  cancelled: 'Отменена',
  withdrawn: 'Отозвана',
  completed: 'Завершена',
  waitlisted: 'В листе ожидания',
};

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  unmarked: 'Не отмечено',
  present: 'Пришёл',
  absent: 'Не пришёл',
};

export const WAITLIST_STATUS_LABELS: Record<WaitlistStatus, string> = {
  waiting: 'В очереди',
  invited: 'Приглашён',
  accepted: 'Подтверждено',
  declined: 'Отклонено',
  cancelled: 'Отменено',
};

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: 'Ожидает ответа',
  accepted: 'Принято',
  declined: 'Отклонено',
  cancelled: 'Отозвано',
};

export const HOURS_STATUS_LABELS: Record<HoursStatus, string> = {
  pending: 'Ожидают подтверждения',
  confirmed: 'Подтверждены',
  rejected: 'Отклонены',
};

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  pending: 'На проверке',
  verified: 'Проверено',
  rejected: 'Отклонена',
};

export const CONTACTS_PRIVACY_LABELS: Record<ContactsPrivacyMode, string> = {
  accepted_only: 'Только одобренным участникам',
  authenticated: 'Всем авторизованным пользователям',
  hidden: 'Скрывать до выдачи организатором',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  volunteer: 'Волонтёр',
  organization: 'Организация',
  admin: 'Администратор',
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  open: 'Открыта',
  in_review: 'На рассмотрении',
  resolved: 'Решена',
  dismissed: 'Отклонена',
};

export const PARTICIPANT_CHECKLIST_ITEMS = [
  { key: 'read_description', label: 'Ознакомиться с описанием мероприятия' },
  { key: 'check_datetime', label: 'Проверить дату и время начала' },
  { key: 'prepare_items', label: 'Подготовить необходимые вещи' },
  { key: 'save_address', label: 'Сохранить адрес и точку сбора' },
  { key: 'contact_coordinator', label: 'Связаться с координатором при необходимости' },
] as const;

export function getCategoryName(slug: string): string {
  return DEFAULT_CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
}

export function getCategoryPhoto(slug: string): string {
  const valid = DEFAULT_CATEGORIES.some((c) => c.slug === slug) ? slug : 'other';
  return `/images/events/${valid}.jpg`;
}
