import type {
  ApplicationStatus,
  AttendanceStatus,
  ContactsPrivacyMode,
  EventFormat,
  EventStatus,
  HoursStatus,
  InvitationStatus,
  ReportStatus,
  ReportTargetType,
  ReviewModerationStatus,
  UserRole,
  VerificationStatus,
  WaitlistStatus,
} from './constants';

export interface SocialLinks {
  telegram?: string;
  instagram?: string;
  facebook?: string;
  website?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  isBlocked: boolean;
  isDemo: boolean;
  createdAt: string;
  volunteerProfile?: VolunteerProfileDTO | null;
  organization?: OrganizationSummaryDTO | null;
  unreadNotificationsCount: number;
}

export interface VolunteerProfileDTO {
  id: string;
  userId: string;
  displayName: string;
  city: string;
  bio: string;
  interests: string[];
  skills: string[];
  volunteerDirections: string[];
  avatarUrl: string | null;
  isPublic: boolean;
  showInRating: boolean;
  isMinor: boolean;
  parentalConsentConfirmed: boolean;
}

export interface OrganizationSummaryDTO {
  id: string;
  ownerUserId?: string;
  name: string;
  slug: string;
  description: string;
  mission: string;
  focusAreas: string[];
  organizationType: string;
  logoUrl: string | null;
  city: string;
  address: string | null;
  website: string | null;
  socialLinks: SocialLinks;
  contactsPrivacy: ContactsPrivacyMode;
  contactEmail?: string | null;
  contactPhone?: string | null;
  verificationStatus: VerificationStatus;
  verificationNote?: string | null;
  isDemo: boolean;
  eventsCount: number;
  averageRating: number | null;
  reviewsCount: number;
  createdAt: string;
}

export interface ProtectedContactsDTO {
  allowed: boolean;
  reason?: string;
  coordinatorName: string | null;
  coordinatorPhone: string | null;
  coordinatorEmail: string | null;
  coordinatorTelegram: string | null;
  contactInfo: string | null;
  organizationPhone: string | null;
  organizationEmail: string | null;
  socialLinks: SocialLinks;
}

export interface EventCardDTO {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  organizationLogoUrl: string | null;
  organizationVerificationStatus: VerificationStatus;
  title: string;
  slug: string;
  description: string;
  category: string;
  format: EventFormat;
  city: string;
  location: string;
  meetingPoint: string;
  meetingLat: number | null;
  meetingLng: number | null;
  startAt: string;
  endAt: string;
  durationHours: number;
  capacity: number;
  acceptedCount: number;
  spotsLeft: number;
  waitlistCount: number;
  requirements: string;
  whatToBring: string;
  minAge: number;
  requiresParentalConsent: boolean;
  coordinatorName?: string | null;
  coordinatorPhone?: string | null;
  coordinatorEmail?: string | null;
  coordinatorTelegram?: string | null;
  contactInfo?: string | null;
  imageUrl: string;
  status: EventStatus;
  isDemo: boolean;
  createdAt: string;
}

