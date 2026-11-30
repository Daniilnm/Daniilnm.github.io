'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BriefModal from './BriefModal';
import { SITE_CONFIG } from '@/lib/siteConfig';
import type { BriefOpenDetail, ServiceId } from '@/lib/briefConfig';

const WORDS = ['ДАВАЙ', 'РАБОТАТЬ'];
const GLYPHS = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЫЭЮЯ';
const SCRAMBLE_BEATS = [0, 0.06, 0.13, 0.22, 0.34, 0.49, 0.68];

export default function Footer() {
  const [briefOpen, setBriefOpen] = useState(false);
  const [initialService, setInitialService] = useState<ServiceId | null>(null);
  const [initialDetails, setInitialDetails] = useState<Record<string, string | string[]>>({});
  const briefTrigger = useRef<HTMLElement | null>(null);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function showBrief(event: Event) {
      const raw = event instanceof CustomEvent ? event.detail : null;
      if (raw instanceof HTMLElement) {
        briefTrigger.current = raw;
        setInitialService(null);
        setInitialDetails({});
      } else if (raw && typeof raw === 'object') {
        const detail = raw as BriefOpenDetail;
        briefTrigger.current = detail.trigger instanceof HTMLElement ? detail.trigger : null;
        setInitialService(detail.service ?? null);
        setInitialDetails(detail.presetDetails ?? {});
      } else {
        briefTrigger.current = null;
        setInitialService(null);
        setInitialDetails({});
      }
      setBriefOpen(true);
    }
    window.addEventListener('openBrief', showBrief);
    return () => window.removeEventListener('openBrief', showBrief);
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const footer = footerRef.current;
    if (!footer) return;
    const title = footer.querySelector('.portfolio-contact__title-button');
    const letters = footer.querySelectorAll<HTMLElement>('[data-contact-letter]');
    const links = footer.querySelectorAll('.portfolio-contact__actions, .portfolio-contact__details');
    const motion = gsap.matchMedia();

    motion.add({ motion: '(prefers-reduced-motion: no-preference)', touch: '(hover: none)' }, context => {
      if (!context.conditions?.motion) return;
      const touch = context.conditions.touch;
      const dial = gsap.timeline({
        scrollTrigger: { trigger: title, start: 'top 87%', once: true },
      });
      if (touch) dial.timeScale(2.4);

      letters.forEach((letter, index) => {
        const original = letter.dataset.contactLetter ?? '';
        const start = index * 0.062;
        SCRAMBLE_BEATS.forEach((beat, tick) => {
          dial.call(() => {
            const glyph = GLYPHS[(index * 11 + tick * 7) % GLYPHS.length];
            letter.textContent = original === original.toLowerCase() ? glyph.toLowerCase() : glyph;
          }, [], start + beat);
        });
        dial.call(() => { letter.textContent = original; }, [], start + 0.89);
        dial.fromTo(letter, { color: 'var(--contact-accent)' }, {
          color: () => getComputedStyle(footer).color,
          duration: 0.26, immediateRender: false, clearProps: 'color',
        }, start + 0.89);
      });

      if (!touch) {
        gsap.from(links, {
          y: 16, opacity: 0.55, duration: 0.52, stagger: 0.12,
          ease: 'power2.out', immediateRender: false,
          scrollTrigger: { trigger: links[0], start: 'top 96%', once: true },
        });
      }

      return () => {
        letters.forEach(letter => { letter.textContent = letter.dataset.contactLetter ?? ''; });
      };
    });

    motion.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      const email = footer.querySelector<HTMLAnchorElement>('.portfolio-contact__email');
      const label = email?.firstElementChild;
      if (!email || !label) return;
      const x = gsap.quickTo(label, 'x', { duration: 0.28, ease: 'power2.out' });
      const y = gsap.quickTo(label, 'y', { duration: 0.28, ease: 'power2.out' });

      function follow(event: PointerEvent) {
        if (!email) return;
        const rect = email.getBoundingClientRect();
        x((event.clientX - rect.left - rect.width / 2) * 0.1);
        y((event.clientY - rect.top - rect.height / 2) * 0.2);
      }

      function reset() { x(0); y(0); }

      email.addEventListener('pointermove', follow);
      email.addEventListener('pointerleave', reset);
      return () => {
        email.removeEventListener('pointermove', follow);
        email.removeEventListener('pointerleave', reset);
      };
    });
    return () => motion.revert();
  }, []);

  function closeBrief() {
    setBriefOpen(false);
    requestAnimationFrame(() => briefTrigger.current?.focus({ preventScroll: true }));
  }

  function openBrief(trigger: HTMLButtonElement) {
    briefTrigger.current = trigger;
    setInitialService(null);
    setInitialDetails({});
    setBriefOpen(true);
  }

  return (
    <>
      <footer id="contact" className="portfolio-contact" aria-labelledby="contact-title" ref={footerRef}>
        <div className="portfolio-contact__inner">
          <p className="portfolio-contact__label">Контакты</p>
          <div className="portfolio-contact__lead">
            <h2 id="contact-title" className="sr-only">Давай работать</h2>
            <button type="button" className="portfolio-contact__title-button" aria-haspopup="dialog"
              aria-label="Давай работать. Заполнить бриф" onClick={event => openBrief(event.currentTarget)}
            >
              {WORDS.map(word => (
                <span className="portfolio-contact__word" aria-hidden="true" key={word}>
                  {Array.from(word, (letter, position) => (
                    <span className="portfolio-contact__letter" key={position}>
                      <span className="portfolio-contact__sizer">{letter}</span>
                      <span data-contact-letter={letter}>{letter}</span>
                    </span>
                  ))}
                </span>
              ))}
              <span className="portfolio-contact__arrow" aria-hidden="true">↗</span>
            </button>
          </div>
          <div className="portfolio-contact__actions">
            <a
              className="portfolio-contact__telegram portfolio-action portfolio-action--primary"
              href={SITE_CONFIG.telegramUrl}
              target="_blank"
              rel="noreferrer"
            >
              Написать в Telegram <span className="portfolio-action__icon" aria-hidden="true">↗</span>
            </a>
            <button className="portfolio-action" type="button" aria-haspopup="dialog" onClick={event => openBrief(event.currentTarget)}>
              Заполнить бриф <span className="portfolio-action__icon" aria-hidden="true">↗</span>
            </button>
            <a href={`mailto:${SITE_CONFIG.email}`} className="portfolio-contact__email"><span>{SITE_CONFIG.email}</span></a>
          </div>
          <div className="portfolio-contact__details">
            <ul aria-label="Профили и соцсети">
              {SITE_CONFIG.socials.map(social => (
                <li key={social.label}>
                  <a href={social.href} target="_blank" rel="noreferrer">{social.label}</a>
                </li>
              ))}
            </ul>
            <span>© {new Date().getFullYear()} {SITE_CONFIG.name}</span>
          </div>
        </div>
      </footer>
      <BriefModal
        isOpen={briefOpen}
        onClose={closeBrief}
        initialService={initialService}
        initialDetails={initialDetails}
      />
    </>
  );
}
