# VolunGo — «Твоя помощь меняет мир»

**VolunGo** — современная цифровая веб-платформа волонтёрства для Бишкека и Кыргызстана (с архитектурой, готовой к расширению на другие города и страны). Платформа объединяет волонтёров, НКО, благотворительные фонды, образовательные учреждения и общественные инициативы.

---

## Технологический стек

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, React Router 6, Lucide Icons
- **Backend:** Серверный API на TypeScript (`server/` + `api/index.ts`), совместимый с **Vercel Serverless Functions**, валидация входных данных через **Zod**
- **База данных:** **Neon PostgreSQL** + **Drizzle ORM** (`server/db/schema.ts`, `drizzle/0000_initial.sql`) + локальная встроенная PostgreSQL (`PGlite`) для автотестов и локального превью без внешней БД
- **Тестирование:** Vitest + реальный движок PostgreSQL (интеграционные тесты API, прав доступа и подтверждения часов)

---

## Необходимые инструменты

- **Node.js 20+** (рекомендуется LTS v22)
- **npm 10+**
- Аккаунты **GitHub**, **Neon** и **Vercel** (для публикации в production)

---

## Установка и локальный запуск

1. Установите зависимости:
   ```bash
   npm install
   ```

2. Скопируйте шаблон переменных окружения:
   ```bash
   cp .env.example .env
   ```
   - Если вы хотите подключиться к вашей базе **Neon PostgreSQL**, заполните `DATABASE_URL`, `DATABASE_URL_UNPOOLED` и `AUTH_SECRET`.
   - Если `DATABASE_URL` оставить пустой, в режиме разработки (`npm run dev`) автоматически поднимется локальная база PostgreSQL в `.local-pgdata/` с применением миграции и стартовых демонстрационных данных.

3. Примените миграции (при подключённой базе Neon):
   ```bash
   npm run db:migrate
   ```

4. Загрузите стартовые демонстрационные данные (безопасный повторный запуск без дублей):
   ```bash
   npm run db:seed
   ```

5. Запустите приложение (фронтенд + серверный API на одном порту):
   ```bash
   npm run dev
   ```
   Откройте: `http://localhost:5173`

---

## Основные команды

| Команда | Назначение |
| --- | --- |
| `npm run dev` | Запуск frontend + API в режиме разработки |
| `npm run typecheck` | Проверка типов TypeScript (`tsc --noEmit`) |
| `npm run lint` | Проверка кода ESLint |
| `npm test` | Запуск автоматических интеграционных тестов Vitest |
| `npm run build` | Production-сборка Vite (`dist/`) |
| `npm run db:generate` | Генерация SQL-миграций Drizzle Kit |
| `npm run db:migrate` | Применение SQL-миграции к Neon PostgreSQL |
| `npm run db:seed` | Идемпотентная загрузка категорий и демо-данных |

---

## Демонстрационные аккаунты (после `npm run db:seed`)

Все демонстрационные записи помечены флагом `is_demo = true` в базе данных и честно обозначены в интерфейсе:

- **Администратор:** `admin@volungo.kg` / `AdminVolunGo2026!`
- **Волонтёр:** `aigerim.demo@volungo.kg` / `VolunteerDemo2026!`
- **Организация:** `ecobishkek.demo@volungo.kg` / `OrgDemo2026!`

> Перед выходом в реальный production смените пароль администратора или создайте реального администратора напрямую в БД.

---

## Документация

- [Схема базы данных Neon PostgreSQL](docs/DATABASE_SCHEMA.md)
- [Обзор безопасности и защиты данных](docs/SECURITY_REVIEW.md)
- [Руководство по развёртыванию на Vercel + Neon](docs/DEPLOYMENT_GUIDE.md)
