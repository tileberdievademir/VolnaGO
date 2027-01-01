import { z } from 'zod';
import {
  CONTACTS_PRIVACY_MODES,
  EVENT_FORMATS,
  EVENT_STATUSES,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
  REVIEW_MODERATION_STATUSES,
  VERIFICATION_STATUSES,
} from '../../shared/constants';
import { normalizeKyrgyzPhone } from '../utils/phone';

function normalizeOptionalUrl(raw: string): string {
  const v = raw.trim();
  if (!v) return '';
  if (v.startsWith('/') || v.startsWith('https://') || v.startsWith('http://')) {
    return v;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(v)) {
    return `https://${v}`;
  }
  return v;
}

function normalizeSocialUrl(raw: string, platform: 'telegram' | 'instagram' | 'facebook' | 'website'): string {
  const v = raw.trim();
  if (!v) return '';
  if (v.startsWith('https://') || v.startsWith('http://')) return v;
  if (platform === 'telegram') {
    if (v.startsWith('@')) return `https://t.me/${v.slice(1)}`;
    if (/^[a-z0-9_]{3,64}$/i.test(v)) return `https://t.me/${v}`;
  }
  if (platform === 'instagram') {
    if (v.startsWith('@')) return `https://instagram.com/${v.slice(1)}`;
    if (/^[a-z0-9._]{2,64}$/i.test(v) && !v.includes('/')) return `https://instagram.com/${v}`;
  }
  return normalizeOptionalUrl(v);
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .transform(normalizeOptionalUrl)
  .refine(
    (v) => v === '' || v.startsWith('/') || v.startsWith('https://') || v.startsWith('http://'),
    'Укажите корректную ссылку (например, https://volnago.kg)',
  );

const safeImageSchema = z
  .string()
  .trim()
  .max(2_200_000, 'Изображение слишком большое. Выберите файл меньшего размера.')
  .refine(
    (v) =>
      v === '' ||
      v.startsWith('/') ||
      v.startsWith('https://') ||
      v.startsWith('http://') ||
      /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v),
    'Поддерживаются ссылки (https://..., /...) или загруженные изображения (JPG, PNG, WebP)',
  );

export const optionalKyrgyzPhoneSchema = z
  .string()
  .trim()
  .max(40)
  .optional()
  .nullable()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const normalized = normalizeKyrgyzPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Введите корректный номер телефона Кыргызстана в формате +996 XXX XXX XXX',
      });
      return z.NEVER;
    }
    return normalized;
  });

const socialLinksSchema = z
  .object({
    telegram: z
      .string()
      .trim()
      .max(255)
      .optional()
      .default('')
      .transform((v) => normalizeSocialUrl(v, 'telegram')),
    instagram: z
      .string()
      .trim()
      .max(255)
      .optional()
      .default('')
      .transform((v) => normalizeSocialUrl(v, 'instagram')),
    facebook: z
      .string()
      .trim()
      .max(255)
      .optional()
      .default('')
      .transform((v) => normalizeSocialUrl(v, 'facebook')),
    website: z
      .string()
      .trim()
      .max(255)
      .optional()
      .default('')
      .transform((v) => normalizeSocialUrl(v, 'website')),
  })
  .strict();

export const registerSchema = z
  .object({
    email: z.string().trim().email('Введите корректный адрес электронной почты').max(255),
    password: z
      .string()
      .min(8, 'Пароль должен содержать минимум 8 символов')
      .max(128, 'Пароль слишком длинный'),
    accountType: z.enum(['volunteer', 'organization'], {
      errorMap: () => ({ message: 'Выберите тип аккаунта: волонтёр или организация' }),
    }),
    displayName: z.string().trim().min(2, 'Укажите имя или название (минимум 2 символа)').max(120),
    city: z.string().trim().min(2).max(100).default('Бишкек'),
    organizationType: z.string().trim().max(80).optional(),
    description: z.string().trim().max(3000).optional(),
    contactPhone: optionalKyrgyzPhoneSchema,
    focusAreas: z.array(z.string().trim().min(1).max(64)).max(12).optional(),
    volunteerDirections: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
    isMinor: z.boolean().optional().default(false),
    parentalConsentConfirmed: z.boolean().optional().default(false),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email('Введите корректный email'),
    password: z.string().min(1, 'Введите пароль'),
  })
  .strict();

export const founderAuthSchema = z
  .object({
    email: z.string().trim().email('Введите корректный email владельца').max(255),
    password: z.string().min(8, 'Пароль должен содержать минимум 8 символов').max(128),
    accessKey: z.string().trim().min(6, 'Введите секретный ключ создателя').max(256),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: z.string().trim().email('Введите корректный email'),
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Некорректный токен восстановления'),
    newPassword: z.string().min(8, 'Новый пароль должен содержать минимум 8 символов').max(128),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Введите текущий пароль'),
    newPassword: z.string().min(8, 'Новый пароль должен содержать минимум 8 символов').max(128),
  })
  .strict();

