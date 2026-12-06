'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { ContactSheetItem } from '@/types/project';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  title?: string;
  filmCode?: string;
  items: ContactSheetItem[];
  caption?: string;
}

export default function ContactSheetBlock({ slug, title, filmCode, items, caption }: Props) {
  const initialIdx = Math.max(0, items.findIndex(it => it.pick));
  const [active, setActive] = useState(initialIdx);
  const stageImgRef = useRef<HTMLImageElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);

  const current = items[active] ?? items[0];

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    if (stageImgRef.current) {
      gsap.fromTo(
        stageImgRef.current,
        { opacity: 0.3, scale: 0.98 },
        { opacity: 1, scale: 1, duration: 0.36, ease: 'power3.out' },
      );
    }
    if (metaRef.current) {
      gsap.fromTo(
        metaRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out' },
      );
    }
  }, [active]);

  if (!items?.length) return null;

  const codeOf = (idx: number, item: ContactSheetItem) =>
    item.code ?? `${String(idx + 1).padStart(2, '0')}A`;

  const prev = () => setActive(i => (i - 1 + items.length) % items.length);
  const next = () => setActive(i => (i + 1) % items.length);

  return (
    <div className="showcase-block">
      <div className="contact-sheet">
        <div className="contact-sheet__bar">
          <div className="contact-sheet__bar-left">
            <span className="showcase-eyebrow">[ {title ?? 'Контакт-лист'} ]</span>
            <span className="contact-sheet__roll">{filmCode ?? 'AI-STUDIO ROLL · 35MM DIGITAL'}</span>
          </div>
          <div className="contact-sheet__nav">
            <span className="contact-sheet__counter">
              {String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            <button type="button" className="showcase-icon-btn" onClick={prev} aria-label="Предыдущий кадр">←</button>
            <button type="button" className="showcase-icon-btn" onClick={next} aria-label="Следующий кадр">→</button>
          </div>
        </div>

        <div className="contact-sheet__stage">
          <button
            type="button"
            className="contact-sheet__viewport"
            onClick={next}
            aria-label="Следующий кадр контакт-листа"
          >
            <span className="contact-sheet__code" aria-hidden="true">{codeOf(active, current)}</span>
            {current.pick && <span className="contact-sheet__pick" aria-hidden="true">PICK</span>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={stageImgRef}
              src={resolveSrc(slug, current.src)}
              alt={current.label ?? ''}
              className="contact-sheet__hero-img"
            />
          </button>

          <div ref={metaRef} className="contact-sheet__meta">
            <div className="contact-sheet__meta-head">
              <span className="contact-sheet__big-code">{codeOf(active, current)}</span>
              {current.pick && <span className="contact-sheet__pick-note">· Избранный дубль</span>}
            </div>
            {current.label && <h4 className="contact-sheet__label">{current.label}</h4>}
            {current.meta && <p className="contact-sheet__note">{current.meta}</p>}
            <p className="contact-sheet__hint">Выбери кадр на плёнке ниже или кликни по превью →</p>
          </div>
        </div>

        <div
          className="contact-sheet__strip"
          style={{ ['--cs-cols' as string]: Math.min(items.length, 8) }}
        >
          {items.map((item, idx) => {
            const isActive = idx === active;
            return (
              <button
                key={idx}
                type="button"
                className="contact-sheet__thumb"
                data-active={isActive ? 'true' : 'false'}
                onClick={() => setActive(idx)}
              >
                <span className="contact-sheet__thumb-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveSrc(slug, item.src)} alt={item.label ?? ''} loading="lazy" decoding="async" />
                  {item.pick && <span className="contact-sheet__dot" aria-hidden="true" />}
                </span>
                <span className="contact-sheet__thumb-meta">
                  <span>{codeOf(idx, item)}</span>
                  {item.pick && <span aria-hidden="true">★</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
