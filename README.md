# MPEI - Live Wallpaper | МЭИ - Живые обои

![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla_ES6+-f7df1e?logo=javascript&logoColor=black)
![Audio](https://img.shields.io/badge/Audio-YM2612_%2B_SN76489-8f1414)
![Platforms](https://img.shields.io/badge/Platforms-Windows_%7C_Android_%7C_Web_%7C_Wallpaper_Engine-236bc0)
![License](https://img.shields.io/badge/License-CC_BY--NC--SA_4.0-2b2720)
![AI Assisted](https://img.shields.io/badge/AI-Assisted_Code-575247)

**[🇷🇺 Русский](#russian) · [🇬🇧 English](#english) · [▶ Открыть в браузере (Live Demo)](https://alnijen.github.io/mpei-wallpaper/www/) · [🖼 Steam Workshop (Wallpaper Engine)](https://steamcommunity.com/sharedfiles/filedetails/?id=3859765292)**

---

<a id="russian"></a>

## 🇷🇺 Русский

> 🌐 **Онлайн-версия (без установки):** [alnijen.github.io/mpei-wallpaper/www/](https://alnijen.github.io/mpei-wallpaper/www/)  
> 🖼 **Steam Workshop (Wallpaper Engine):** [MPEI - Live Wallpaper | МЭИ - Живые обои](https://steamcommunity.com/sharedfiles/filedetails/?id=3859765292)  
> *(Нажмите на красные электронные часы над входом, чтобы открыть меню параметров атмосферы и FM-плеер).*

Интерактивная пиксельная панорама главного учебного корпуса **НИУ «МЭИ»** (Красноказарменная ул., 17) и прилегающих улиц в формате живых обоев для ПК, смартфонов, браузера и Wallpaper Engine.

| День (лето) | Ночь (зима) |
| :---: | :---: |
| ![МЭИ днём](docs/day.png) | ![МЭИ ночью](docs/night.png) |

Весь визуал и звук создаются **на 100% процедурно в коде** - в проекте нет ни одного стороннего аудиофайла, текстуры или спрайт-листа. Графика отрисовывается попиксельно на HTML5 Canvas, а 14 музыкальных треков и звуковые эффекты синтезируются в реальном времени через эмуляцию двух звуковых чипов приставки **Sega Mega Drive (Genesis)**.

### Возможности живых обоев

Меню настроек (со вкладками **Погода / Сцена / Звук / Экран**) открывается кликом (или тапом) по красным электронным часам над главным входом МЭИ:
- **Архитектура и окружение:** главный корпус МЭИ с полными боковыми крыльями и угловыми павильонами, перспектива Энергетического проезда и улицы Лапина, соседние здания, силуэты в окнах аудиторий и новогодняя ёлка зимой.
- **Времена года, погода и сутки:** лето, золотая осень с ковром листвы, зима со светящимися гирляндами на деревьях и цветущая весна; 8 погодных режимов (ясно, облачно, пасмурно, туман, дождь, снег, метель, гроза с молниями), дневные тени и ночная архитектурная подсветка фасада и контура крыши МЭИ.
- **Реалистичная синхронизация (Open-Meteo):** независимая кнопка **`АВТО`** для каждого параметра (**Сезон**, **Сутки**, **Погода**) с выбором локации **МЭИ (Москва)** или **любых ваших координат** (включая инверсию сезонов в Южном полушарии), отображением фактической погоды и времени локации, а также отключаемым показом температуры на красном табло МЭИ.
- **Живой ритм дня (отключаемый):** суточная динамика кампуса и города по реальному расписанию пар и работы МЭИ (08:00–22:00, после закрытия вход и выход из корпуса закрываются, будни / суббота / воскресенье), тихая ночь (максимум 1–2 пешехода и 1–2 машины, приглушённый свет жилых домов, выключенные витрины 1-х этажей), волны студентов на переменах и обеде, независимые компании на перекурах, прохожие и пассажиры с сигаретами на остановках, точное московское расписание автобусов и трамваев, круглосуточная посадка в такси на остановках (чаще в непогоду), курьеры, роботы-доставщики и симметричный дежурный свет в 5 центральных окнах портика ночью.
- **Живой городской трафик:** двухполосное движение по Красноказарменной улице с перестроением по ПДД и уступкой спецтранспорту (легковушки, такси, ГАЗели-фургоны, Портеры и крупные городские грузовики с будкой и тентом, пожарные машины МЧС, скорая помощь, спецтранспорт, мотоциклы, курьеры, электробусы), трамваи с остановкой и зимний снегоочиститель ГС-4, плавное адаптивное следование машин в потоке, сквозное движение по боковым проездам (Энергетический пр-д, ул. Лапина, 1-й Краснокурсантский пр-д) и дальней улице, работающий пешеходный светофор.
- **Гибкая настройка экрана, меню, отступа и затемнения:** форматы (`АВТО`, `16:9`, `16:10`, `21:9`, `4:3`, `5:4`, `9:19.5`, `9:20`), отдельные ползунки **масштаба сцены (`75%–140%`)** и **масштаба меню (`75%–160%`)**, точный **отступ снизу под панель задач (`0.0%–10.0%`)**, **затемнение фона (`0%–80%`)** для удобного чтения ярлыков, процентные ползунки (`0%–100%`) плотности прохожих, курящих, автопотока и вело/самокатов, кнопка **«Перезагрузить сцену»** + лёгкий фильтр **CRT-сканлайнов** (все настройки также доступны в правой панели Wallpaper Engine, соблюдается выбранный в WE лимит FPS и всё сохраняется при перезагрузке экрана).
- **Встроенный 16-битный плеер, свой плейлист и звуки:** 14 процедурных FM-треков с полноценным плеером (`Пред / Играть / Пауза / След / Стоп`, ползунок перемотки с таймером, режимы **Повтор трека / По порядку / Случайно**), возможность подключить **свой плейлист** из локальной папки или аудиофайлов (в Windows EXE, браузере и Android), 16-битный звук грома во время грозы и отдельная регулировка громкости музыки и эффектов (`0%–100%`).
- **Секреты и пасхалки:** скрытые интерактивные детали и сценки кампуса, которые можно обнаружить прямо на площади.

### Звуковая архитектура Sega Mega Drive

Весь звук в проекте генерируется движком `MegaDriveFMAudio` на базе Web Audio API по схеме классической 16-битной консоли:
- **Yamaha YM2612 (OPN2):** синусоидальные FM-операторы с каскадными алгоритмами, множителями `MUL`, расстройкой `DT1`, нелинейной ступенькой 9-битного ЦАП (*ladder effect*), НЧ-фильтром ~13.5 кГц и монофоническим **Каналом 6 (8-bit PCM DAC, 16 кГц)** с вытеснением семплов для ударных и эффектов.
- **Texas Instruments SN76489 (PSG):** 3 канала меандра 50% (`square`) с дискретной 4-битной огибающей громкости (шаги по `-2 дБ`) для арпеджио и аккордов, плюс 16-битный сдвиговый регистр шума (**LFSR**) в режимах белого и периодического шума для хэтов и перкуссии.

### Управление

| Действие | Клавиша / Жест |
| :--- | :--- |
| **Открыть настройки атмосферы** | Клик / тап по красным часам МЭИ |
| **Закрыть настройки** | `Esc`, кнопка «СКРЫТЬ» или клик вне меню |
| **Полный экран (в ПК-версии)** | `F11` |

### Архитектура проекта

Код написан на чистом JavaScript без внешних библиотек и ES-сборщиков, поэтому папка `www/` одинаково работает при открытии `www/index.html` двойным кликом, в Wallpaper Engine, Electron и Capacitor:

```text
mpei-wallpaper/
├── www/
│   ├── index.html              # Разметка холста и меню параметров атмосферы
│   ├── manifest.webmanifest    # Манифест веб-приложения (iOS / Android PWA)
│   ├── sw.js                   # Service Worker для работы без интернета
│   ├── project.json            # Описание проекта для импорта в Wallpaper Engine
│   ├── css/style.css           # Стили бумажного бланка настроек и CRT-сканлайнов
│   ├── icons/                  # Пиксельные иконки корпуса МЭИ (.ico / .png)
│   └── js/
│       ├── constants.js        # Координаты фасада, форматы экрана, шрифт и частицы
│       ├── audio-engine.js     # Синтезатор YM2612 + SN76489 и звуковые эффекты
│       ├── tracks.js           # 14 музыкальных треков (по 256 шагов)
│       ├── scene-core.js       # Состояние мира, живой ритм дня, погода Open-Meteo, экран и трафик
│       ├── scene-render.js     # Отрисовка архитектуры МЭИ, улиц, погоды и транспорта
│       ├── scene-crowd.js      # Прохожие, райдеры, курящие компании и пасхалки
│       └── main.js             # Цикл обновления и интеграция с Wallpaper Engine / Android / PWA
├── electron-main.js            # Главное окно приложения для ПК (Electron)
├── capacitor.config.json       # Конфигурация сборки под Android (Capacitor)
├── scripts/
│   ├── build-single.js         # Скрипт склейки всех модулей в один .html-файл
│   └── test.js                 # Автотесты синтаксиса, FPS, ночной логики и ПДД
└── package.json
```

<a id="install-ru"></a>

### Установка готовых сборок

| Платформа | Что скачать и как запустить |
| :--- | :--- |
| **Wallpaper Engine (ПК)** | Подпишитесь в [Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3859765292) (обновления приходят автоматически) или импортируйте `www/project.json` вручную. |
| **Windows (без установки)** | Скачайте `MPEI-Portable.exe` в разделе [Releases](https://github.com/Alnijen/mpei-wallpaper/releases) и запустите напрямую. |
| **Windows (установщик)** | Скачайте и запустите `MPEI-Setup.exe` из [Releases](https://github.com/Alnijen/mpei-wallpaper/releases) (создаст ярлыки в системе). |
| **Android (приложение + живые обои)** | Установите `MPEI-Android.apk` из [Releases](https://github.com/Alnijen/mpei-wallpaper/releases). Чтобы поставить на рабочий стол как живые обои: нажмите на красные часы МЭИ → вкладка **ЭКРАН** → **«УСТАНОВИТЬ КАК ОБОИ»**. |
| **Браузер / iOS / macOS / Linux** | Скачайте `mpei-single.html` и откройте двойным кликом, либо откройте [онлайн-версию](https://alnijen.github.io/mpei-wallpaper/www/) и добавьте на экран «Домой» как офлайн-приложение. |

### Сборка из исходников

- **Установка пакетов для сборки** (требуется [Node.js LTS](https://nodejs.org/)):
  ```bash
  npm install
  ```
- **Приложение для Windows (Electron):**
  ```bash
  npm start            # Тестовый запуск в отдельном десктопном окне
  npm run build:win    # Сборка MPEI-Portable.exe и MPEI-Setup.exe в папку dist/
  ```
  *(При первой сборке на Windows запустите терминал от имени администратора или включите «Режим разработчика» в параметрах системы для распаковки кэша `electron-builder`).*
- **Приложение для Android (Capacitor + Android Studio):**
  ```bash
  npm run cap:add:android
  npm run cap:sync
  npm run cap:open:android
  ```
- **Склейка в единый автономный HTML-файл:**
  ```bash
  npm run bundle:single   # Результат: dist/mpei-single.html
  ```

### Автор, использование ИИ и лицензия

> *Проект создан представителем третьего поколения семьи выпускников МЭИ как признание в любви и благодарность родному институту. Отдельное спасибо близким за идеи и помощь в тестировании.*

Идея, арт-дирекшн, режиссура сцен и отбор материалов - **Alnijen**.  
Разработано с применением ИИ (написание кода, процедурная отрисовка пиксель-арта и синтез звука YM2612/SN76489).

© 2026 **Alnijen**. Распространяется по лицензии **[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ru)** - разрешено бесплатное скачивание, распространение и создание некоммерческих модов при условии указания автора оригинала, описания внесённых изменений и сохранения этой же лицензии.

---

<a id="english"></a>

## 🇬🇧 English

> 🌐 **Live Web Demo (no install required):** [alnijen.github.io/mpei-wallpaper/www/](https://alnijen.github.io/mpei-wallpaper/www/)  
> 🖼 **Steam Workshop (Wallpaper Engine):** [MPEI - Live Wallpaper | МЭИ - Живые обои](https://steamcommunity.com/sharedfiles/filedetails/?id=3859765292)  
> *(Click or tap the red digital clock above the entrance to open the atmosphere settings and 16-bit FM player).*

An interactive pixel-art live wallpaper of the Main Academic Building of **National Research University "MPEI"** (17 Krasnokazarmennaya St., Moscow) and its surrounding streets - designed for Windows, Android, web browsers, and Wallpaper Engine.

| Daytime (Summer) | Nighttime (Winter) |
| :---: | :---: |
| ![MPEI Daytime](docs/day.png) | ![MPEI Nighttime](docs/night.png) |

Every visual and sound in the project is **100% procedurally generated in code** - there are zero external audio files, textures, or sprite sheets. Graphics are rendered pixel-by-pixel on an HTML5 Canvas, while 14 built-in music tracks and sound effects are synthesized in real time through an emulation of the two sound chips from the **Sega Mega Drive (Genesis)**.

### Live Wallpaper Features

Open the tabbed atmosphere settings menu (**Weather / Scene / Sound / Display**) by clicking or tapping the red digital clock above the main entrance:
- **Architecture & Surroundings:** the full MPEI main building with extended side wings and corner pavilions, 1-point perspective of Energetichesky Proezd and Lapina Street, neighboring Moscow buildings, auditorium window silhouettes, and a festive New Year tree in winter.
- **Seasons, Weather & Time of Day:** summer, golden autumn with leaf-strewn lawns, winter with glowing fairy-light trees, and blooming spring; 8 weather modes (clear, partly cloudy, overcast, fog, rain, snow, blizzard, thunderstorm with lightning), daytime shadows, and nighttime architectural facade & roofline LED illumination.
- **Realistic Live Sync (Open-Meteo):** independent **`AUTO`** toggles for **Season**, **Time of Day**, and **Weather** using either **MPEI (Moscow)** or **any custom coordinates** (including Southern Hemisphere season inversion), displaying live local weather & clock time, plus optional temperature display on the red MPEI LED clock.
- **Living Day Rhythm (toggleable):** dynamic 24-hour campus and city life following the actual MPEI class schedule and operating hours (08:00–22:00, closed entrances overnight, weekdays / Saturday / Sunday), quiet night atmosphere (max 1–2 pedestrians & 1–2 cars, dimmed residential windows, dark ground-floor shops), student waves between classes and at lunch, staggered independent smoking groups, casual smokers walking or waiting at transit stops, real Moscow bus & tram operating hours, 24/7 taxi pickups at stops (higher demand in bad weather), e-bike couriers, delivery rovers, and symmetric duty lighting across all 5 central portico windows at night.
- **Living City Traffic:** multi-lane two-way traffic on Krasnokazarmennaya Street with traffic-rule lane-changing and emergency right-of-way yielding (cars, taxis, Gazelle vans, Porter & heavy box/tent city trucks, EMERCOM fire trucks, Gazelle ambulances, emergency vehicles, motorcycles, couriers, electric buses), trams with stops and winter snow-sweeper GS-4, smooth adaptive car-following, side-street turns (Energetichesky Proezd, Lapina St., 1st Krasnokursantsky Proezd) and distant two-way traffic, and a working pedestrian crosswalk signal.
- **Flexible Display, Menu Scale, Offset & Dimming:** preset aspect ratios (`AUTO`, `16:9`, `16:10`, `21:9`, `4:3`, `5:4`, `9:19.5`, `9:20`), independent **scene zoom (`75%–140%`)** and **menu UI scale (`75%–160%`)**, fractional **taskbar bottom offset (`0.0%–10.0%`)**, **background dimming (`0%–80%`)** for desktop icon readability, percentage sliders (`0%–100%`) for pedestrians, smokers, car traffic, and bikes/e-scooters, a **Reload Scene** button, plus a lightweight **CRT scanlines** filter (all settings are exposed in the Wallpaper Engine sidebar, strictly respecting WE's FPS cap and persisting across reloads).
- **Built-in 16-bit Player, Custom Playlist & SFX:** 14 procedural FM chiptune tracks with full transport controls (`Prev / Play / Pause / Next / Stop`, seek slider with timer, **Repeat Track / Sequential / Shuffle** modes), **custom playlist** support from local audio folders/files (in Windows EXE, browser/HTML, and Android), 16-bit thunderstorm rumble SFX, and independent music & SFX volume controls (`0%–100%`).
- **Secrets & Easter Eggs:** hidden interactive details and campus scenes waiting to be discovered right on the plaza.

### Sega Mega Drive Audio Architecture

All audio in the project is generated by the `MegaDriveFMAudio` engine via the Web Audio API, following the classic 16-bit console layout:
- **Yamaha YM2612 (OPN2):** sine-wave FM operators with cascade algorithms, `MUL` multipliers, `DT1` detuning, non-linear 9-bit DAC quantization (*ladder effect*), a ~13.5 kHz low-pass filter, and monophonic **Channel 6 (8-bit PCM DAC, 16 kHz)** with sample preemption for drums and effects.
- **Texas Instruments SN76489 (PSG):** 3× 50% duty-cycle square-wave channels (`square`) with discrete 4-bit volume envelopes (`-2 dB` steps) for arpeggios and chords, plus a 16-bit Linear Feedback Shift Register (**LFSR**) in white and periodic noise modes for hi-hats and percussion.

### Controls

| Action | Key / Gesture |
| :--- | :--- |
| **Open Atmosphere Settings** | Click / tap the red MPEI clock |
| **Close Settings** | `Esc`, "HIDE" button, or click outside |
| **Fullscreen (Desktop Version)** | `F11` |

### Project Structure

The code is written in pure Vanilla JavaScript without external libraries or ES bundlers, so the `www/` folder works identically when opening `www/index.html` by double-clicking, or inside Wallpaper Engine, Electron, and Capacitor:

```text
mpei-wallpaper/
├── www/
│   ├── index.html              # Canvas stage & paper settings sheet markup
│   ├── manifest.webmanifest    # Web App Manifest (iOS / Android PWA)
│   ├── sw.js                   # Service Worker for offline mode
│   ├── project.json            # Project config for Wallpaper Engine import
│   ├── css/style.css           # Aged-paper settings styles & CRT scanlines
│   ├── icons/                  # Pixel-art MPEI building icons (.ico / .png)
│   └── js/
│       ├── constants.js        # Facade coordinates, aspect presets, font & particles
│       ├── audio-engine.js     # YM2612 + SN76489 synthesizer & sound effects
│       ├── tracks.js           # 14 music tracks (256 steps each)
│       ├── scene-core.js       # World state, Living Day Rhythm, Open-Meteo weather, display & traffic
│       ├── scene-render.js     # MPEI architecture, side streets, weather & vehicles
│       ├── scene-crowd.js      # Pedestrians, riders, smoking groups & easter eggs
│       └── main.js             # Main loop & Wallpaper Engine / Android / PWA integration
├── electron-main.js            # Desktop application main window (Electron)
├── capacitor.config.json       # Android build configuration (Capacitor)
├── scripts/
│   ├── build-single.js         # Script to bundle all modules into a single .html
│   └── test.js                 # Automated tests for syntax, FPS cap, night rules & traffic
└── package.json
```

<a id="install-en"></a>

### How to Install (Prebuilt Releases)

| Platform | Download & Setup |
| :--- | :--- |
| **Wallpaper Engine (PC)** | Subscribe on [Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3859765292) (updates automatically) or import `www/project.json` manually. |
| **Windows (Portable)** | Download `MPEI-Portable.exe` from [Releases](https://github.com/Alnijen/mpei-wallpaper/releases) and run directly without installing. |
| **Windows (Installer)** | Download and run `MPEI-Setup.exe` from [Releases](https://github.com/Alnijen/mpei-wallpaper/releases). |
| **Android (App + Live Wallpaper)** | Install `MPEI-Android.apk` from [Releases](https://github.com/Alnijen/mpei-wallpaper/releases). To set it as your system live wallpaper: tap the red MPEI clock → **ЭКРАН (Display)** tab → **«УСТАНОВИТЬ КАК ОБОИ»**. |
| **Browser / iOS / macOS / Linux** | Download and open `mpei-single.html` directly, or open the [live web demo](https://alnijen.github.io/mpei-wallpaper/www/) and add it to your home screen as an offline PWA. |

### Building from Source

- **Install Build Packages** (requires [Node.js LTS](https://nodejs.org/)):
  ```bash
  npm install
  ```
- **Windows Application (Electron):**
  ```bash
  npm start            # Test run in a standalone desktop window
  npm run build:win    # Build MPEI-Portable.exe and MPEI-Setup.exe into dist/
  ```
  *(On your first build on Windows, run the terminal as Administrator or enable "Developer Mode" in system settings so `electron-builder` can extract its cache).*
- **Android Application (Capacitor + Android Studio):**
  ```bash
  npm run cap:add:android
  npm run cap:sync
  npm run cap:open:android
  ```
- **Bundle into a Standalone HTML File:**
  ```bash
  npm run bundle:single   # Output: dist/mpei-single.html
  ```

### Author, AI Disclosure & License

> *This project was created by a third-generation member of a family of MPEI graduates as an expression of love and gratitude to the institute. Special thanks to those closest to me for their ideas and help with testing.*

Concept, art direction, scene direction, and curation by **Alnijen**.  
Developed with AI assistance (code implementation, procedural pixel-art rendering, and YM2612/SN76489 audio synthesis).

© 2026 **Alnijen**. Distributed under the **[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)** license - free to download, share, and create non-commercial mods, provided you credit the original author, document your changes, and keep the same license.
