# ПЛАН ДОРАБОТОК — Портфолио Шинкарёва

Статус: готово к реализации  
Приоритет указан: 🔴 критично → 🟠 важно → 🟡 желательно

---

## 1. 🔴 ManifestoSection — «О себе» с reveal по скроллу

**Новый файл:** `components/ManifestoSection.tsx`  
**Вставить в `page.tsx`:** между `<Hero />` и `<GalleryWithModal />`

### Принцип работы
Каждая строка обёрнута в `overflow: hidden`. При входе в viewport GSAP ScrollTrigger
поднимает текст из `y: "110%"` → `y: 0` со stagger 0.18s. Эффект «разворот читается
сам по себе» без лишних элементов.

### Структура секции
```
[ О дизайнере ]
────────────────────────────────────────────

ДАНИИЛ                   ← Postertoaster, ~18vw, clip reveal
ШИНКАРЁВ —              ← то же, stagger +0.18s
ГРАФИЧЕСКИЙ             ← то же
ДИЗАЙНЕР                ← accent color (var(--accent))

[2–3 предложения о подходе]  ← Montserrat 16–18px, fade reveal
[ещё 1–2 предложения]

───── ───── ─────

  7 лет         43 проекта       Россия
 в профессии    в портфолио     Екатеринбург
                                             ← count-up на scroll
```

### Технические детали
- Строки: `fontFamily: 'Postertoaster'`, `fontSize: 'clamp(52px, 14vw, 180px)'`
- Bio-текст: `fontFamily: 'Montserrat'`, `fontWeight: 500`, `fontSize: 'clamp(15px, 1.8vw, 22px)'`
- Stats: три колонки `display: grid, gridTemplateColumns: 'repeat(3, 1fr)'`
- Count-up: в useEffect, ScrollTrigger `onEnter`, requestAnimationFrame цикл
- Padding секции: `padding: 'clamp(100px, 14vw, 180px) 3vw'`
- Разделитель сверху: `borderTop: '1px solid rgba(var(--text-rgb), 0.12)'`

### Что нужно написать самому (контент)
Заполни в компоненте:
```ts
const LINES = [
  'ДАНИИЛ',
  'ШИНКАРЁВ —',
  'ГРАФИЧЕСКИЙ',
  'ДИЗАЙНЕР',        // эта строка получает color: var(--accent)
];

const BIO = [
  'Первый абзац — кто ты, откуда, чем занимаешься.',
  'Второй абзац — подход, принцип работы, что отличает.',
];

const STATS = [
  { value: 7,  label: 'лет\nв профессии' },
  { value: 43, label: 'проектов\nв портфолио' },
  { value: 12, label: 'городов\nклиентов' },   // поправь под реальность
];
```

---

## 2. 🔴 Навигация — минимальный floating header

**Новый файл:** `components/Header.tsx`  
**Вставить в `layout.tsx`:** перед `{children}`

### Концепция
Прозрачная полоса вверху, появляется через 80px скролла (как StickyActions).
Никакого логотипа — только имя и 3 ссылки. На мобайле схлопывается до 2 ссылок.

### Структура
```
ШИНКАРЁВ                    Работы · Прайс · Бриф ↗
```

- Слева: `ШИНКАРЁВ` — кликабельный, скроллит наверх (`window.scrollTo({ top: 0 })`)
- Справа: 3 якорных ссылки + кнопка «Бриф ↗» (открывает BriefModal)
- Якоря: `#works`, `#pricing` — добавить `id` к соответствующим секциям
- `ThemeToggle` тоже сюда (сейчас он нигде не подключён!)

### Технические детали
```tsx
position: 'fixed', top: 0, left: 0, right: 0, zIndex: 800
background: 'rgba(14,13,10,0)' → 'rgba(14,13,10,0.72)' на скролле
backdropFilter: 'blur(14px)'
padding: '16px 3vw'
transition: 'background 0.4s, opacity 0.4s'
```
- Появление: `opacity 0 → 1` после `scrollY > 80` через `window.addEventListener('scroll')`
- FontFamily: `'Montserrat'`, fontSize 10px, letterSpacing 0.18em, uppercase
- Кнопка «Бриф»: pill как в StickyActions но меньше, accent border + color

### Секциям добавить id
- `MoreWork.tsx` → `<section id="works" ...>`
- `PricingSection.tsx` → уже есть `id="pricing"` ✓
- `AboutSection` → `id="about"` (опционально)

### ThemeToggle
Подключить в Header. Компонент уже есть — просто импортировать.
`import ThemeToggle from '@/components/ThemeToggle'`

---

## 3. 🟠 Галерея — счётчик + кнопка «Все проекты»

**Файл:** `components/MoreWork.tsx`

### Счётчик
В заголовке секции рядом с `[ Работы ]`:
```tsx
// Было:
<p>[ Работы ]</p>

// Стало:
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
  <p>[ Работы ]</p>
  <span style={{ fontFamily: 'Montserrat', fontSize: 9, color: 'var(--muted)' }}>
    ({String(projects.length).padStart(2, '0')})
  </span>
</div>
```