export const updateVolunteerProfileSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Имя должно содержать минимум 2 символа').max(120).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    bio: z.string().trim().max(1000).optional(),
    interests: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
    skills: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
    volunteerDirections: z.array(z.string().trim().min(1).max(64)).max(15).optional(),
    avatarUrl: safeImageSchema.nullable().optional(),
    isPublic: z.boolean().optional(),
    showInRating: z.boolean().optional(),
    isMinor: z.boolean().optional(),
    parentalConsentConfirmed: z.boolean().optional(),
    guardianContactNote: z.string().trim().max(300).nullable().optional(),
  })
  .strict();

export const updateOrganizationSchema = z
  .object({
    name: z.string().trim().min(2, 'Укажите название организации').max(180).optional(),
    description: z.string().trim().max(3000).optional(),
    mission: z.string().trim().max(1000).optional(),
    focusAreas: z.array(z.string().trim().min(1).max(64)).max(12).optional(),
    organizationType: z.string().trim().min(2).max(80).optional(),
    logoUrl: safeImageSchema.nullable().optional(),
    city: z.string().trim().min(2).max(100).optional(),
    address: z.string().trim().max(255).nullable().optional(),
    website: safeUrlSchema.nullable().optional(),
    socialLinks: socialLinksSchema.optional(),
    contactsPrivacy: z.enum(CONTACTS_PRIVACY_MODES).optional(),
    contactEmail: z
      .string()
      .trim()
      .max(255)
      .email('Некорректный контактный email')
      .or(z.literal(''))
      .nullable()
      .optional(),
    contactPhone: optionalKyrgyzPhoneSchema,
  })
  .strict();

export const createEventSchema = z
  .object({
    title: z.string().trim().min(4, 'Название мероприятия должно содержать минимум 4 символа').max(200),
    description: z.string().trim().min(10, 'Добавьте описание мероприятия (минимум 10 символов)').max(5000),
    category: z.string().trim().min(2).max(64),
    format: z.enum(EVENT_FORMATS).default('offline'),
    city: z.string().trim().min(2).max(100).default('Бишкек'),
    location: z.string().trim().min(3, 'Укажите точный адрес или площадку').max(255),
    meetingPoint: z.string().trim().max(255).optional().default(''),
    meetingLat: z.coerce.number().min(-90).max(90).nullable().optional(),
    meetingLng: z.coerce.number().min(-180).max(180).nullable().optional(),
    startAt: z.string().datetime({ offset: true, message: 'Укажите корректную дату начала' }),
    endAt: z.string().datetime({ offset: true, message: 'Укажите корректную дату окончания' }),
    durationHours: z.coerce
      .number()
      .positive('Продолжительность должна быть больше 0')
      .max(24, 'Максимум 24 часа за одно событие'),
    capacity: z.coerce.number().int().min(1, 'Укажите минимум 1 место').max(5000),
    requirements: z.string().trim().max(2000).optional().default(''),
    whatToBring: z.string().trim().max(2000).optional().default(''),
    minAge: z.coerce.number().int().min(12).max(99).optional().default(14),
    requiresParentalConsent: z.boolean().optional().default(false),
    coordinatorName: z.string().trim().max(120).optional().default(''),
    coordinatorPhone: optionalKyrgyzPhoneSchema,
    coordinatorEmail: z
      .string()
      .trim()
      .max(255)
      .email('Некорректный email координатора')
      .or(z.literal(''))
      .nullable()
      .optional(),
    coordinatorTelegram: z.string().trim().max(120).optional().default(''),
    contactInfo: z.string().trim().max(255).optional().default(''),
    imageUrl: safeImageSchema.optional().default('/images/events/other.jpg'),
    status: z.enum(['draft', 'published']).optional().default('published'),
  })
  .strict()
  .refine((d) => new Date(d.endAt).getTime() > new Date(d.startAt).getTime(), {
    message: 'Время окончания должно быть позже времени начала',
    path: ['endAt'],
  });

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(4).max(200).optional(),
    description: z.string().trim().min(10, 'Добавьте описание мероприятия (минимум 10 символов)').max(5000).optional(),
    category: z.string().trim().min(2).max(64).optional(),
    format: z.enum(EVENT_FORMATS).optional(),
    city: z.string().trim().min(2).max(100).optional(),
    location: z.string().trim().min(3).max(255).optional(),
    meetingPoint: z.string().trim().max(255).optional(),
    meetingLat: z.coerce.number().min(-90).max(90).nullable().optional(),
    meetingLng: z.coerce.number().min(-180).max(180).nullable().optional(),
    startAt: z.string().datetime({ offset: true }).optional(),
    endAt: z.string().datetime({ offset: true }).optional(),
    durationHours: z.coerce.number().positive().max(24).optional(),
    capacity: z.coerce.number().int().min(1).max(5000).optional(),
    requirements: z.string().trim().max(2000).optional(),
    whatToBring: z.string().trim().max(2000).optional(),
    minAge: z.coerce.number().int().min(12).max(99).optional(),
    requiresParentalConsent: z.boolean().optional(),
    coordinatorName: z.string().trim().max(120).nullable().optional(),
    coordinatorPhone: optionalKyrgyzPhoneSchema,
    coordinatorEmail: z
      .string()
      .trim()
      .max(255)
      .email('Некорректный email координатора')
      .or(z.literal(''))
      .nullable()
      .optional(),
    coordinatorTelegram: z.string().trim().max(120).nullable().optional(),
    contactInfo: z.string().trim().max(255).nullable().optional(),
    imageUrl: safeImageSchema.optional(),
    status: z.enum(['draft', 'published', 'cancelled', 'completed', 'archived']).optional(),
  })
  .strict();

