# Карта проекта

Все пути ниже относительны к корню Git-репозитория — локально это `D:\Urok-Codex-Export-2026-09-30\Urok\project`.

## Папки

| Путь | Назначение |
| --- | --- |
| `app/page.tsx` | Главная страница приложения |
| `app/layout.tsx`, `app/globals.css` | Общая оболочка и стили |
| `app/family/` | Страница кабинета семьи |
| `app/api/` | Серверные обработчики: рабочее пространство, ученики, семья, Telegram |
| `app/chatgpt-auth.ts` | Вспомогательные функции авторизации ChatGPT |
| `components/` | Разделы интерфейса и составные компоненты |
| `components/ui/` | Базовые элементы интерфейса |
| `hooks/` | Общие React-хуки |
| `lib/` | Общая логика, модели и серверные помощники |
| `db/schema.ts` | Схема таблиц Drizzle |
| `db/index.ts`, `lib/server.ts` | Доступ к привязкам D1 и R2 |
| `drizzle/` | SQL-миграции и метаданные схемы |
| `public/` | Статические ресурсы |
| `scripts/` | Запуск, установка, сборка и проверки |
| `build/` | Исходники плагина сборки; папка нужна в Git |
| `vendor/` | Включённые сторонние стили и лицензии |
| `examples/` | Примеры интеграций |
| `docs/` | Документация |
| `package.json`, `pnpm-lock.yaml` | Команды, зависимости и зафиксированные версии |
| `vite.config.ts` | Vinext/Vite, Cloudflare и локальные привязки |

## Где искать функцию

| Функция | Основные ориентиры |
| --- | --- |
| Ученики | `components/student-directory.tsx`, `student-profile.tsx`, `app/api/student/` |
| Расписание | `components/schedule-view.tsx`, `weekly-*.tsx`, `lib/calendar.ts`, `lib/schedule-layout.ts` |
| Оплаты и счета | `components/payments.tsx`, `invoice-workspace.tsx`, `forecast-invoices.tsx` |
| Абонементы и шаблоны | `components/lesson-packages.tsx`, `template-workspace.tsx`, `lib/*templates.ts` |
| Кабинет ученика | `components/student-portal.tsx`, `student-schedule.tsx` |
| Кабинет семьи | `app/family/`, `components/family-*.tsx`, `app/api/family/`, `lib/family.ts` |
| Telegram | `components/telegram-settings.tsx`, `student-telegram.tsx`, `app/api/telegram/`, `lib/telegram.ts` |

Это ориентиры для поиска, а не полный список зависимостей каждого раздела.

## Исходники, конфигурация и данные

| Место | Что хранит | Есть в Git |
| --- | --- | --- |
| `db/schema.ts`, `drizzle/` | Структуру базы и её изменения | Да |
| Cloudflare D1 | Данные приложения на сервере | Нет |
| Cloudflare R2 | Файлы, включая фотографии, при наличии привязки | Нет |
| `.wrangler/state/` | Локальное состояние эмулятора, включая базу и хранилище | Нет |
| `.openai/hosting.json` | Конфигурацию привязок, импортируемую Vite | Сейчас исключена вместе с `.openai/`; нужна для запуска |
| `.env*` | Локальные параметры и секреты, если используются | Нет |
| `.sites-runtime/` | Настройки исполнения конкретной рабочей копии | Нет |
| `node_modules/` | Установленные зависимости | Нет |
| `dist/`, `.next/`, `.vinext/` | Сборки и состояние инструментов | Нет |
| `.artifacts/`, `site-release*.tar.gz` | Локальные артефакты и старые архивы | Нет |

Не путайте `build/` с `dist/`: первая содержит исходный TypeScript-плагин, вторая — результат сборки.

## Внешний экспорт на Windows

```text
D:\Urok-Codex-Export-2026-09-30\Urok\
├── project\                         ← корень Git и исходники
├── documents\
├── history\
├── Urok-Data\
├── publish-checkout-2026-10-16\
├── publish-checkout-2026-10-16-02\
├── manifest.json
├── progress.md
└── README-CODEX.md
```

Назначение и актуальность внешних материалов нужно сверять по их содержимому. Две папки `publish-checkout-*` не следует считать основной рабочей копией без проверки. Дата в названии экспорта не означает, что файлы внутри перестали обновляться.
