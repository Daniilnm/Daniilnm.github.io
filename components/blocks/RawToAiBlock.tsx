'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { RawToAiResult } from '@/types/project';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  mode?: 'xray' | 'campaign';
  title?: string;
  raw: string;
  rawLabel?: string;
  results: RawToAiResult[];
  caption?: string;
}

export default function RawToAiBlock({
  slug,
  mode = 'xray',
  title,
  raw,
  rawLabel = 'Сырой исходник',
  results,
  caption,
}: Props) {
  const [resultIdx, setResultIdx] = useState(0);
  const [holdingRaw, setHoldingRaw] = useState(false);
  const [pinnedRaw, setPinnedRaw] = useState(false);

  const rawOverlayRef = useRef<HTMLDivElement>(null);
  const resultImgRef = useRef<HTMLImageElement>(null);

  const current = results[resultIdx] ?? results[0];
  const isRevealing = holdingRaw || pinnedRaw;

  useEffect(() => {
    if (mode !== 'xray' || !rawOverlayRef.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      rawOverlayRef.current.style.clipPath = isRevealing ? 'inset(0% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)';
      return;
    }
    gsap.to(rawOverlayRef.current, {
      clipPath: isRevealing ? 'inset(0% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)',
      duration: 0.42,
      ease: 'power3.out',
    });
  }, [isRevealing, mode]);

  useEffect(() => {
    if (!resultImgRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      resultImgRef.current,
      { opacity: 0.35, scale: 0.985 },
      { opacity: 1, scale: 1, duration: 0.35, ease: 'power3.out' },
    );
  }, [resultIdx]);

  if (!results?.length) return null;

  if (mode === 'campaign') {
    return (
      <div className="showcase-block">
        <div className="showcase-surface">
          <div className="showcase-head">
            <span className="showcase-eyebrow">[ {title ?? '1 исходник → серия сцен'} ]</span>
            <div className="brief-chips">
              {results.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  className="brief-chip"
                  data-active={i === resultIdx ? 'true' : 'false'}
                  onClick={() => setResultIdx(i)}
                >
                  {String(i + 1).padStart(2, '0')} · {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="r2a-campaign">
            <div className="r2a-campaign__col">
              <div className="r2a-campaign__meta">
                <span className="r2a-tag">RAW / INPUT</span>
                <span className="r2a-sub">{rawLabel}</span>
              </div>
              <div className="r2a-frame r2a-frame--raw">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolveSrc(slug, raw)} alt={rawLabel} loading="lazy" decoding="async" />
              </div>
            </div>

            <div className="r2a-campaign__arrow" aria-hidden="true">→</div>

            <div className="r2a-campaign__col">
              <div className="r2a-campaign__meta">
                <span className="r2a-tag r2a-tag--accent">{current.tag ?? 'AI OUTPUT'}</span>
                <span className="r2a-sub r2a-sub--bright">{current.label}</span>
              </div>
              <div className="r2a-frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img ref={resultImgRef} src={resolveSrc(slug, current.src)} alt={current.label} />
              </div>
              {current.note && <p className="r2a-note">{current.note}</p>}
            </div>
          </div>
        </div>

        {caption && <p className="project-block__caption">{caption}</p>}
      </div>
    );
  }

  return (
    <div className="showcase-block">
      <div className="showcase-surface r2a-xray">
        <div
          className="r2a-xray__stage"
          onPointerDown={() => setHoldingRaw(true)}
          onPointerUp={() => setHoldingRaw(false)}
          onPointerLeave={() => setHoldingRaw(false)}
          onPointerCancel={() => setHoldingRaw(false)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={resultImgRef}
            src={resolveSrc(slug, current.src)}
            alt={current.label}
            draggable={false}
            className="r2a-xray__img"
          />

          <div ref={rawOverlayRef} className="r2a-xray__overlay">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={resolveSrc(slug, raw)} alt={rawLabel} draggable={false} className="r2a-xray__img" />
            <span className="r2a-pill r2a-pill--raw">RAW · {rawLabel}</span>
          </div>

          {!isRevealing && (
            <span className="r2a-pill r2a-pill--ai">{current.tag ?? 'AI CAMPAIGN'}</span>
          )}

          <button
            type="button"
            className="r2a-polaroid"
            data-active={pinnedRaw ? 'true' : 'false'}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setPinnedRaw(v => !v);
            }}
            aria-label="Переключить исходник"
          >
            <span className="r2a-polaroid__pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveSrc(slug, raw)} alt="" draggable={false} />
            </span>
            <span className="r2a-polaroid__label">{pinnedRaw ? 'RAW ON' : 'RAW'}</span>
          </button>
        </div>

        <div className="r2a-xray__panel">
          <span className="showcase-eyebrow">[ {title ?? 'Исходник → ИИ-кампейн'} ]</span>
          <h4 className="showcase-title">{current.label}</h4>
          {current.note && <p className="showcase-body">{current.note}</p>}

          {results.length > 1 && (
            <div className="r2a-stages">
              <span className="r2a-stages__label">Этапы трансформации</span>
              <div className="brief-chips">
                {results.map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    className="brief-chip"
                    data-active={!pinnedRaw && i === resultIdx ? 'true' : 'false'}
                    onClick={() => {
                      setPinnedRaw(false);
                      setResultIdx(i);
                    }}
                  >
                    {String(i + 1).padStart(2, '0')} · {r.tag ?? r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="r2a-actions">
            <button
              type="button"
              className={`portfolio-action${pinnedRaw ? ' portfolio-action--primary' : ''}`}
              onClick={() => setPinnedRaw(v => !v)}
            >
              <span>{pinnedRaw ? '← Вернуть ИИ-кадр' : 'Сравнить с исходником'}</span>
              <span className="portfolio-action__icon" aria-hidden="true">{pinnedRaw ? '↺' : '⇄'}</span>
            </button>
            <span className="r2a-actions__hint">или зажми фото</span>
          </div>
        </div>
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
