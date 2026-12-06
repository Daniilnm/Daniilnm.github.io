'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { MpFunnelSlide } from '@/types/project';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  marketplace?: string;
  product?: string;
  slides: MpFunnelSlide[];
  caption?: string;
}

export default function MpFunnelBlock({ slug, marketplace, product, slides, caption }: Props) {
  const [idx, setIdx] = useState(0);
  const cardImgRef = useRef<HTMLImageElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const current = slides[idx] ?? slides[0];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (cardImgRef.current) {
      gsap.fromTo(cardImgRef.current, { opacity: 0.35, x: 16 }, { opacity: 1, x: 0, duration: 0.34, ease: 'power3.out' });
    }
    if (textRef.current) {
      gsap.fromTo(textRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' });
    }
  }, [idx]);

  if (!slides?.length) return null;

  const prev = () => setIdx(i => (i - 1 + slides.length) % slides.length);
  const next = () => setIdx(i => (i + 1) % slides.length);

  return (
    <div className="showcase-block">
      <div className="showcase-surface mp-funnel">
        <div className="mp-funnel__left">
          <div
            className="mp-funnel__card"
            onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(dx) > 36) {
                if (dx < 0) next();
                else prev();
              }
            }}
            onClick={next}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={cardImgRef}
              src={resolveSrc(slug, current.src)}
              alt={current.title ?? `Слайд ${idx + 1}`}
              draggable={false}
            />
            <div className="mp-funnel__bars" aria-hidden="true">
              {slides.map((_, sIdx) => (
                <span key={sIdx} data-done={sIdx <= idx ? 'true' : 'false'} />
              ))}
            </div>
          </div>

          <div className="mp-funnel__controls">
            <span className="mp-funnel__hint">Клик или свайп по карточке</span>
            <div className="contact-sheet__nav">
              <button type="button" className="showcase-icon-btn" onClick={prev} aria-label="Предыдущий слайд">←</button>
              <button type="button" className="showcase-icon-btn showcase-icon-btn--accent" onClick={next} aria-label="Следующий слайд">→</button>
            </div>
          </div>
        </div>

        <div className="mp-funnel__right">
          <div className="showcase-head">
            <span className="showcase-eyebrow">[ {marketplace ?? 'Воронка карточки · 3:4'} ]</span>
            {product && <span className="r2a-sub">{product}</span>}
          </div>

          <div ref={textRef} className="mp-funnel__copy">
            <div className="mp-funnel__num-row">
              <span className="mp-funnel__num">
                {String(idx + 1).padStart(2, '0')}
                <span>/ {String(slides.length).padStart(2, '0')}</span>
              </span>
              {current.tag && <span className="mp-funnel__badge">{current.tag}</span>}
            </div>

            {current.title && <h4 className="showcase-title">{current.title}</h4>}
            {current.note && <p className="showcase-body">{current.note}</p>}
          </div>

          <div
            className="mp-funnel__thumbs"
            style={{ ['--funnel-cols' as string]: Math.min(slides.length, 6) }}
          >
            {slides.map((s, sIdx) => (
              <button
                key={sIdx}
                type="button"
                className="mp-funnel__thumb"
                data-active={sIdx === idx ? 'true' : 'false'}
                onClick={() => setIdx(sIdx)}
                aria-label={`Слайд ${sIdx + 1}`}
              >
                <span className="mp-funnel__thumb-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveSrc(slug, s.src)} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="mp-funnel__thumb-num">{String(sIdx + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
