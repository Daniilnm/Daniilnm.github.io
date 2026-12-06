'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { MpFeedProofItem } from '@/types/project';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  title?: string;
  items: MpFeedProofItem[];
  caption?: string;
}

export default function MpFeedProofBlock({ slug, title, items, caption }: Props) {
  const [idx, setIdx] = useState(0);
  const phoneImgRef = useRef<HTMLImageElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  const current = items[idx] ?? items[0];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (phoneImgRef.current) {
      gsap.fromTo(
        phoneImgRef.current,
        { opacity: 0.35, scale: 0.985 },
        { opacity: 1, scale: 1, duration: 0.34, ease: 'power3.out' },
      );
    }
    if (copyRef.current) {
      gsap.fromTo(
        copyRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' },
      );
    }
  }, [idx]);

  if (!items?.length) return null;

  return (
    <div className="showcase-block">
      <div className="showcase-surface mp-proof">
        <div className="mp-proof__phone-col">
          <div className="mp-proof__device">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={phoneImgRef}
              src={resolveSrc(slug, current.src)}
              alt={`Выдача Wildberries по запросу «${current.query}»`}
              className="mp-proof__screen"
            />
          </div>
        </div>

        <div className="mp-proof__panel">
          <div className="showcase-head">
            <span className="showcase-eyebrow">[ {title ?? 'Тест в реальной выдаче WB'} ]</span>
            {items.length > 1 && (
              <div className="brief-chips">
                {items.map((item, i) => (
                  <button
                    key={i}
                    type="button"
                    className="brief-chip"
                    data-active={i === idx ? 'true' : 'false'}
                    onClick={() => setIdx(i)}
                  >
                    {String(i + 1).padStart(2, '0')} · {item.product}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div ref={copyRef} className="mp-proof__copy">
            <div className="mp-proof__query-pill">
              <span className="mp-proof__query-label">Запрос WB</span>
              <strong>«{current.query}»</strong>
            </div>

            <h4 className="showcase-title">{current.verdict}</h4>

            <ol className="mp-proof__points">
              {current.points.map((pt, pIdx) => (
                <li key={pIdx}>
                  <span className="mp-proof__num" aria-hidden="true">
                    {String(pIdx + 1).padStart(2, '0')}
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
