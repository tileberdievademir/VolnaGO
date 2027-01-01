import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  History,
  LayoutDashboard,
  ListOrdered,
  MessageCircle,
  Phone,
  PlusCircle,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import type {
  ApplicationDTO,
  EventCardDTO,
  PaginatedResponse,
  WaitlistEntryDTO,
} from '@shared/types';
import {
  APPLICATION_STATUS_LABELS,
  CITIES,
  CONTACTS_PRIVACY_LABELS,
  DEFAULT_CATEGORIES,
  FORMAT_LABELS,
  ORGANIZATION_TYPES,
  getCategoryName,
  getCategoryPhoto,
  type ApplicationStatus,
  type ContactsPrivacyMode,
  type EventFormat,
} from '@shared/constants';
import { formatDate, formatHours } from '@/lib/format';
import {
  ApplicationStatusBadge,
  AttendanceStatusBadge,
  Badge,
  Button,
  Card,
  DashboardSkeleton,
  EmptyState,
  ErrorState,
  EventStatusBadge,
  HoursStatusBadge,
  Input,
  Modal,
  SafeEventImage,
  Select,
  Textarea,
  VerificationBadge,
  WaitlistStatusBadge,
} from '@/components/ui';
import { ImageUploadField } from '@/components/ImageUploadField';
import { OrgAvatar } from '@/components/OrganizationCard';
import { OrgVolunteersSection } from '@/components/OrgVolunteersSection';

type OrgTab =
  | 'overview'
  | 'profile'
  | 'create'
  | 'events'
  | 'volunteers'
  | 'applications'
  | 'waitlist'
  | 'participants'
  | 'history';

const ORG_TABS: Array<{ key: OrgTab; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Обзор', icon: LayoutDashboard },
  { key: 'profile', label: 'Профиль организации', icon: Building2 },
  { key: 'create', label: 'Создать мероприятие', icon: PlusCircle },
  { key: 'events', label: 'Мероприятия', icon: Calendar },
  { key: 'volunteers', label: 'Волонтёры', icon: UserPlus },
  { key: 'applications', label: 'Заявки', icon: FileText },
  { key: 'waitlist', label: 'Лист ожидания', icon: ListOrdered },
  { key: 'participants', label: 'Явка и часы', icon: Users },
  { key: 'history', label: 'Архив и история', icon: History },
];

function toDateInput(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 86400000 * 3);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bishkek',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '01';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function toTimeInput(iso?: string, fallback = '10:00'): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bishkek',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const h = parts.find((p) => p.type === 'hour')?.value || '10';
  const m = parts.find((p) => p.type === 'minute')?.value || '00';
  return `${h === '24' ? '00' : h}:${m}`;
}