export interface WaitlistEntryDTO {
  id: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  volunteerUserId: string;
  volunteerName: string;
  volunteerCity: string;
  position: number;
  status: WaitlistStatus;
  message: string;
  invitedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface EventDetailDTO extends EventCardDTO {
  myApplication?: ApplicationDTO | null;
  myWaitlist?: WaitlistEntryDTO | null;
  canRevealContacts: boolean;
  organizationSocialLinks: SocialLinks;
  reviews: ReviewDTO[];
}

export interface ApplicationDTO {
  id: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  eventStartAt: string;
  eventEndAt: string;
  eventCity: string;
  eventLocation: string;
  eventMeetingPoint: string;
  eventWhatToBring: string;
  eventRequirements: string;
  eventDurationHours: number;
  eventStatus: EventStatus;
  organizationName: string;
  organizationSlug: string;
  volunteerUserId: string;
  volunteerName: string;
  volunteerCity: string;
  volunteerAvatarUrl: string | null;
  volunteerIsMinor?: boolean;
  contactPhone?: string | null;
  coordinatorSummary?: {
    name: string | null;
    phone: string | null;
    email: string | null;
    telegram: string | null;
    note: string | null;
  } | null;
  status: ApplicationStatus;
  message: string;
  parentalConsentAccepted: boolean;
  attendanceConfirmed: boolean;
  attendanceStatus: AttendanceStatus;
  attendanceConfirmedAt: string | null;
  checklistState: Record<string, boolean>;
  hoursRecord?: VolunteerHourDTO | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerHourDTO {
  id: string;
  volunteerUserId: string;
  volunteerName?: string;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  eventStartAt: string;
  applicationId: string | null;
  organizationId: string;
  organizationName: string;
  hours: number;
  status: HoursStatus;
  note: string;
  certificateCode: string | null;
  issuedAt: string | null;
  participatedAt: string | null;
  confirmedAt: string | null;
  isDemo: boolean;
  createdAt: string;
}

export interface CertificateVerificationDTO {
  valid: boolean;
  code: string;
  status: HoursStatus;
  volunteerDisplayName: string;
  organizationName: string;
  organizationSlug: string;
  organizationVerified: boolean;
  eventTitle: string;
  eventSlug: string;
  eventCity: string;
  participatedAt: string;
  hours: number;
  issuedAt: string;
}

export interface ReviewDTO {
  id: string;
  authorUserId: string;
  authorName: string;
  authorAvatarUrl: string | null;
  organizationId: string;
  organizationName?: string;
  eventId: string;
  eventTitle?: string;
  rating: number;
  comment: string;
  moderationStatus: ReviewModerationStatus;
  isDemo: boolean;
  createdAt: string;
}

export interface RatingEntryDTO {
  rank: number;
  userId: string;
  displayName: string;
  city: string;
  avatarUrl: string | null;
  confirmedHours: number;
  completedEvents: number;
  isDemo: boolean;
}

export interface NotificationDTO {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface ReportDTO {
  id: string;
  reporterUserId: string;
  reporterEmail?: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details: string;
  status: ReportStatus;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AdminAuditLogDTO {
  id: string;
  adminUserId: string | null;
  adminEmail: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminVolunteerHourDTO {
  id: string;
  volunteerUserId: string;
  volunteerName: string;
  volunteerEmail: string;
  organizationId: string;
  organizationName: string;
  organizationVerified: boolean;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  hours: number;
  status: HoursStatus;
  certificateCode: string | null;
  note: string;
  confirmedAt: string | null;
  createdAt: string;
}

export interface PlatformStatsDTO {
  volunteersCount: number;
  organizationsCount: number;
  eventsCount: number;
  confirmedHours: number;
  includesDemoData: boolean;
  demoCounts: {
    volunteers: number;
    organizations: number;
    events: number;
    confirmedHours: number;
  };
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PublicVolunteerDTO {
  userId: string;
  displayName: string;
  city: string;
  bio: string;
  avatarUrl: string | null;
  interests: string[];
  skills: string[];
  volunteerDirections: string[];
  isMinor: boolean;
  confirmedHours: number;
  completedEvents: number;
  invitedEventIds: string[];
  sentInvitations: Array<{
    id: string;
    eventId: string;
    eventTitle: string;
    status: InvitationStatus;
  }>;
  appliedEventIds: string[];
  createdAt: string;
}

export interface VolunteerInvitationDTO {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  organizationLogoUrl: string | null;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  eventStartAt: string;
  eventCity: string;
  eventDurationHours: number;
  volunteerUserId: string;
  volunteerName: string;
  volunteerCity: string;
  volunteerAvatarUrl: string | null;
  message: string;
  status: InvitationStatus;
  respondedAt: string | null;
  createdAt: string;
}
