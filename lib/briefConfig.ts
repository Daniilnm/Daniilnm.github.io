export type ServiceId = 'branding' | 'naming' | 'web' | 'graphic' | 'smm';

export interface BriefOpenDetail {
  trigger?: HTMLElement | null;
  service?: ServiceId;
  presetDetails?: Record<string, string | string[]>;
}

export interface Question {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'chips' | 'radio';
  placeholder?: string;
  options?: string[];
  multi?: boolean;
  required?: boolean;
}

export interface Service {
  id: ServiceId;
  title: string;
  subtitle: string;
  symbol: string;
  questions: Question[];
}

export const SERVICES: Service[] = [
  {
    id: 'branding',
    title: 'Брендинг',
    subtitle: 'Логотип, айдентика, фирстиль',
    symbol: '◈',
    questions: [
      {
        id: 'deliverables',
        label: 'Формат задачи',
        type: 'chips',
        options: ['Логотип', 'Фирменный стиль', 'Брендбук', 'Упаковка', 'Носители / полиграфия', 'Соцсети'],
        multi: true,
        required: true,
      },
      {
        id: 'industry',
        label: 'Сфера / отрасль',
        type: 'text',
        placeholder: 'Например: кофейня, IT-стартап, локальный бренд одежды',
        required: true,
      },
      {
        id: 'audience',
        label: 'Кто ваш клиент?',
        type: 'textarea',
        placeholder: 'Возраст, интересы, ценности — опишите своими словами',
        required: true,
      },
      {
        id: 'mood',
        label: 'Характер бренда',
        type: 'chips',
        options: ['Дерзкий', 'Минималистичный', 'Тёплый', 'Технологичный', 'Премиальный', 'Игривый', 'Строгий'],
        multi: true,
        required: true,
      },
    ],
  },
  {
    id: 'naming',
    title: 'Нейминг',
    subtitle: 'Название, слоган, Роспатент',
    symbol: '✦',
    questions: [
      {
        id: 'industry',
        label: 'Ниша и продукт',
        type: 'text',
        placeholder: 'Что называем? Например: студия выпечки, бренд косметики',
        required: true,
      },
      {
        id: 'language',
        label: 'Язык и звучание',
        type: 'chips',
        options: ['Кириллица', 'Латиница', 'Оба варианта', 'Короткое (1 слово)', 'Неологизм', 'Метафора / образ'],
        multi: true,
        required: true,
      },
      {
        id: 'extras',
        label: 'Что ещё включить',
        type: 'chips',
        options: ['Проверка в Роспатенте', 'Разработка слогана', 'Свободный домен .ru / .com', 'Логотип в связке'],
        multi: true,
        required: false,
      },
      {
        id: 'audience',
        label: 'О продукте и аудитории',
        type: 'textarea',
        placeholder: 'Ценовой сегмент, главная фишка проекта, какие слова точно не использовать',
        required: true,
      },
    ],
  },
  {
    id: 'graphic',
    title: 'Упаковка и графика',
    subtitle: 'Упаковка, постеры, мерч, печать',
    symbol: '◑',
    questions: [
      {
        id: 'format',
        label: 'Что нужно сделать',
        type: 'chips',
        options: ['Упаковка / этикетка', 'Постер / афиша', 'Бирки / мерч', 'Обложка / винил', 'Многостраничник', 'Иллюстрация'],
        multi: true,
        required: true,
      },
      {
        id: 'medium',
        label: 'Где будет использоваться',
        type: 'radio',
        options: ['Печать / производство', 'Digital / маркетплейсы', 'Оба формата'],
        required: true,
      },
      {
        id: 'hasBrand',
        label: 'Есть фирменный стиль?',
        type: 'radio',
        options: ['Да, пришлю гайдлайн', 'Нет, нужен с нуля', 'Есть только логотип'],
        required: true,
      },
      {
        id: 'audience',
        label: 'Контекст и тираж',
        type: 'textarea',
        placeholder: 'Формат носителя, особенности печати или задачи дизайна',
        required: false,
      },
    ],
  },
  {
    id: 'web',
    title: 'Веб-дизайн',
    subtitle: 'Сайты, лендинги, интерфейсы',
    symbol: '▣',
    questions: [
      {
        id: 'siteType',
        label: 'Тип сайта',
        type: 'radio',
        options: ['Лендинг', 'Многостраничник', 'Интернет-магазин', 'Промо / портфолио'],
        required: true,
      },
      {
        id: 'goal',
        label: 'Главная цель',
        type: 'radio',
        options: ['Продажи', 'Заявки / лиды', 'Имидж и презентация', 'Каталог'],
        required: true,
      },
      {
        id: 'style',
        label: 'Визуальный вектор',
        type: 'chips',
        options: ['Минимализм', 'Смелый / редакционный', 'Корпоративный', 'Тёплый / крафтовый', 'Технологичный'],
        multi: false,
        required: true,
      },
      {
        id: 'hasCMS',
        label: 'Верстка и запуск',
        type: 'radio',
        options: ['Только дизайн (Figma)', 'Дизайн + разработка под ключ', 'Обсудим'],
        required: true,
      },
    ],
  },
  {
    id: 'smm',
    title: 'SMM и диджитал',
    subtitle: 'Оформление соцсетей и баннеры',
    symbol: '◎',
    questions: [
      {
        id: 'platforms',
        label: 'Платформы',
        type: 'chips',
        options: ['Telegram', 'Instagram', 'VK', 'YouTube', 'Рекламные посевы'],
        multi: true,
        required: true,
      },
      {
        id: 'contentTypes',
        label: 'Что оформляем',
        type: 'chips',
        options: ['Шаблоны постов', 'Сторис / хайлайтс', 'Карусели', 'Обложки и аватар', 'Рекламные баннеры'],
        multi: true,
        required: true,
      },
      {
        id: 'volume',
        label: 'Формат работы',
        type: 'radio',
        options: ['Разовый SMM-пак (шаблоны)', 'Ведение (8–15 постов/мес)', 'Ведение (15+ постов/мес)'],
        required: true,
      },
      {
        id: 'hasBrand',
        label: 'Есть фирменный стиль?',
        type: 'radio',
        options: ['Да, пришлю', 'Нет, нужен', 'Соберём стиль под соцсети'],
        required: true,
      },
    ],
  },
];

export const SERVICE_LABELS: Record<ServiceId, string> = {
  branding: 'Брендинг / Логотип / Айдентика',
  naming: 'Нейминг и слоган',
  graphic: 'Упаковка и графический дизайн',
  web: 'Веб-дизайн',
  smm: 'SMM и диджитал',
};

export const BUDGETS = [
  '20 000 – 30 000 ₽',
  '30 000 – 50 000 ₽',
  '50 000 – 100 000 ₽',
  '100 000+ ₽',
  'Обсудим',
];

export const TIMELINES = [
  'Срочно (7–10 дней)',
  '2–3 недели',
  '1 месяц+',
  'Не горит',
];