function calcDurationHours(
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string,
): string | null {
  const s = new Date(`${startDate}T${startTime}:00+06:00`);
  const e = new Date(`${endDate || startDate}T${endTime}:00+06:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e.getTime() <= s.getTime()) {
    return null;
  }
  const rawHours = (e.getTime() - s.getTime()) / (1000 * 60 * 60);
  const rounded = Math.min(24, Math.max(0.5, Math.round(rawHours * 2) / 2));
  return String(rounded);
}

export function OrganizationDashboardPage() {
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const org = user?.organization;
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab') as OrgTab | null;

  const [activeTab, setActiveTabState] = useState<OrgTab>(
    requestedTab && ORG_TABS.some((t) => t.key === requestedTab) ? requestedTab : 'overview',
  );

  const setActiveTab = useCallback(
    (tab: OrgTab) => {
      setActiveTabState(tab);
      setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (requestedTab && ORG_TABS.some((t) => t.key === requestedTab) && requestedTab !== activeTab) {
      setActiveTabState(requestedTab);
    }
  }, [requestedTab, activeTab]);
  const [events, setEvents] = useState<EventCardDTO[]>([]);
  const [applications, setApplications] = useState<ApplicationDTO[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntryDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Org Profile state
  const [orgName, setOrgName] = useState(org?.name || '');
  const [orgType, setOrgType] = useState(org?.organizationType || 'НКО');
  const [orgCity, setOrgCity] = useState(org?.city || 'Бишкек');
  const [orgAddress, setOrgAddress] = useState(org?.address || '');
  const [orgWebsite, setOrgWebsite] = useState(org?.website || '');
  const [orgTelegram, setOrgTelegram] = useState(org?.socialLinks?.telegram || '');
  const [orgInstagram, setOrgInstagram] = useState(org?.socialLinks?.instagram || '');
  const [orgContactsPrivacy, setOrgContactsPrivacy] = useState<ContactsPrivacyMode>(
    org?.contactsPrivacy || 'accepted_only',
  );
  const [orgEmail, setOrgEmail] = useState(org?.contactEmail || '');
  const [orgPhone, setOrgPhone] = useState(org?.contactPhone || '');
  const [orgLogo, setOrgLogo] = useState(org?.logoUrl || '');
  const [orgDesc, setOrgDesc] = useState(org?.description || '');
  const [orgMission, setOrgMission] = useState(org?.mission || '');
  const [focusAreas, setFocusAreas] = useState<string[]>(org?.focusAreas || []);
  const [savingOrg, setSavingOrg] = useState(false);
  const [orgProfileError, setOrgProfileError] = useState<string | null>(null);

  // Create Event form state (all Section 5 fields + preview)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('ecology');
  const [format, setFormat] = useState<EventFormat>('offline');
  const [evStartDate, setEvStartDate] = useState(toDateInput());
  const [evEndDate, setEvEndDate] = useState(toDateInput());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('13:00');
  const [durationHours, setDurationHours] = useState('3');
  const [evCity, setEvCity] = useState('Бишкек');
  const [location, setLocation] = useState('');
  const [meetingPoint, setMeetingPoint] = useState('');
  const [requirements, setRequirements] = useState('');
  const [whatToBring, setWhatToBring] = useState('');
  const [capacity, setCapacity] = useState('25');
  const [minAge, setMinAge] = useState('14');
  const [requiresParentalConsent, setRequiresParentalConsent] = useState(true);
  const [coordinatorName, setCoordinatorName] = useState('');
  const [coordinatorPhone, setCoordinatorPhone] = useState('');
  const [coordinatorEmail, setCoordinatorEmail] = useState('');
  const [coordinatorTelegram, setCoordinatorTelegram] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [imageUrl, setImageUrl] = useState(getCategoryPhoto('ecology'));
  const [evStatus, setEvStatus] = useState<'published' | 'draft'>('published');
  const [showPreview, setShowPreview] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit event modal
  const [editingEvent, setEditingEvent] = useState<EventCardDTO | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editCategory, setEditCategory] = useState('ecology');
  const [editFormat, setEditFormat] = useState<EventFormat>('offline');
  const [editCity, setEditCity] = useState('Бишкек');
  const [editLocation, setEditLocation] = useState('');
  const [editMeetingPoint, setEditMeetingPoint] = useState('');
  const [editWhatToBring, setEditWhatToBring] = useState('');
  const [editRequirements, setEditRequirements] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editDurationHours, setEditDurationHours] = useState('3');
  const [editCapacity, setEditCapacity] = useState('20');
  const [editCoordName, setEditCoordName] = useState('');
  const [editCoordPhone, setEditCoordPhone] = useState('');
  const [editCoordEmail, setEditCoordEmail] = useState('');
  const [editCoordTelegram, setEditCoordTelegram] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editStatus, setEditStatus] = useState<
    'draft' | 'published' | 'cancelled' | 'completed' | 'archived'
  >('published');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Confirmation dialog for impactful event actions (unpublish / archive / cancel / delete)
  const [confirmAction, setConfirmAction] = useState<{
    event: EventCardDTO;
    kind: 'status' | 'delete';
    nextStatus?: 'draft' | 'published' | 'archived' | 'cancelled' | 'completed';
    title: string;
    message: string;
  } | null>(null);

  // Hours confirmation modal
  const [hoursModalApp, setHoursModalApp] = useState<ApplicationDTO | null>(null);
  const [hoursInput, setHoursInput] = useState('3');
  const [hoursNote, setHoursNote] = useState('');
  const [confirmingHours, setConfirmingHours] = useState(false);
  const [hoursError, setHoursError] = useState<string | null>(null);

  // Filters
  const [selectedEventFilter, setSelectedEventFilter] = useState('all');
  const [appStatusFilter, setAppStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [volunteerSearch, setVolunteerSearch] = useState('');
  const [bulkMarking, setBulkMarking] = useState(false);
  const [bulkConfirmingHours, setBulkConfirmingHours] = useState(false);

  useEffect(() => {
    if (!org) return;
    setOrgName(org.name);
    setOrgType(org.organizationType);
    setOrgCity(org.city);
    setOrgAddress(org.address || '');
    setOrgWebsite(org.website || '');
    setOrgTelegram(org.socialLinks?.telegram || '');
    setOrgInstagram(org.socialLinks?.instagram || '');
    setOrgContactsPrivacy(org.contactsPrivacy || 'accepted_only');
    setOrgEmail(org.contactEmail || '');
    setOrgPhone(org.contactPhone || '');
    setOrgLogo(org.logoUrl || '');
    setOrgDesc(org.description);
    setOrgMission(org.mission);
    setFocusAreas(org.focusAreas);
    setEvCity((prev) => (prev === 'Бишкек' && org.city ? org.city : prev));
    setCoordinatorEmail((prev) => prev || org.contactEmail || '');
    setCoordinatorPhone((prev) => prev || org.contactPhone || '');
    setCoordinatorTelegram((prev) => prev || org.socialLinks?.telegram || '');
  }, [org]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [evRes, appRes, waitRes] = await Promise.all([
        apiRequest<PaginatedResponse<EventCardDTO>>('/api/organization/events'),
        apiRequest<{ applications: ApplicationDTO[] }>('/api/organization/applications'),
        apiRequest<{ waitlist: WaitlistEntryDTO[] }>('/api/organization/waitlist'),
      ]);
      setEvents(evRes.items);
      setApplications(appRes.applications);
      setWaitlist(waitRes.waitlist);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки кабинета организации');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeEvents = useMemo(
    () => events.filter((e) => e.status === 'published' || e.status === 'draft'),
    [events],
  );
  const historyEvents = useMemo(
    () =>
      events.filter(
        (e) => e.status === 'completed' || e.status === 'cancelled' || e.status === 'archived',
      ),
    [events],
  );
  const pendingApps = useMemo(
    () => applications.filter((a) => a.status === 'pending'),
    [applications],
  );
  const acceptedParticipants = useMemo(() => {
    const q = volunteerSearch.trim().toLowerCase();
    return applications.filter(
      (a) =>
        (a.status === 'accepted' || a.status === 'completed') &&
        (selectedEventFilter === 'all' || a.eventId === selectedEventFilter) &&
        (!q ||
          a.volunteerName.toLowerCase().includes(q) ||
          a.eventTitle.toLowerCase().includes(q)),
    );
  }, [applications, selectedEventFilter, volunteerSearch]);
  const filteredApps = useMemo(() => {
    const q = volunteerSearch.trim().toLowerCase();
    return applications.filter(
      (a) =>
        (selectedEventFilter === 'all' || a.eventId === selectedEventFilter) &&
        (appStatusFilter === 'all' || a.status === appStatusFilter) &&
        (!q ||
          a.volunteerName.toLowerCase().includes(q) ||
          a.eventTitle.toLowerCase().includes(q)),
    );
  }, [applications, selectedEventFilter, appStatusFilter, volunteerSearch]);

  const onboardingSteps = useMemo(() => {
    const hasDesc = Boolean(org?.description?.trim() && org.description.trim().length >= 15);
    const hasContacts = Boolean(org?.contactPhone?.trim() || org?.website?.trim() || org?.socialLinks?.telegram);
    const hasFocus = Boolean(org?.focusAreas && org.focusAreas.length > 0);
    const hasEvent = events.length > 0;
    return [
      { key: 'desc', label: 'Заполнить описание и миссию организации', done: hasDesc, tab: 'profile' as OrgTab },
      { key: 'contacts', label: 'Добавить телефон, соцсети или логотип', done: hasContacts || Boolean(org?.logoUrl), tab: 'profile' as OrgTab },
      { key: 'focus', label: 'Выбрать направления деятельности', done: hasFocus, tab: 'profile' as OrgTab },
      { key: 'event', label: 'Создать первое волонтёрское мероприятие', done: hasEvent, tab: 'create' as OrgTab },
    ];
  }, [org, events.length]);
  const onboardingDoneCount = onboardingSteps.filter((s) => s.done).length;
  const filteredWaitlist = useMemo(
    () =>
      waitlist.filter(
        (w) => selectedEventFilter === 'all' || w.eventId === selectedEventFilter,
      ),
    [waitlist, selectedEventFilter],
  );

  const handleSaveOrgProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrgProfileError(null);
    setSavingOrg(true);
    try {
      await apiRequest('/api/organization/profile', {
        method: 'PATCH',
        body: {
          name: orgName,
          organizationType: orgType,
          city: orgCity,
          address: orgAddress || null,
          website: orgWebsite || null,
          socialLinks: {
            telegram: orgTelegram.trim(),
            instagram: orgInstagram.trim(),
          },
          contactsPrivacy: orgContactsPrivacy,
          contactEmail: orgEmail || null,
          contactPhone: orgPhone.trim() || null,
          logoUrl: orgLogo || null,
          description: orgDesc,
          mission: orgMission,
          focusAreas,
        },
      });
      await refreshUser();
      notify('Профиль организации обновлён');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка сохранения профиля';
      setOrgProfileError(msg);
      notify(msg, 'error');
    } finally {
      setSavingOrg(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (title.trim().length < 4) {
      setCreateError('Название мероприятия должно содержать минимум 4 символа.');
      return;
    }
    if (description.trim().length < 10) {
      setCreateError('Добавьте описание мероприятия (минимум 10 символов).');
      return;
    }
    const startObj = new Date(`${evStartDate}T${startTime}:00+06:00`);
    const endObj = new Date(`${evEndDate}T${endTime}:00+06:00`);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      setCreateError('Укажите корректные дату и время начала и окончания.');
      return;
    }
    if (endObj.getTime() <= startObj.getTime()) {
      setCreateError('Время окончания должно быть позже времени начала.');
      return;
    }

    setCreatingEvent(true);
    try {
      await apiRequest('/api/events', {
        method: 'POST',
        body: {
          title: title.trim(),
          description: description.trim(),
          category,
          format,
          city: evCity,
          location: location.trim(),
          meetingPoint: meetingPoint.trim(),
          startAt: startObj.toISOString(),
          endAt: endObj.toISOString(),
          durationHours: Number(durationHours),
          capacity: Number(capacity),
          requirements: requirements.trim(),
          whatToBring: whatToBring.trim(),
          minAge: Number(minAge),
          requiresParentalConsent,
          coordinatorName: coordinatorName.trim(),
          coordinatorPhone: coordinatorPhone.trim() || null,
          coordinatorEmail: coordinatorEmail.trim() || null,
          coordinatorTelegram: coordinatorTelegram.trim(),
          contactInfo: contactInfo.trim(),
          imageUrl: imageUrl || getCategoryPhoto(category),
          status: evStatus,
        },
      });
      notify(evStatus === 'draft' ? 'Черновик сохранён' : 'Мероприятие опубликовано!');
      setTitle('');
      setDescription('');
      setLocation('');
      setMeetingPoint('');
      setRequirements('');
      setWhatToBring('');
      setContactInfo('');
      setCreateError(null);
      setShowPreview(false);
      await loadData();
      setActiveTab('events');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка создания мероприятия';
      setCreateError(msg);
      notify(msg, 'error');
    } finally {
      setCreatingEvent(false);
    }
  };

  const openEditModal = (ev: EventCardDTO) => {
    setEditError(null);
    setEditingEvent(ev);
    setEditTitle(ev.title);
    setEditDesc(ev.description);
    setEditCategory(ev.category);
    setEditFormat(ev.format);
    setEditCity(ev.city);
    setEditLocation(ev.location);
    setEditMeetingPoint(ev.meetingPoint || '');
    setEditWhatToBring(ev.whatToBring || '');
    setEditRequirements(ev.requirements || '');
    setEditStartDate(toDateInput(ev.startAt));
    setEditEndDate(toDateInput(ev.endAt));
    setEditStartTime(toTimeInput(ev.startAt, '10:00'));
    setEditEndTime(toTimeInput(ev.endAt, '13:00'));
    setEditDurationHours(String(ev.durationHours));
    setEditCapacity(String(ev.capacity));
    setEditCoordName(ev.coordinatorName || '');
    setEditCoordPhone(ev.coordinatorPhone || '');
    setEditCoordEmail(ev.coordinatorEmail || '');
    setEditCoordTelegram(ev.coordinatorTelegram || '');
    setEditContact(ev.contactInfo || '');
    setEditImageUrl(ev.imageUrl || getCategoryPhoto(ev.category));
    setEditStatus(ev.status === 'moderated_hidden' ? 'draft' : ev.status);
  };

  const handleSaveEventEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setEditError(null);

    const startObj = new Date(`${editStartDate}T${editStartTime}:00+06:00`);
    const endObj = new Date(`${editEndDate || editStartDate}T${editEndTime}:00+06:00`);
    if (endObj.getTime() <= startObj.getTime()) {
      setEditError('Время окончания должно быть позже времени начала.');
      return;
    }

    setSavingEdit(true);
    try {
      await apiRequest(`/api/events/${editingEvent.id}`, {
        method: 'PATCH',
        body: {
          title: editTitle.trim(),
          description: editDesc.trim(),
          category: editCategory,
          format: editFormat,
          city: editCity,
          location: editLocation.trim(),
          meetingPoint: editMeetingPoint.trim(),
          whatToBring: editWhatToBring.trim(),
          requirements: editRequirements.trim(),
          startAt: startObj.toISOString(),
          endAt: endObj.toISOString(),
          durationHours: Number(editDurationHours),
          capacity: Number(editCapacity),
          coordinatorName: editCoordName.trim() || null,
          coordinatorPhone: editCoordPhone.trim() || null,
          coordinatorEmail: editCoordEmail.trim() || null,
          coordinatorTelegram: editCoordTelegram.trim() || null,
          contactInfo: editContact.trim() || null,
          imageUrl: editImageUrl || getCategoryPhoto(editCategory),
          status: editStatus,
        },
      });
      notify('Мероприятие обновлено!');
      setEditingEvent(null);
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка обновления мероприятия';
      setEditError(msg);
      notify(msg, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const executeStatusChange = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.kind === 'delete') {
        await apiRequest(`/api/events/${confirmAction.event.id}`, { method: 'DELETE' });
        notify('Мероприятие удалено', 'info');
      } else if (confirmAction.nextStatus) {
        await apiRequest(`/api/events/${confirmAction.event.id}`, {
          method: 'PATCH',
          body: { status: confirmAction.nextStatus },
        });
        notify('Статус мероприятия обновлён');
      }
      setConfirmAction(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось выполнить действие', 'error');
    }
  };

  const handleReviewApp = async (appId: string, status: 'accepted' | 'rejected') => {
    try {
      await apiRequest(`/api/organization/applications/${appId}/review`, {
        method: 'POST',
        body: { status },
      });
      notify(status === 'accepted' ? 'Заявка одобрена!' : 'Заявка отклонена', 'info');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка обработки заявки', 'error');
    }
  };

  const handleMarkAttendance = async (app: ApplicationDTO, attendanceStatus: 'present' | 'absent') => {
    try {
      const res = await apiRequest<{ suggestedHours: number }>(
        `/api/organization/applications/${app.id}/attendance`,
        {
          method: 'POST',
          body: { attendanceStatus },
        },
      );
      notify(
        attendanceStatus === 'present'
          ? `Явка «Пришёл» сохранена. Теперь можно подтвердить ${res.suggestedHours} ч.`
          : 'Отметка «Не пришёл» сохранена. Часы не начисляются.',
        attendanceStatus === 'present' ? 'success' : 'info',
      );
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка отметки явки', 'error');
    }
  };

  const handleInviteFromWaitlist = async (waitlistId: string) => {
    try {
      await apiRequest(`/api/organization/waitlist/${waitlistId}/invite`, { method: 'POST' });
      notify('Приглашение отправлено волонтёру!');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Не удалось пригласить участника', 'error');
    }
  };

  const openHoursModal = (app: ApplicationDTO) => {
    setHoursError(null);
    setHoursModalApp(app);
    setHoursInput(String(app.hoursRecord?.hours ?? app.eventDurationHours));
    setHoursNote(app.hoursRecord?.note || '');
  };

  const handleConfirmHours = async (status: 'confirmed' | 'rejected') => {
    if (!hoursModalApp) return;
    setHoursError(null);
    setConfirmingHours(true);
    try {
      if (status === 'confirmed' && hoursModalApp.attendanceStatus !== 'present') {
        await apiRequest(`/api/organization/applications/${hoursModalApp.id}/attendance`, {
          method: 'POST',
          body: { attendanceStatus: 'present' },
        });
      }
      const res = await apiRequest<{ record: { certificateCode?: string | null } }>(
        '/api/organization/hours/confirm',
        {
          method: 'POST',
          body: {
            applicationId: hoursModalApp.id,
            hours: Number(hoursInput),
            status,
            note: hoursNote,
          },
        },
      );
      notify(
        status === 'confirmed'
          ? `Участие и часы подтверждены! Код: ${res.record?.certificateCode || 'сформирован'}`
          : 'Начисление часов отклонено',
      );
      setHoursModalApp(null);
      await loadData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка подтверждения часов';
      setHoursError(msg);
      notify(msg, 'error');
    } finally {
      setConfirmingHours(false);
    }
  };

  const handleDuplicateEvent = (ev: EventCardDTO) => {
    const shiftedStart = new Date(new Date(ev.startAt).getTime() + 7 * 86400000);
    const shiftedEnd = new Date(new Date(ev.endAt).getTime() + 7 * 86400000);
    const fallbackStart = shiftedStart.getTime() > Date.now() ? shiftedStart : new Date(Date.now() + 3 * 86400000);
    const durationMs = Math.max(3600000, new Date(ev.endAt).getTime() - new Date(ev.startAt).getTime());
    const finalEnd = shiftedStart.getTime() > Date.now() ? shiftedEnd : new Date(fallbackStart.getTime() + durationMs);

    setTitle(`${ev.title}`);
    setDescription(ev.description);
    setCategory(ev.category);
    setFormat(ev.format);
    setEvCity(ev.city);
    setLocation(ev.location);
    setMeetingPoint(ev.meetingPoint || '');
    setRequirements(ev.requirements || '');
    setWhatToBring(ev.whatToBring || '');
    setCapacity(String(ev.capacity));
    setMinAge(String(ev.minAge));
    setRequiresParentalConsent(ev.requiresParentalConsent);
    setEvStartDate(toDateInput(fallbackStart.toISOString()));
    setEvEndDate(toDateInput(finalEnd.toISOString()));
    setStartTime(toTimeInput(fallbackStart.toISOString(), '10:00'));
    setEndTime(toTimeInput(finalEnd.toISOString(), '13:00'));
    setDurationHours(String(ev.durationHours));
    setCoordinatorName(ev.coordinatorName || '');
    setCoordinatorPhone(ev.coordinatorPhone || org?.contactPhone || '');
    setCoordinatorEmail(ev.coordinatorEmail || org?.contactEmail || '');
    setCoordinatorTelegram(ev.coordinatorTelegram || org?.socialLinks?.telegram || '');
    setContactInfo(ev.contactInfo || '');
    setImageUrl(ev.imageUrl || getCategoryPhoto(ev.category));
    setEvStatus('draft');
    setShowPreview(false);
    setCreateError(null);
    setActiveTab('create');
    notify('Поля скопированы из мероприятия — проверьте дату и опубликуйте!', 'info');
  };

  const handleMarkAllPresent = async () => {
    const unmarked = acceptedParticipants.filter((a) => a.attendanceStatus === 'unmarked');
    if (unmarked.length === 0) return;
    setBulkMarking(true);
    try {
      await Promise.all(
        unmarked.map((a) =>
          apiRequest(`/api/organization/applications/${a.id}/attendance`, {
            method: 'POST',
            body: { attendanceStatus: 'present' },
          }),
        ),
      );
      notify(`Отмечена явка «Пришёл» для ${unmarked.length} участн.`);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка массовой отметки явки', 'error');
    } finally {
      setBulkMarking(false);
    }
  };

  const eligibleForBulkHours = useMemo(
    () =>
      acceptedParticipants.filter(
        (a) => a.attendanceStatus === 'present' && a.hoursRecord?.status !== 'confirmed',
      ),
    [acceptedParticipants],
  );

  const handleBulkConfirmHours = async () => {
    if (eligibleForBulkHours.length === 0) return;
    setBulkConfirmingHours(true);
    let issued = 0;
    try {
      for (const a of eligibleForBulkHours) {
        await apiRequest('/api/organization/hours/confirm', {
          method: 'POST',
          body: {
            applicationId: a.id,
            hours: a.eventDurationHours,
            status: 'confirmed',
            note: 'Подтверждено организацией',
          },
        });
        issued += 1;
      }
      notify(`Начислены часы и выпущены сертификаты VG-... для ${issued} участн.!`);
    } catch (err) {
      notify(
        err instanceof Error
          ? issued > 0
            ? `Начислено для ${issued} участн., далее ошибка: ${err.message}`
            : err.message
          : 'Ошибка массового начисления часов',
        'error',
      );
    } finally {
      if (issued > 0) await loadData();
      setBulkConfirmingHours(false);
    }
  };

  const copyPhone = (phone: string) => {
    void navigator.clipboard?.writeText(phone);
    notify(`Номер ${phone} скопирован`);
  };

  const copyAllParticipantPhones = () => {
    const phones = Array.from(
      new Set(
        acceptedParticipants
          .map((a) => a.contactPhone?.trim())
          .filter((p): p is string => Boolean(p)),
      ),
    );
    if (phones.length === 0) {
      notify('У выбранных участников нет указанных телефонов', 'info');
      return;
    }
    void navigator.clipboard?.writeText(phones.join('\n'));
    notify(`Скопировано телефонов: ${phones.length}`);
  };

  const buildWhatsAppLink = (phone: string, eventTitle: string) => {
    const digits = phone.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Здравствуйте! Пишем от организации «${org?.name || 'VolnaGO'}» по мероприятию «${eventTitle}».`,
    );
    return `https://wa.me/${digits}?text=${text}`;
  };

  const buildTelegramPhoneLink = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    return `https://t.me/+${digits}`;
  };

  const handleExportCsv = async (eventId: string) => {
    try {
      const res = await fetch(`/api/organization/events/${eventId}/export.csv`, {
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Не удалось выгрузить CSV-файл');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `volnago-participants-${eventId.slice(0, 8)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Список участников сохранён в CSV');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Ошибка выгрузки CSV', 'error');
    }
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex items-center gap-3.5">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-surface-border bg-white shadow-sm dark:bg-slate-900">
            <OrgAvatar
              logoUrl={org?.logoUrl}
              name={org?.name || 'Организация'}
              className="h-full w-full"
              textClassName="text-lg"
            />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-700">Кабинет организации</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-ink sm:text-3xl">
                {org?.name || 'Организация'}
              </h1>
              {org && <VerificationBadge status={org.verificationStatus} />}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {org && (
            <Link to={`/organizations/${org.slug}`}>
              <Button variant="outline" size="sm">
                Публичная страница
              </Button>
            </Link>
          )}
          <Button size="sm" onClick={() => setActiveTab('create')}>
            <PlusCircle className="h-4 w-4" />
            Новое мероприятие
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="min-w-0 lg:col-span-3">
          <nav className="flex max-w-full gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
            {ORG_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  activeTab === t.key
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-surface-muted text-ink-secondary hover:bg-slate-200/70 hover:text-ink lg:bg-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <t.icon className="h-4 w-4 shrink-0" />
                  {t.label}
                </span>
                {t.key === 'applications' && pendingApps.length > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      activeTab === t.key ? 'bg-white text-brand-700' : 'bg-brand-100 text-brand-800'
                    }`}
                  >
                    {pendingApps.length}
                  </span>
                )}
                {t.key === 'waitlist' && waitlist.filter((w) => w.status === 'waiting').length > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      activeTab === t.key ? 'bg-white text-brand-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {waitlist.filter((w) => w.status === 'waiting').length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          {loading ? (
            <DashboardSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : (
            <>
              {/* 1. OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {org?.verificationStatus === 'pending' && (
                    <Card className="border-amber-200/80 bg-amber-50/75 p-5 text-sm text-amber-950 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="space-y-1">
                          <p className="font-bold">Организация находится на проверке (обычно 1–2 рабочих дня)</p>
                          <p className="text-xs leading-relaxed opacity-90">
                            До одобрения карточка скрыта из публичного каталога. Чтобы пройти
                            проверку быстрее, заполните описание деятельности, миссию, телефон и
                            сайт/соцсети. Вы уже можете готовить и публиковать мероприятия.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="shrink-0"
                          onClick={() => setActiveTab('profile')}
                        >
                          Заполнить профиль
                        </Button>
                      </div>
                    </Card>
                  )}

                  {onboardingDoneCount < onboardingSteps.length && (
                    <Card className="border-brand-200/80 bg-brand-50/45 p-5 dark:border-brand-400/25 dark:bg-brand-500/10">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                          <h2 className="text-base font-bold text-ink">
                            Запуск организации на VolnaGO
                          </h2>
                        </div>
                        <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
                          Готово {onboardingDoneCount} из {onboardingSteps.length}
                        </span>
                      </div>
                      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all duration-300"
                          style={{ width: `${(onboardingDoneCount / onboardingSteps.length) * 100}%` }}
                        />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {onboardingSteps.map((step) => (
                          <button
                            key={step.key}
                            type="button"
                            onClick={() => setActiveTab(step.tab)}
                            className={`glass-surface flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors ${
                              step.done
                                ? 'border-brand-200/80 text-ink-muted line-through dark:border-brand-400/30'
                                : 'border-surface-border font-medium text-ink hover:border-brand-300 dark:hover:border-brand-400/50'
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                                step.done
                                  ? 'bg-brand-600 text-white'
                                  : 'border border-surface-border bg-surface-muted'
                              }`}
                            >
                              {step.done && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span>{step.label}</span>
                          </button>
                        ))}
                      </div>
                    </Card>
                  )}

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <Card className="p-5">
                      <Calendar className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink">
                        {events.length}
                      </div>
                      <p className="text-xs text-ink-muted">Всего мероприятий</p>
                    </Card>
                    <Card className="p-5">
                      <FileText className="mb-2 h-5 w-5 text-amber-600" />
                      <div className="font-display text-2xl font-extrabold text-ink">
                        {pendingApps.length}
                      </div>
                      <p className="text-xs text-ink-muted">Новых заявок</p>
                    </Card>
                    <Card className="p-5">
                      <Users className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink">
                        {
                          applications.filter(
                            (a) => a.status === 'accepted' || a.status === 'completed',
                          ).length
                        }
                      </div>
                      <p className="text-xs text-ink-muted">Одобренных участников</p>
                    </Card>
                    <Card className="p-5">
                      <Clock className="mb-2 h-5 w-5 text-brand-600" />
                      <div className="font-display text-2xl font-extrabold text-ink">
                        {formatHours(
                          applications
                            .filter((a) => a.hoursRecord?.status === 'confirmed')
                            .reduce((s, a) => s + (a.hoursRecord?.hours || 0), 0),
                        )}
                      </div>
                      <p className="text-xs text-ink-muted">Подтверждено часов</p>
                    </Card>
                  </div>

                  <Card className="p-6">
                    <h2 className="mb-4 text-lg font-bold text-ink">Заявки, ожидающие решения</h2>
                    {pendingApps.length === 0 ? (
                      <div className="flex flex-col items-start justify-between gap-3 rounded-xl bg-surface-muted p-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="text-sm font-semibold text-ink">Новых заявок пока нет</p>
                          <p className="mt-0.5 text-xs text-ink-muted">
                            Опубликуйте мероприятие или пригласите подходящих волонтёров напрямую из
                            базы.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => setActiveTab('volunteers')}>
                            <UserPlus className="h-4 w-4" />
                            Пригласить волонтёров
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActiveTab('create')}
                          >
                            Создать мероприятие
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {pendingApps.slice(0, 5).map((a) => (
                          <div
                            key={a.id}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-surface-border p-4 sm:flex-row sm:items-center"
                          >
                            <div>
                              <p className="font-bold text-ink">{a.volunteerName}</p>
                              <p className="text-sm text-ink-secondary">{a.eventTitle}</p>
                              {a.message && (
                                <p className="mt-1 text-xs text-ink-muted">«{a.message}»</p>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleReviewApp(a.id, 'accepted')}>
                                Одобрить
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReviewApp(a.id, 'rejected')}
                              >
                                Отклонить
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              )}

              {/* 2. PROFILE */}
              {activeTab === 'profile' && (
                <Card className="p-6">
                  <h2 className="mb-5 text-xl font-bold text-ink">
                    Редактирование профиля организации
                  </h2>
                  <form onSubmit={handleSaveOrgProfile} className="space-y-4">
                    {orgProfileError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                        {orgProfileError}
                      </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Input
                        label="Название организации"
                        required
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                      />
                      <Select
                        label="Тип организации"
                        value={orgType}
                        onChange={(e) => setOrgType(e.target.value)}
                      >
                        {ORGANIZATION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Select
                        label="Город"
                        value={orgCity}
                        onChange={(e) => setOrgCity(e.target.value)}
                      >
                        {CITIES.filter((c) => c !== 'Онлайн').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Адрес"
                        value={orgAddress}
                        onChange={(e) => setOrgAddress(e.target.value)}
                        placeholder="ул. Киевская, 114"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label="Контактный телефон (+996)"
                        type="tel"
                        value={orgPhone}
                        onChange={(e) => setOrgPhone(e.target.value)}
                        placeholder="+996 XXX XXX XXX"
                      />
                      <Input
                        label="Контактный email"
                        type="email"
                        value={orgEmail}
                        onChange={(e) => setOrgEmail(e.target.value)}
                      />
                      <Select
                        label="Приватность контактов"
                        value={orgContactsPrivacy}
                        onChange={(e) =>
                          setOrgContactsPrivacy(e.target.value as ContactsPrivacyMode)
                        }
                      >
                        {Object.entries(CONTACTS_PRIVACY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <Input
                        label="Веб-сайт"
                        value={orgWebsite}
                        onChange={(e) => setOrgWebsite(e.target.value)}
                        placeholder="https://..."
                      />
                      <Input
                        label="Telegram"
                        value={orgTelegram}
                        onChange={(e) => setOrgTelegram(e.target.value)}
                        placeholder="https://t.me/..."
                      />
                      <Input
                        label="Instagram"
                        value={orgInstagram}
                        onChange={(e) => setOrgInstagram(e.target.value)}
                        placeholder="https://instagram.com/..."
                      />
                    </div>

                    <ImageUploadField
                      label="Логотип организации"
                      value={orgLogo}
                      onChange={setOrgLogo}
                      fallbackSrc="/favicon.svg"
                      aspect="square"
                      maxWidth={400}
                    />

                    <Textarea
                      label="Описание деятельности"
                      value={orgDesc}
                      onChange={(e) => setOrgDesc(e.target.value)}
                    />

                    <Textarea
                      label="Миссия организации"
                      value={orgMission}
                      onChange={(e) => setOrgMission(e.target.value)}
                    />

                    <div>
                      <p className="mb-2 text-sm font-medium text-ink">Направления работы</p>
                      <div className="flex flex-wrap gap-2">
                        {DEFAULT_CATEGORIES.map((c) => {
                          const active = focusAreas.includes(c.slug);
                          return (
                            <button
                              key={c.slug}
                              type="button"
                              onClick={() =>
                                setFocusAreas((prev) =>
                                  prev.includes(c.slug)
                                    ? prev.filter((x) => x !== c.slug)
                                    : [...prev, c.slug],
                                )
                              }
                              className={`btn-tactile min-h-[38px] rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                                active
                                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/25 dark:text-brand-200'
                                  : 'glass-surface border-surface-border text-ink-secondary'
                              }`}
                            >
                              {c.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="glass-surface sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border px-4 py-3 shadow-card">
                      <span className="text-xs text-ink-muted">
                        Изменения сразу обновят вашу публичную страницу организации
                      </span>
                      <Button type="submit" loading={savingOrg}>
                        Сохранить профиль
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {/* 3. CREATE EVENT + PREVIEW */}
              {activeTab === 'create' && (
                <Card className="p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xl font-bold text-ink">Создать новое мероприятие</h2>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowPreview((v) => !v)}
                    >
                      <Eye className="h-4 w-4" />
                      {showPreview ? 'Вернуться к форме' : 'Предпросмотр карточки'}
                    </Button>
                  </div>

                  {showPreview ? (
                    <div className="space-y-4">
                      <div className="glass-surface mx-auto max-w-md overflow-hidden rounded-2xl border border-surface-border shadow-card">
                        <div className="relative aspect-[16/10] bg-surface-muted">
                          <SafeEventImage
                            src={imageUrl}
                            category={category}
                            alt={title || 'Предпросмотр'}
                          />
                          <div className="absolute left-3 top-3">
                            <Badge variant="brand" className="bg-white/95 dark:bg-slate-900/90 dark:text-brand-200">
                              {getCategoryName(category)}
                            </Badge>
                          </div>
                        </div>
                        <div className="space-y-2 p-5">
                          <p className="text-xs text-ink-muted">{org?.name}</p>
                          <h3 className="text-lg font-bold text-ink">
                            {title || 'Название мероприятия'}
                          </h3>
                          <p className="line-clamp-3 text-sm text-ink-secondary">
                            {description || 'Описание мероприятия появится здесь...'}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {evCity}, {location || 'Адрес'} • {evStartDate} ({startTime}–{endTime})
                          </p>
                          {meetingPoint && (
                            <p className="text-xs text-brand-700">Точка сбора: {meetingPoint}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-center">
                        <Button variant="outline" onClick={() => setShowPreview(false)}>
                          Продолжить редактирование
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleCreateEvent} className="space-y-4">
                      {createError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                          {createError}
                        </div>
                      )}
                      <Input
                        label="Название мероприятия"
                        required
                        minLength={4}
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Например: Посадка деревьев в парке Победы"
                      />

                      <Textarea
                        label="Подробное описание"
                        required
                        minLength={10}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Опишите цель акции, задачи волонтёров и организационные детали (минимум 10 символов)..."
                      />

                      <div className="grid gap-4 sm:grid-cols-3">
                        <Select
                          label="Категория"
                          value={category}
                          onChange={(e) => {
                            setCategory(e.target.value);
                            setImageUrl(getCategoryPhoto(e.target.value));
                          }}
                        >
                          {DEFAULT_CATEGORIES.map((c) => (
                            <option key={c.slug} value={c.slug}>
                              {c.name}
                            </option>
                          ))}
                        </Select>
                        <Select
                          label="Формат"
                          value={format}
                          onChange={(e) => {
                            const nextFmt = e.target.value as EventFormat;
                            setFormat(nextFmt);
                            if (nextFmt === 'online') {
                              setEvCity('Онлайн');
                              if (!location.trim()) setLocation('Онлайн-площадка организации');
                            } else if (evCity === 'Онлайн') {
                              setEvCity(org?.city || 'Бишкек');
                            }
                          }}
                        >
                          {Object.entries(FORMAT_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </Select>
                        <Select
                          label="Город"
                          value={evCity}
                          onChange={(e) => setEvCity(e.target.value)}
                        >
                          {CITIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </Select>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                          label={format === 'online' ? 'Онлайн-площадка' : 'Точный адрес / площадка'}
                          required
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          placeholder={
                            format === 'online'
                              ? 'Zoom / Google Meet / Telegram-канал'
                              : 'Парк им. Ататюрка, центральная аллея'
                          }
                        />
                        <Input
                          label={format === 'online' ? 'Как подключиться' : 'Точка сбора участников'}
                          value={meetingPoint}
                          onChange={(e) => setMeetingPoint(e.target.value)}
                          placeholder={
                            format === 'online'
                              ? 'Ссылка придёт одобренным волонтёрам за час до начала'
                              : 'У главного фонтана в 09:45'
                          }
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-5">
                        <Input
                          label="Дата начала"
                          type="date"
                          required
                          value={evStartDate}
                          onChange={(e) => {
                            const nextStart = e.target.value;
                            const nextEnd = evEndDate < nextStart ? nextStart : evEndDate;
                            setEvStartDate(nextStart);
                            setEvEndDate(nextEnd);
                            const autoH = calcDurationHours(nextStart, startTime, nextEnd, endTime);
                            if (autoH) setDurationHours(autoH);
                          }}
                        />
                        <Input
                          label="Дата окончания"
                          type="date"
                          required
                          value={evEndDate}
                          onChange={(e) => {
                            const nextEnd = e.target.value;
                            setEvEndDate(nextEnd);
                            const autoH = calcDurationHours(evStartDate, startTime, nextEnd, endTime);
                            if (autoH) setDurationHours(autoH);
                          }}
                        />
                        <Input
                          label="Начало"
                          type="time"
                          required
                          value={startTime}
                          onChange={(e) => {
                            const nextT = e.target.value;
                            setStartTime(nextT);
                            const autoH = calcDurationHours(evStartDate, nextT, evEndDate, endTime);
                            if (autoH) setDurationHours(autoH);
                          }}
                        />
                        <Input
                          label="Окончание"
                          type="time"
                          required
                          value={endTime}
                          onChange={(e) => {
                            const nextT = e.target.value;
                            setEndTime(nextT);
                            const autoH = calcDurationHours(evStartDate, startTime, evEndDate, nextT);
                            if (autoH) setDurationHours(autoH);
                          }}
                        />
                        <Input
                          label="Часы"
                          type="number"
                          step="0.5"
                          min="0.5"
                          max="24"
                          required
                          value={durationHours}
                          onChange={(e) => setDurationHours(e.target.value)}
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <Input
                          label="Количество мест"
                          type="number"
                          min="1"
                          max="5000"
                          required
                          value={capacity}
                          onChange={(e) => setCapacity(e.target.value)}
                        />
                        <Input
                          label="Минимальный возраст"
                          type="number"
                          min="12"
                          max="99"
                          required
                          value={minAge}
                          onChange={(e) => setMinAge(e.target.value)}
                        />
                        <Select
                          label="Публикация"
                          value={evStatus}
                          onChange={(e) => setEvStatus(e.target.value as 'published' | 'draft')}
                        >
                          <option value="published">Опубликовать сразу</option>
                          <option value="draft">Сохранить как черновик</option>
                        </Select>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <Textarea
                          label="Требования к участникам"
                          value={requirements}
                          onChange={(e) => setRequirements(e.target.value)}
                          placeholder="Удобная обувь, соблюдение техники безопасности..."
                        />
                        <Textarea
                          label="Что необходимо взять с собой"
                          value={whatToBring}
                          onChange={(e) => setWhatToBring(e.target.value)}
                          placeholder="Вода, головной убор, сменная одежда..."
                        />
                      </div>

                      <div className="rounded-xl border border-surface-border bg-surface-muted/60 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-ink">
                            Координатор мероприятия (скрыто от гостей)
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (!org) return;
                              setCoordinatorName(org.name);
                              setCoordinatorPhone(org.contactPhone || '');
                              setCoordinatorEmail(org.contactEmail || '');
                              setCoordinatorTelegram(org.socialLinks?.telegram || '');
                              notify('Контакты подставлены из профиля организации', 'info');
                            }}
                          >
                            Подставить из профиля
                          </Button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input
                            label="Имя координатора"
                            value={coordinatorName}
                            onChange={(e) => setCoordinatorName(e.target.value)}
                            placeholder="Имя и фамилия координатора"
                          />
                          <Input
                            label="Телефон координатора (+996)"
                            type="tel"
                            value={coordinatorPhone}
                            onChange={(e) => setCoordinatorPhone(e.target.value)}
                            placeholder="+996 XXX XXX XXX"
                          />
                          <Input
                            label="Email координатора"
                            type="email"
                            value={coordinatorEmail}
                            onChange={(e) => setCoordinatorEmail(e.target.value)}
                          />
                          <Input
                            label="Telegram координатора"
                            value={coordinatorTelegram}
                            onChange={(e) => setCoordinatorTelegram(e.target.value)}
                            placeholder="@coordinator"
                          />
                        </div>
                        <Input
                          label="Дополнительная инструкция для одобренных участников"
                          value={contactInfo}
                          onChange={(e) => setContactInfo(e.target.value)}
                          placeholder="Ориентир — зелёный баннер у входа"
                        />
                      </div>

                      <ImageUploadField
                        label="Фотография мероприятия"
                        value={imageUrl}
                        onChange={setImageUrl}
                        fallbackSrc={getCategoryPhoto(category)}
                        aspect="cover"
                        maxWidth={1200}
                      />

                      {createError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
                          {createError}
                        </div>
                      )}

                      <label className="flex items-center gap-2.5 text-sm text-ink-secondary">
                        <input
                          type="checkbox"
                          checked={requiresParentalConsent}
                          onChange={(e) => setRequiresParentalConsent(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-600"
                        />
                        Требовать согласие законных представителей для участников до 18 лет
                      </label>

                      <Button type="submit" size="lg" loading={creatingEvent}>
                        {evStatus === 'draft' ? 'Сохранить черновик' : 'Опубликовать мероприятие'}
                      </Button>
                    </form>
                  )}
                </Card>
              )}

              {/* 4. MANAGE EVENTS */}
              {activeTab === 'events' && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-ink">
                    Активные мероприятия и черновики ({activeEvents.length})
                  </h2>
                  {activeEvents.length === 0 ? (
                    <EmptyState
                      title="Организация ещё не создала активных мероприятий"
                      description="Создайте первое волонтёрское мероприятие, чтобы открыть набор участников."
                      action={
                        <Button size="sm" onClick={() => setActiveTab('create')}>
                          Создать мероприятие
                        </Button>
                      }
                    />
                  ) : (
                    <div className="space-y-3">
                      {activeEvents.map((ev) => (
                        <Card key={ev.id} className="p-5">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3.5">
                              <div className="hidden h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-surface-border bg-surface-muted sm:block">
                                <SafeEventImage
                                  src={ev.imageUrl}
                                  category={ev.category}
                                  alt={ev.title}
                                />
                              </div>
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <EventStatusBadge status={ev.status} />
                                  <span className="text-xs text-ink-muted">
                                    {formatDate(ev.startAt)} • {toTimeInput(ev.startAt)}
                                  </span>
                                </div>
                                <Link
                                  to={`/events/${ev.slug}`}
                                  className="block text-lg font-bold text-ink hover:text-brand-700"
                                >
                                  {ev.title}
                                </Link>
                                <p className="text-sm text-ink-secondary">
                                  Участники: {ev.acceptedCount} / {ev.capacity}
                                  {ev.waitlistCount > 0 ? ` • очередь: ${ev.waitlistCount}` : ''} •{' '}
                                  {ev.city}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditModal(ev)}
                              >
                                <Edit3 className="h-4 w-4" />
                                Редактировать
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDuplicateEvent(ev)}
                              >
                                <Copy className="h-4 w-4" />
                                Дублировать
                              </Button>
                              {ev.status === 'draft' ? (
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    setConfirmAction({
                                      event: ev,
                                      kind: 'status',
                                      nextStatus: 'published',
                                      title: 'Опубликовать мероприятие?',
                                      message:
                                        'Мероприятие появится в публичном каталоге и волонтёры смогут подавать заявки.',
                                    })
                                  }
                                >
                                  Опубликовать
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() =>
                                      setConfirmAction({
                                        event: ev,
                                        kind: 'status',
                                        nextStatus: 'completed',
                                        title: 'Отметить мероприятие завершённым?',
                                        message:
                                          'Набор закроется, мероприятие перейдёт в историю, а участники смогут оставить отзывы и получить подтверждение часов.',
                                      })
                                    }
                                  >
                                    <CheckCircle2 className="h-4 w-4" />
                                    Завершить
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      setConfirmAction({
                                        event: ev,
                                        kind: 'status',
                                        nextStatus: 'draft',
                                        title: 'Снять мероприятие с публикации?',
                                        message:
                                          'Мероприятие станет черновиком и скроется из каталога. Поданные заявки сохранятся.',
                                      })
                                    }
                                  >
                                    Снять с публикации
                                  </Button>
                                </>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setConfirmAction({
                                    event: ev,
                                    kind: 'status',
                                    nextStatus: 'archived',
                                    title: 'Архивировать мероприятие?',
                                    message:
                                      'Мероприятие перейдёт в архив. Вся история, заявки и подтверждённые часы будут полностью сохранены.',
                                  })
                                }
                              >
                                <Archive className="h-4 w-4" />
                                В архив
                              </Button>
                              {ev.acceptedCount === 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                  onClick={() =>
                                    setConfirmAction({
                                      event: ev,
                                      kind: 'delete',
                                      title: 'Удалить мероприятие?',
                                      message:
                                        'Мероприятие будет удалено безвозвратно. Удаление доступно только если нет подтверждённых часов.',
                                    })
                                  }
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Удалить
                                </Button>
                              )}
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleExportCsv(ev.id)}
                              >
                                <Download className="h-4 w-4" />
                                Экспортировать CSV
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 4b. VOLUNTEERS DIRECTORY & INVITATIONS */}
              {activeTab === 'volunteers' && (
                <OrgVolunteersSection
                  events={events}
                  onCreateEventClick={() => setActiveTab('create')}
                />
              )}

              {/* 5. APPLICATIONS */}
              {activeTab === 'applications' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <h2 className="text-xl font-bold text-ink">
                      Заявки участников ({filteredApps.length})
                    </h2>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                      <div className="relative w-full sm:w-56">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="search"
                          value={volunteerSearch}
                          onChange={(e) => setVolunteerSearch(e.target.value)}
                          placeholder="Поиск по волонтёру..."
                          className="h-11 w-full rounded-xl border border-surface-border bg-white/90 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none dark:bg-slate-900/80"
                        />
                      </div>
                      <div className="w-full sm:w-64">
                        <Select
                          value={selectedEventFilter}
                          onChange={(e) => setSelectedEventFilter(e.target.value)}
                        >
                          <option value="all">Все мероприятия</option>
                          {events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['all', 'pending', 'accepted', 'rejected', 'withdrawn', 'completed'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAppStatusFilter(st)}
                          className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold ${
                            appStatusFilter === st
                              ? 'bg-brand-600 text-white'
                              : 'bg-surface-muted text-ink-secondary hover:bg-slate-200'
                          }`}
                        >
                          {st === 'all' ? 'Все статусы' : APPLICATION_STATUS_LABELS[st]}
                        </button>
                      ),
                    )}
                  </div>

                  {filteredApps.length === 0 ? (
                    <EmptyState
                      title="Заявки отсутствуют"
                      description="По выбранному фильтру пока нет заявок."
                    />
                  ) : (
                    <div className="space-y-3">
                      {filteredApps.map((a) => (
                        <Card key={a.id} className="p-5">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-ink">{a.volunteerName}</span>
                                <span className="text-xs text-ink-muted">({a.volunteerCity})</span>
                                <ApplicationStatusBadge status={a.status} />
                              </div>
                              <p className="text-sm font-medium text-ink-secondary">
                                {a.eventTitle}
                              </p>
                              <p className="text-xs text-ink-muted">
                                Подана: {formatDate(a.createdAt)}
                                {a.contactPhone ? ` • Тел: ${a.contactPhone}` : ''}
                              </p>
                              {a.message && (
                                <p className="text-xs text-ink-secondary">Сообщение: «{a.message}»</p>
                              )}
                            </div>

                            {a.status === 'pending' && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleReviewApp(a.id, 'accepted')}
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                  Одобрить
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleReviewApp(a.id, 'rejected')}
                                >
                                  <XCircle className="h-4 w-4" />
                                  Отклонить
                                </Button>
                              </div>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 6. WAITLIST */}
              {activeTab === 'waitlist' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-xl font-bold text-ink">
                        Лист ожидания ({filteredWaitlist.length})
                      </h2>
                      <p className="text-sm text-ink-muted">
                        При появлении свободного места пригласите следующего кандидата в порядке очереди
                      </p>
                    </div>
                    <div className="w-full sm:w-72">
                      <Select
                        value={selectedEventFilter}
                        onChange={(e) => setSelectedEventFilter(e.target.value)}
                      >
                        <option value="all">Все мероприятия</option>
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.title}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  {filteredWaitlist.length === 0 ? (
                    <EmptyState
                      title="Список ожидания пуст"
                      description="Когда на мероприятии закончатся места, желающие смогут записаться в очередь."
                    />
                  ) : (
                    <div className="space-y-3">
                      {filteredWaitlist.map((w) => (
                        <Card key={w.id} className="p-5">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="neutral">#{w.position}</Badge>
                                <span className="font-bold text-ink">{w.volunteerName}</span>
                                <WaitlistStatusBadge status={w.status} />
                              </div>
                              <p className="mt-1 text-sm text-ink-secondary">{w.eventTitle}</p>
                              {w.message && (
                                <p className="text-xs text-ink-muted">«{w.message}»</p>
                              )}
                            </div>
                            {w.status === 'waiting' && (
                              <Button size="sm" onClick={() => handleInviteFromWaitlist(w.id)}>
                                Пригласить на место
                              </Button>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 7. ATTENDANCE & HOURS + CSV EXPORT */}
              {activeTab === 'participants' && (
                <div className="space-y-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="text-xl font-bold text-ink">Отметка явки и подтверждение часов</h2>
                      <p className="text-sm text-ink-muted">
                        Сначала отметьте «Пришёл» или «Не пришёл», затем подтвердите волонтёрские часы
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-full sm:w-52">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="search"
                          value={volunteerSearch}
                          onChange={(e) => setVolunteerSearch(e.target.value)}
                          placeholder="Поиск участника..."
                          className="h-11 w-full rounded-xl border border-surface-border bg-white/90 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand-500 focus:outline-none dark:bg-slate-900/80"
                        />
                      </div>
                      <div className="w-full sm:w-60">
                        <Select
                          value={selectedEventFilter}
                          onChange={(e) => setSelectedEventFilter(e.target.value)}
                        >
                          <option value="all">Все мероприятия</option>
                          {events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </Select>
                      </div>
                      {acceptedParticipants.some((a) => a.attendanceStatus === 'unmarked') && (
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={bulkMarking}
                          onClick={handleMarkAllPresent}
                        >
                          <UserCheck className="h-4 w-4" />
                          Отметить всех пришедшими
                        </Button>
                      )}
                      {eligibleForBulkHours.length > 0 && (
                        <Button
                          size="sm"
                          loading={bulkConfirmingHours}
                          onClick={handleBulkConfirmHours}
                        >
                          <Clock className="h-4 w-4" />
                          Начислить часы всем ({eligibleForBulkHours.length})
                        </Button>
                      )}
                      {acceptedParticipants.some((a) => Boolean(a.contactPhone)) && (
                        <Button variant="outline" size="sm" onClick={copyAllParticipantPhones}>
                          <Copy className="h-4 w-4" />
                          Копировать телефоны
                        </Button>
                      )}
                      {selectedEventFilter !== 'all' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleExportCsv(selectedEventFilter)}
                        >
                          <Download className="h-4 w-4" />
                          Экспорт CSV / Excel
                        </Button>
                      )}
                    </div>
                  </div>

                  {acceptedParticipants.length === 0 ? (
                    <EmptyState
                      title="Нет одобренных участников"
                      description="Сначала одобрите заявки волонтёров, чтобы отмечать явку и подтверждать часы."
                    />
                  ) : (
                    <div className="space-y-3">
                      {acceptedParticipants.map((a) => (
                        <Card key={a.id} className="p-5">
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-ink">{a.volunteerName}</span>
                                <AttendanceStatusBadge status={a.attendanceStatus} />
                              </div>
                              <p className="text-sm text-ink-secondary">{a.eventTitle}</p>
                              {a.contactPhone && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                                    <Phone className="h-3.5 w-3.5 text-brand-500" />
                                    {a.contactPhone}
                                  </span>
                                  <a
                                    href={buildWhatsAppLink(a.contactPhone, a.eventTitle)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/20 dark:text-emerald-200"
                                  >
                                    <MessageCircle className="h-3 w-3" />
                                    WhatsApp
                                  </a>
                                  <a
                                    href={buildTelegramPhoneLink(a.contactPhone)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 hover:bg-sky-100 dark:bg-sky-500/20 dark:text-sky-200"
                                  >
                                    <Send className="h-3 w-3" />
                                    Telegram
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => copyPhone(a.contactPhone!)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-secondary hover:text-ink"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Копировать
                                  </button>
                                </div>
                              )}
                              {a.hoursRecord && (
                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <span className="text-xs font-bold text-ink">
                                    Часы: {formatHours(a.hoursRecord.hours)}
                                  </span>
                                  <HoursStatusBadge status={a.hoursRecord.status} />
                                  {a.hoursRecord.certificateCode && (
                                    <span className="font-mono text-xs text-brand-700">
                                      {a.hoursRecord.certificateCode}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                              <div className="space-y-1.5">
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="sm"
                                    variant={a.attendanceStatus === 'present' ? 'secondary' : 'outline'}
                                    disabled={a.hoursRecord?.status === 'confirmed'}
                                    onClick={() => handleMarkAttendance(a, 'present')}
                                  >
                                    <UserCheck className="h-4 w-4" />
                                    Пришёл
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={a.attendanceStatus === 'absent' ? 'danger' : 'outline'}
                                    disabled={a.hoursRecord?.status === 'confirmed'}
                                    onClick={() => handleMarkAttendance(a, 'absent')}
                                  >
                                    <UserX className="h-4 w-4" />
                                    Не пришёл
                                  </Button>
                                  <Button
                                    size="sm"
                                    disabled={
                                      a.attendanceStatus === 'absent' ||
                                      a.hoursRecord?.status === 'confirmed'
                                    }
                                    onClick={() => openHoursModal(a)}
                                  >
                                    <Clock className="h-4 w-4" />
                                    {a.hoursRecord?.status === 'confirmed'
                                      ? 'Часы подтверждены'
                                      : 'Подтвердить участие и начислить часы'}
                                  </Button>
                                </div>
                                {a.attendanceStatus === 'absent' && (
                                  <p className="text-xs text-ink-muted">
                                    Отмечено «Не пришёл» — чтобы начислить часы, сначала нажмите «Пришёл».
                                  </p>
                                )}
                              </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 8. HISTORY & ARCHIVE */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-ink">
                    Архив и завершённые мероприятия ({historyEvents.length})
                  </h2>
                  {historyEvents.length === 0 ? (
                    <EmptyState
                      title="Архив пуст"
                      description="Завершённые, отменённые и архивные мероприятия сохраняются здесь вместе со всей историей и часами."
                    />
                  ) : (
                    <div className="space-y-3">
                      {historyEvents.map((ev) => (
                        <Card
                          key={ev.id}
                          className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
                        >
                          <div>
                            <Link
                              to={`/events/${ev.slug}`}
                              className="font-bold text-ink hover:text-brand-700"
                            >
                              {ev.title}
                            </Link>
                            <p className="text-xs text-ink-muted">
                              {formatDate(ev.startAt)} • Участников: {ev.acceptedCount}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <EventStatusBadge status={ev.status} />
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDuplicateEvent(ev)}
                            >
                              <Copy className="h-4 w-4" />
                              Повторить
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleExportCsv(ev.id)}
                            >
                              <Download className="h-4 w-4" />
                              CSV
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Edit Event Modal */}
      <Modal
        open={Boolean(editingEvent)}
        onClose={() => setEditingEvent(null)}
        title="Редактирование мероприятия"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveEventEdit} className="space-y-4">
          {editError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
              {editError}
            </div>
          )}

          <ImageUploadField
            label="Фотография мероприятия"
            value={editImageUrl}
            onChange={setEditImageUrl}
            fallbackSrc={getCategoryPhoto(editCategory)}
            aspect="cover"
            maxWidth={1200}
          />

          <Input
            label="Название"
            required
            minLength={4}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
          />
          <Textarea
            label="Описание"
            required
            minLength={10}
            value={editDesc}
            onChange={(e) => setEditDesc(e.target.value)}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Категория"
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
            >
              {DEFAULT_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Формат"
              value={editFormat}
              onChange={(e) => setEditFormat(e.target.value as EventFormat)}
            >
              {Object.entries(FORMAT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Select
              label="Город"
              value={editCity}
              onChange={(e) => setEditCity(e.target.value)}
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Точный адрес"
              required
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
            />
            <Input
              label="Точка сбора"
              value={editMeetingPoint}
              onChange={(e) => setEditMeetingPoint(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-5">
            <Input
              label="Дата начала"
              type="date"
              required
              value={editStartDate}
              onChange={(e) => {
                const prevStart = editStartDate;
                const nextStart = e.target.value;
                const nextEnd = editEndDate === prevStart || editEndDate < nextStart ? nextStart : editEndDate;
                setEditStartDate(nextStart);
                setEditEndDate(nextEnd);
                const autoH = calcDurationHours(nextStart, editStartTime, nextEnd, editEndTime);
                if (autoH) setEditDurationHours(autoH);
              }}
            />
            <Input
              label="Дата окончания"
              type="date"
              required
              value={editEndDate}
              onChange={(e) => {
                const nextEnd = e.target.value;
                setEditEndDate(nextEnd);
                const autoH = calcDurationHours(editStartDate, editStartTime, nextEnd, editEndTime);
                if (autoH) setEditDurationHours(autoH);
              }}
            />
            <Input
              label="Начало"
              type="time"
              required
              value={editStartTime}
              onChange={(e) => {
                const nextT = e.target.value;
                setEditStartTime(nextT);
                const autoH = calcDurationHours(editStartDate, nextT, editEndDate, editEndTime);
                if (autoH) setEditDurationHours(autoH);
              }}
            />
            <Input
              label="Окончание"
              type="time"
              required
              value={editEndTime}
              onChange={(e) => {
                const nextT = e.target.value;
                setEditEndTime(nextT);
                const autoH = calcDurationHours(editStartDate, editStartTime, editEndDate, nextT);
                if (autoH) setEditDurationHours(autoH);
              }}
            />
            <Input
              label="Часы"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              required
              value={editDurationHours}
              onChange={(e) => setEditDurationHours(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Textarea
              label="Требования"
              value={editRequirements}
              onChange={(e) => setEditRequirements(e.target.value)}
            />
            <Textarea
              label="Что взять с собой"
              value={editWhatToBring}
              onChange={(e) => setEditWhatToBring(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Координатор"
              value={editCoordName}
              onChange={(e) => setEditCoordName(e.target.value)}
            />
            <Input
              label="Телефон координатора (+996)"
              value={editCoordPhone}
              onChange={(e) => setEditCoordPhone(e.target.value)}
            />
            <Input
              label="Email координатора"
              type="email"
              value={editCoordEmail}
              onChange={(e) => setEditCoordEmail(e.target.value)}
            />
            <Input
              label="Telegram координатора"
              value={editCoordTelegram}
              onChange={(e) => setEditCoordTelegram(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Количество мест"
              type="number"
              min="1"
              value={editCapacity}
              onChange={(e) => setEditCapacity(e.target.value)}
            />
            <Select
              label="Статус"
              value={editStatus}
              onChange={(e) =>
                setEditStatus(
                  e.target.value as 'draft' | 'published' | 'cancelled' | 'completed' | 'archived',
                )
              }
            >
              <option value="published">Открыт набор</option>
              <option value="draft">Черновик</option>
              <option value="completed">Завершено</option>
              <option value="archived">В архиве</option>
              <option value="cancelled">Отменено</option>
            </Select>
          </div>
          <Input
            label="Заметка координатора"
            value={editContact}
            onChange={(e) => setEditContact(e.target.value)}
          />
          {editError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300">
              {editError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingEvent(null)}>
              Отмена
            </Button>
            <Button type="submit" loading={savingEdit}>
              Сохранить изменения
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal for Publish / Unpublish / Archive */}
      <Modal
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={confirmAction?.title || 'Подтвердите действие'}
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">{confirmAction?.message}</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Отмена
            </Button>
            <Button onClick={executeStatusChange}>Подтвердить</Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Hours Modal */}
      <Modal
        open={Boolean(hoursModalApp)}
        onClose={() => setHoursModalApp(null)}
        title="Подтверждение волонтёрских часов"
      >
        {hoursModalApp && (
          <div className="space-y-4">
            {hoursError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                {hoursError}
              </div>
            )}
            <div className="rounded-xl bg-surface-muted p-3.5 text-sm">
              <p className="font-bold text-ink">{hoursModalApp.volunteerName}</p>
              <p className="text-ink-secondary">{hoursModalApp.eventTitle}</p>
              <p className="mt-1 text-xs font-semibold text-brand-700">
                Явка подтверждена («Пришёл») • Плановая длительность:{' '}
                {formatHours(hoursModalApp.eventDurationHours)}
              </p>
            </div>
            <Input
              label="Фактически отработанные часы"
              type="number"
              step="0.5"
              min="0.5"
              max="24"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
            />
            <Textarea
              label="Комментарий (необязательно)"
              value={hoursNote}
              onChange={(e) => setHoursNote(e.target.value)}
              placeholder="Например: Отличная помощь на точке регистрации"
            />
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                loading={confirmingHours}
                onClick={() => handleConfirmHours('rejected')}
              >
                Отклонить
              </Button>
              <Button
                type="button"
                loading={confirmingHours}
                onClick={() => handleConfirmHours('confirmed')}
              >
                Подтвердить часы
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
