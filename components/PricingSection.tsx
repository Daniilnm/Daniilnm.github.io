'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { BriefOpenDetail } from '@/lib/briefConfig';

interface PricingCard {
  id: string;
  title: string;
  subtitle: string;
  price: string;
  days: string;
  sticker: string;
  briefPreset: Omit<BriefOpenDetail, 'trigger'>;
  items: string[];
}

const SERVICES: PricingCard[] = [
  {
    id: 'naming',
    title: 'Нейминг',
    subtitle: 'название для бренда',
    price: 'от 20 000 ₽',
    days: '10–14 дней',
    sticker: 'naming.webp',
    briefPreset: {
      service: 'naming',
      presetDetails: { extras: ['Проверка в Роспатенте', 'Разработка слогана'] },
    },
    items: [
      'Анализ ниши, ЦА и конкурентов',
      'Разработка двух вариантов названия',
      'Проверка уникальности в Роспатенте',
      'Разработка слогана',
      'Три бесплатных правки',
      'Ответы на вопросы и сопровождение',
    ],
  },
  {
    id: 'logo',
    title: 'Логотип',
    subtitle: 'главный символ бренда',
    price: 'от 25 000 ₽',
    days: '7–10 дней',
    sticker: 'logo.webp',
    briefPreset: {
      service: 'branding',
      presetDetails: { deliverables: ['Логотип'] },
    },
    items: [
      'Анализ ниши, ЦА и конкурентов',
      'Составление мудборда',
      'Вариант логотипа с презентацией и раскрытой идеей',
      'Подбор фирменных цветов и шрифтов',
      'Три бесплатных правки',
      'Передача файлов: png, svg, ai, eps, pdf',
      'Ответы на вопросы и сопровождение',
    ],
  },
  {
    id: 'brand',
    title: 'Фирменный стиль',
    subtitle: 'визуальный образ бренда',
    price: 'от 50 000 ₽',
    days: '20–30 дней',
    sticker: 'identity.webp',
    briefPreset: {
      service: 'branding',
      presetDetails: { deliverables: ['Логотип', 'Фирменный стиль', 'Носители / полиграфия'] },
    },
    items: [
      'Анализ ниши, ЦА и конкурентов',
      'Составление мудборда',
      'Два варианта логотипа с презентацией',
      'Подбор фирменных цветов и шрифтов',
      'Разработка фирменного паттерна',
      'Три макета полиграфии (визитка и др.)',
      'Три бесплатных правки',
      'Передача файлов: png, svg, ai, eps, pdf',
      'Ответы на вопросы и сопровождение',
    ],
  },
];

function openBrief(event: MouseEvent<HTMLButtonElement>, preset?: Omit<BriefOpenDetail, 'trigger'>) {
  const detail: BriefOpenDetail = {
    trigger: event.currentTarget,
    ...preset,
  };
  window.dispatchEvent(new CustomEvent('openBrief', { detail }));
}

export default function PricingSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    if (!section) return;

    const motion = gsap.matchMedia();
    motion.add('(hover: hover) and (prefers-reduced-motion: no-preference)', () => {
      const heading = section.querySelectorAll('.portfolio-pricing__line > span');
      gsap.from(heading, {
        yPercent: 76,
        opacity: 0.35,
        duration: 0.73,
        stagger: 0.1,
        ease: 'power3.out',
        immediateRender: false,
        scrollTrigger: { trigger: heading[0], start: 'top 91%', once: true },
      });

      section.querySelectorAll('.portfolio-service').forEach(card => {
        gsap.from(card, {
          y: 22,
          opacity: 0.45,
          duration: 0.62,
          ease: 'power3.out',
          immediateRender: false,
          scrollTrigger: { trigger: card, start: 'top 90%', once: true },
        });
      });
    });
    return () => motion.revert();
  }, []);

  return (
    <section id="pricing" className="portfolio-pricing" aria-labelledby="pricing-title" ref={sectionRef}>
      <h2 id="pricing-title" aria-label="Услуги и стоимость">
        <span className="portfolio-pricing__line" aria-hidden="true"><span>Услуги</span></span>
        <span className="portfolio-pricing__line" aria-hidden="true"><span>и стоимость</span></span>
      </h2>

      <div className="portfolio-pricing__grid">
        {SERVICES.map(service => (
          <article className="portfolio-service" key={service.id}>
            <div className="portfolio-service__heading">
              <h3>{service.title}</h3>
              <p className="portfolio-service__subtitle">{service.subtitle}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="portfolio-service__sticker" src={`/stickers/series/${service.sticker}`} alt="" width="74" height="74" loading="lazy" />
            </div>
            <p className="portfolio-service__terms">
              <strong>{service.price}</strong>
              <span>{service.days}</span>
            </p>
            <ul role="list">
              {service.items.map(item => <li key={item}>{item}</li>)}
            </ul>
            <button
              className="portfolio-service__brief portfolio-action"
              type="button"
              aria-haspopup="dialog"
              onClick={event => openBrief(event, service.briefPreset)}
            >
              Заполнить бриф <span className="portfolio-action__icon" aria-hidden="true">↗</span>
            </button>
          </article>
        ))}
      </div>

      <p className="portfolio-pricing__note">
        Упаковка, веб-дизайн, SMM, графика — цена по запросу.{' '}
        <button type="button" aria-haspopup="dialog" onClick={event => openBrief(event)}>
          Напишите — обсудим
        </button>
      </p>
    </section>
  );
}
