# Схема базы данных VolunGo (Neon PostgreSQL + Drizzle ORM)

Схема описана в `server/db/schema.ts`.
Миграции находятся в папке `drizzle/`:
- `drizzle/0000_initial.sql` — базовая схема (14 таблиц).
- `drizzle/0001_production_upgrade.sql` — аддитивная миграция production-уровня (новые поля для мероприятий, организаций, заявок, часов + 3 новые таблицы без удаления данных).

## Таблицы (17 нормализованных сущностей)

1. **`users`** — учётные записи (`volunteer|organization|admin`, блокировки, пароли `scrypt`).
2. **`sessions`** — серверные сессии (HMAC-SHA256 хэш токена, срок действия).
3. **`password_reset_tokens`** — одноразовые токены восстановления доступа.
4. **`volunteer_profiles`** — публичное имя, город, био, интересы, навыки, направления, настройки приватности (`is_public`, `show_in_rating`), защита несовершеннолетних (`is_minor`, `parental_consent_confirmed`).
5. **`organizations`** — профиль, `slug`, миссия, `focus_areas`, `social_links` (JSONB), `contacts_privacy` (`authenticated|accepted_only|hidden`), контакты, `verification_status` (`pending|verified|rejected`), `verified_by`, `verified_at`.
6. **`categories`** — справочник категорий мероприятий (11 базовых + управление администратором).
7. **`events`** — полные поля мероприятия: название, описание, категория, формат, город, `location`, `meeting_point`, `meeting_lat`, `meeting_lng`, `start_at`, `end_at`, `duration_hours`, `capacity`, `requirements`, `what_to_bring`, `min_age`, `requires_parental_consent`, поля координатора (`coordinator_name`, `coordinator_phone`, `coordinator_email`, `coordinator_telegram`, `contact_info`), `image_url`, `status` (`draft|published|cancelled|completed|archived|moderated_hidden`).
8. **`applications`** — заявки волонтёров (`status` ∈ `pending|accepted|rejected|cancelled|withdrawn|completed|waitlisted`), опциональный `contact_phone`, явный статус явки (`attendance_status` ∈ `unmarked|present|absent`, `attendance_marked_by`, `attendance_marked_at`), персистентный `checklist_state` (JSONB). Уникальный индекс `uq_applications_event_volunteer`.
9. **`waitlist_entries`** — лист ожидания на переполненные мероприятия (`event_id`, `volunteer_user_id`, `position`, `status` ∈ `waiting|invited|accepted|declined|cancelled`, `invited_at`, `expires_at`). Уникальный индекс `uq_waitlist_event_volunteer`.
10. **`application_status_history`** — история всех изменений статусов заявок и отметок явки (`changed_by`, `field_changed`, `from_value`, `to_value`, `note`).
11. **`volunteer_hours`** — подтверждённые волонтёрские часы (`hours`, `status` ∈ `pending|confirmed|rejected`, уникальный непредсказуемый `certificate_code`, `issued_at`, `participated_at`, `confirmed_by`, `confirmed_at`). Уникальные индексы `uq_volunteer_hours_user_event` и `uq_volunteer_hours_certificate_code`.
12. **`volunteer_hours_history`** — аудит-история изменений начисленных часов.
13. **`reviews`** — отзывы участников (`rating` 1..5, `moderation_status`).
14. **`reports`** — жалобы пользователей.
15. **`notifications`** — внутриплатформенные уведомления.
16. **`admin_audit_logs`** — журнал действий администраторов.
17. **`system_settings`** — системные настройки платформы.
