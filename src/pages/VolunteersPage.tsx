import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Plus } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import type { EventCardDTO } from '@shared/types';
import { Button } from '@/components/ui';
import { OrgVolunteersSection } from '@/components/OrgVolunteersSection';

export function VolunteersPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventCardDTO[]>([]);

  const loadOrgEvents = useCallback(async () => {
    try {
      const res = await apiRequest<{ items: EventCardDTO[] }>('/api/organization/events');
      setEvents(res.items || []);
    } catch (err) {
      console.warn(
        '[VolnaGO VolunteersPage] Не удалось загрузить мероприятия организации:',
        err instanceof Error ? err.message : err,
      );
    }
  }, []);

  useEffect(() => {
    void loadOrgEvents();
  }, [loadOrgEvents]);

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mb-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">Каталог волонтёров</h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Открытая база волонтёров для организаций: ищите участников по городу, навыкам и
            направлениям и отправляйте персональные приглашения на ваши мероприятия
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/dashboard/organization">
            <Button variant="outline" size="sm">
              <LayoutDashboard className="h-4 w-4" />
              Кабинет организации
            </Button>
          </Link>
          <Link to="/dashboard/organization?tab=create">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Создать мероприятие
            </Button>
          </Link>
        </div>
      </div>

      <OrgVolunteersSection
        events={events}
        onCreateEventClick={() => navigate('/dashboard/organization?tab=create')}
      />
    </div>
  );
}
