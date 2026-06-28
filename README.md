# KineticCraft

Minecraft Forge 1.20.1 лаунчер + сервер с авторизацией через Supabase, realtime-чатом и автоматической синхронизацией модов.

## Структура проекта

```
KineticCraft/
│
├── launcher/               # Electron-лаунчер (основной проект)
│   ├── main.js             # Процесс Electron (IPC, запуск игры)
│   ├── renderer.js         # UI-логика (чаты, настройки, авторизация)
│   ├── preload.js          # Мост между main и renderer
│   ├── index.html          # HTML-интерфейс
│   ├── styles.css          # Стили (glass-эффекты, z-index стек)
│   ├── package.json        # Зависимости: electron, supabase, axios, mclc
│   └── CHANGELOG.md        # История изменений
│
├── Kinetic-Storage/        # Репозиторий модов
│   ├── manifest.json       # Манифест со списком модов
│   ├── forge-installer.jar # Forge 1.20.1
│   ├── mods/               # 48 модов (Mekanism, Create, Alex's Mobs и др.)
│   └── gen.js              # Генератор манифеста
│
├── KineticCraftServer/     # Сервер Forge 1.20.1 (Arclight)
│   ├── arclight-1.20.1.jar # Серверная часть
│   ├── mods/               # Серверные моды
│   ├── config/             # Конфиги
│   ├── world/              # Мир
│   ├── plugins/            # Плагины
│   └── run.bat             # Запуск сервера
│
└── test-launcher/          # Тестовый лаунчер (vanilla)
    └── package.json
```

## Установка после переустановки Windows

### 1. Установить Node.js 20+
Скачать: https://nodejs.org/

### 2. Установить зависимости лаунчера
```cmd
cd launcher
npm install
```

### 3. Запуск
```cmd
cd launcher
npm start
```

### 4. Запуск сервера
```cmd
cd KineticCraftServer
run.bat
```

## Фичи

| Фича | Статус |
|------|--------|
| Авторизация через Supabase (email/password + OAuth) | ✅ |
| Deep Linking (вход через сайт) | ✅ |
| Realtime-чат (таблица `game_chat`) | ✅ |
| Синхронизация модов по манифесту | ✅ |
| Поиск игроков (Supabase + online-статус) | ✅ |
| Полноэкранное меню (друзья, чат, настройки) | ✅ |
| CSS-переменные для z-index стека | ✅ |
| Glass-эффекты (blur, полупрозрачность) | ✅ |
| Новостная секция (статичная) | ⏳ |
| Динамические новости из Supabase | 📅 План |

## Стек

- **Frontend**: HTML, CSS, Vanilla JS
- **Desktop**: Electron 28
- **Backend**: Supabase (Auth + Realtime + PostgreSQL)
- **Game**: Minecraft Forge 1.20.1, Arclight
- **Launcher core**: minecraft-launcher-core (MCLC)

## Важные файлы

| Файл | Назначение |
|------|------------|
| `launcher/main.js` | IPC-обработчики, запуск игры, loginPlayer |
| `launcher/renderer.js` | Вся UI-логика, чат, настройки, deep link |
| `launcher/preload.js` | API-мост между процессами |
| `launcher/styles.css` | Z-index стек, glass-эффекты, темизация |
| `Kinetic-Storage/manifest.json` | Список модов для скачивания |

**Разработчик:** _sanK