### Кнопка «Все проекты»
После closing `</div>` грида — новый блок:
```tsx
<div style={{ marginTop: 'clamp(80px, 10vw, 140px)', textAlign: 'center' }}>
  <a
    href="/projects"          // или '#' пока нет страницы
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 12,
      fontFamily: 'Postertoaster',
      fontSize: 'clamp(32px, 5vw, 72px)',
      textTransform: 'uppercase',
      color: 'var(--text)',
      textDecoration: 'none',
      letterSpacing: '-0.01em',
    }}
  >
    Все работы
    <span style={{ color: 'var(--accent)' }}>↗</span>
  </a>
</div>
```
Hover: GSAP `scale: 1.03`, `color` стрелки → текст (инверсия).

---

## 4. 🟠 Социальные доказательства — секция отзывов

**Новый файл:** `components/TestimonialsSection.tsx`  
**Вставить в `page.tsx`:** между `<PricingSection />` и футер-спейсером

### Концепция
Минималистичный список отзывов — без карусели, без карточек.
Длинная лента цитат с разделителями, как в editorial журнале.

### Структура
```
[ Клиенты о работе ]
────────────────────────────────────────────

«Цитата клиента — что конкретно понравилось
в процессе или результате работы.»

                    Имя Фамилия
                    Название проекта · Год

────────────────────────────────────────────

«Следующая цитата...»

                    Имя
                    Тип работы · Год
```

### Технические детали
- Цитата: `Postertoaster` или `Montserrat italic`, `fontSize: clamp(20px, 2.5vw, 36px)`
- Авторство: `Montserrat`, 9px, `letterSpacing: 0.2em`, `color: var(--muted)`, right-align
- Разделители: `borderTop: '1px solid rgba(var(--text-rgb), 0.12)'`
- Анимация: каждый отзыв — clip reveal на ScrollTrigger (то же что ManifestoSection)
- Минимум 3 отзыва для верстки, добавлять через массив `TESTIMONIALS` в начале файла

### Контент-заглушки (заполни реальными)
```ts
const TESTIMONIALS = [
  {
    quote: 'Даниил сделал именно то, что мы хотели, но ещё лучше. Логотип работает везде — от визиток до вывески.',
    name: 'Имя Клиента',
    project: 'Логотип · 2024',
  },
  {
    quote: 'Быстро, чётко, без лишних правок. Упаковка сразу зашла нашей аудитории.',
    name: 'Имя Клиента',
    project: 'Упаковка · 2024',
  },
  {
    quote: 'Третий отзыв — замени на реальный.',
    name: 'Имя Клиента',
    project: 'Брендинг · 2023',
  },
];
```

---

## 5. 🟡 Мелкие фиксы

### Динамический год в футере
**Файл:** `components/Footer.tsx`, строка ~417

```tsx
// Было:
© 2025

// Стало:
© {new Date().getFullYear()}
```

### Контраст pricing-карточек
**Файл:** `components/PricingSection.tsx`, строка ~222

Карточки `#1A1814` на фоне `#0E0D0A` — разница слишком маленькая.
```tsx
// Было:
background: '#1A1814',

// Стало:
background: '#201E18',
border: '1px solid rgba(255,255,255,0.06)',
```

---

## 6. 🟡 Реальные проекты (ты сам)

Замени содержимое `/public/projects/` на реальные работы.  
Структура `config.json` описана в `CLAUDE.md`.

Рекомендуемые параметры для разнообразной галереи:
```
Проект 1: size: 'lg',   align: 'left'
Проект 2: size: 'md',   align: 'right'
Проект 3: size: 'full', align: 'left'
Проект 4: size: 'sm',   align: 'right'
Проект 5: size: 'md',   align: 'left'
...и т.д. — чередуй размеры
```

---

## Порядок реализации

| # | Задача | Файл | Оценка |
|---|--------|------|--------|
| 1 | `ManifestoSection` — компонент + подключение | новый + page.tsx | ~2ч |
| 2 | `Header` — навигация + ThemeToggle | новый + layout.tsx | ~1.5ч |
| 3 | Счётчик + кнопка «Все работы» | MoreWork.tsx | ~30мин |
| 4 | `TestimonialsSection` — компонент + подключение | новый + page.tsx | ~1.5ч |
| 5 | Мелкие фиксы (год, контраст карточек) | Footer.tsx, PricingSection.tsx | ~10мин |
| 6 | Реальные проекты | /public/projects/ | сам |

**Итого: ~5.5–6 часов для пунктов 1–5**

---

## Итоговая структура страницы после доработок

```
[Header — фиксированный, появляется на скролле]

Hero
ManifestoSection    ← НОВОЕ (о себе)
GalleryWithModal    ← + счётчик, + кнопка «Все работы»
AboutSection        ← оставить (badge + категории)
PricingSection
TestimonialsSection ← НОВОЕ (отзывы)
Footer
StickyActions
```
