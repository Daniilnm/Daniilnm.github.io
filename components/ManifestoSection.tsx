'use client';

import { SITE_CONFIG } from '@/lib/siteConfig';
import type { BriefOpenDetail } from '@/lib/briefConfig';

const PRINCIPLES = [
  {
    num: '01',
    title: 'Форма следует за задачей',
    text: 'Погружаюсь в нишу, конкурентов и контекст носителя — от полки супермаркета до иконки в смартфоне.',
  },
  {
    num: '02',
    title: 'Готовность к производству',
    text: 'Сдаю макеты и гайдлайны так, чтобы типография или верстальщик приняли файлы с первого раза без переделок.',
  },
  {
    num: '03',
    title: 'Прозрачный процесс',
    text: 'Чёткие этапы: мудборд, концепция с презентацией на реальных носителях, согласование и передача всех исходников.',
  },
];

export default function ManifestoSection() {
  return (
    <section id="about" className="portfolio-about" aria-labelledby="about-title">
      <div className="portfolio-about__header">
        <h2 id="about-title">Обо мне</h2>
      </div>
      <div className="portfolio-about__body">
        <p className="portfolio-about__lead">
          Я Даниил Шинкарёв. Разрабатываю айдентику, упаковку и визуальные системы для малого и среднего бизнеса, которые выделяют продукт и работают в реальной жизни.
        </p>

        <dl className="portfolio-about__principles">
          {PRINCIPLES.map(item => (
            <div key={item.num} className="portfolio-about__principle">
              <dt>
                <span className="portfolio-about__num" aria-hidden="true">{item.num}</span>
                {item.title}
              </dt>
              <dd>{item.text}</dd>
            </div>
          ))}
        </dl>

        <div className="portfolio-about__actions">
          <a href={SITE_CONFIG.telegramUrl} target="_blank" rel="noreferrer">
            Обсудить задачу в Telegram <span aria-hidden="true">↗</span>
          </a>
          <button
            type="button"
            className="portfolio-about__brief-link"
            aria-haspopup="dialog"
            onClick={event => {
              const detail: BriefOpenDetail = { trigger: event.currentTarget };
              window.dispatchEvent(new CustomEvent('openBrief', { detail }));
            }}
          >
            Заполнить бриф <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>
    </section>
  );
}
