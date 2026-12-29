# Руководство по развёртыванию VolunGo (GitHub + Neon PostgreSQL + Vercel)

## 1. Создание базы данных в Neon

1. Зарегистрируйтесь или войдите в [Neon Console](https://console.neon.tech).
2. Нажмите **New Project**, выберите название `volungo`, PostgreSQL 16 и ближайший регион (например, Frankfurt / AWS eu-central-1).
3. В разделе **Connection Details** скопируйте две строки подключения:
   - **Pooled connection** (`-pooler` в хосте) → пойдёт в `DATABASE_URL`.
   - **Direct / Unpooled connection** → пойдёт в `DATABASE_URL_UNPOOLED`.

## 2. Генерация `AUTH_SECRET`

Сгенерируйте случайный 64-символьный ключ локально:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 3. Подключение репозитория GitHub и настройка Vercel

1. Загрузите папку `volungo` в ваш репозиторий GitHub (`git init`, `git add .`, `git commit`, `git push`).
2. Войдите в [Vercel](https://vercel.com), нажмите **Add New → Project** и импортируйте репозиторий GitHub.
3. Vercel автоматически определит настройки из `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Serverless Function: `api/index.ts` (все запросы `/api/*` направляются туда)
4. В разделе **Project Settings → Environment Variables** добавьте переменные (для Production и Preview):
   - `DATABASE_URL` — pooled-строка Neon
   - `DATABASE_URL_UNPOOLED` — unpooled-строка Neon
   - `AUTH_SECRET` — сгенерированный секрет
   - `APP_URL` — ваш домен Vercel (например, `https://volungo.vercel.app`)

## 4. Запуск миграций и начальных данных в Neon

Локально (создав `.env` с переменными Neon из шага 1):
```bash
npm install
npm run db:migrate
```
Если хотите загрузить базовые категории и демонстрационные мероприятия:
```bash
npm run db:seed
```
> Примечание: `db:seed` идемпотентен и не перезаписывает существующие записи. Все демо-записи помечены `is_demo = true`.

## 5. Проверка production-версии и логи

1. После деплоя откройте `https://<ваш-домен>/api/health` — должен вернуться JSON `{"status":"ok","service":"VolunGo API"}`.
2. Проверьте главную страницу `/`, каталог `/events`, регистрацию нового аккаунта и вход.
3. Логи серверных функций доступны в **Vercel Dashboard → Project → Logs (Runtime Logs)**.

## 6. Что нужно подключить вручную позже (опционально)

- **SMTP / Email-провайдер** (например, Resend или Postmark) — для реальной отправки писем восстановления пароля в production (сейчас токены формируются и валидируются в БД, а отправка email не подключена).
- **Облачное хранилище файлов** (например, Vercel Blob / Cloudflare R2 / S3) — если в будущем потребуется загрузка пользовательских фотографий файлами с устройства (сейчас поддерживаются локальные ассеты и безопасные HTTPS-ссылки).