export const createApplicationSchema = z
  .object({
    message: z.string().trim().max(1000).optional().default(''),
    contactPhone: optionalKyrgyzPhoneSchema,
    parentalConsentAccepted: z.boolean().optional().default(false),
  })
  .strict();

export const joinWaitlistSchema = z
  .object({
    message: z.string().trim().max(1000).optional().default(''),
    contactPhone: optionalKyrgyzPhoneSchema,
  })
  .strict();

export const respondWaitlistSchema = z
  .object({
    accept: z.boolean(),
  })
  .strict();

export const createInvitationSchema = z
  .object({
    volunteerUserId: z.string().uuid('Некорректный идентификатор волонтёра'),
    eventId: z.string().uuid('Некорректный идентификатор мероприятия'),
    message: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export const respondInvitationSchema = z
  .object({
    accept: z.boolean(),
  })
  .strict();

export const updateChecklistSchema = z
  .object({
    checklistState: z.record(z.string().max(64), z.boolean()),
  })
  .strict();

export const reviewApplicationSchema = z
  .object({
    status: z.enum(['accepted', 'rejected']),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const confirmAttendanceSchema = z
  .object({
    attendanceStatus: z.enum(['present', 'absent']).optional(),
    attended: z.boolean().optional(),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict()
  .refine((v) => v.attendanceStatus !== undefined || v.attended !== undefined, {
    message: 'Укажите статус явки: пришёл или не пришёл',
  });

export const confirmHoursSchema = z
  .object({
    applicationId: z.string().uuid('Некорректный идентификатор заявки'),
    hours: z.coerce.number().positive('Часы должны быть больше 0').max(24, 'Не более 24 часов'),
    status: z.enum(['confirmed', 'rejected']).default('confirmed'),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const createReviewSchema = z
  .object({
    eventId: z.string().uuid('Некорректный идентификатор мероприятия'),
    rating: z.coerce.number().int().min(1, 'Оценка от 1 до 5').max(5, 'Оценка от 1 до 5'),
    comment: z.string().trim().min(10, 'Напишите отзыв (минимум 10 символов)').max(1500),
  })
  .strict();

export const createReportSchema = z
  .object({
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: z.string().uuid('Некорректный идентификатор объекта'),
    reason: z.string().trim().min(3, 'Укажите причину жалобы').max(120),
    details: z.string().trim().max(1500).optional().default(''),
  })
  .strict();

// Admin schemas
export const adminVerifyOrgSchema = z
  .object({
    verificationStatus: z.enum(VERIFICATION_STATUSES),
    verificationNote: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const adminModerateEventSchema = z
  .object({
    status: z.enum(EVENT_STATUSES),
    reason: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const adminBlockUserSchema = z
  .object({
    isBlocked: z.boolean(),
    blockedReason: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const adminModerateReviewSchema = z
  .object({
    moderationStatus: z.enum(REVIEW_MODERATION_STATUSES),
  })
  .strict();

export const adminResolveReportSchema = z
  .object({
    status: z.enum(REPORT_STATUSES),
    resolutionNote: z.string().trim().max(1000).optional().default(''),
  })
  .strict();

export const adminModerateHoursSchema = z
  .object({
    status: z.enum(['confirmed', 'rejected']),
    note: z.string().trim().max(500).optional().default(''),
  })
  .strict();

export const adminCategorySchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(64)
      .regex(/^[a-z0-9-]+$/, 'Slug может содержать только латинские буквы, цифры и дефис'),
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).optional().default(''),
    icon: z.string().trim().max(64).optional().default('sparkles'),
    sortOrder: z.coerce.number().int().min(0).max(999).optional().default(50),
    isActive: z.boolean().optional().default(true),
  })
  .strict();
