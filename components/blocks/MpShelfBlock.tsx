'use client';

import { useState } from 'react';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  title?: string;
  badge?: string;
  hero: string;
  heroLabel?: string;
  neighbors: string[];
  caption?: string;
}

export default function MpShelfBlock({
  slug,
  title = 'В выдаче маркетплейса',
  badge = 'Наш дизайн',
  hero,
  heroLabel,
  neighbors,
  caption,
}: Props) {
  const [spotlight, setSpotlight] = useState(true);

  const slots: Array<{ src: string; isHero: boolean }> = [];
  neighbors.slice(0, 1).forEach(src => slots.push({ src, isHero: false }));
  slots.push({ src: hero, isHero: true });
  neighbors.slice(1, 7).forEach(src => slots.push({ src, isHero: false }));

  return (
    <div className="showcase-block">
      <div className="showcase-surface">
        <div className="showcase-head">
          <span className="showcase-eyebrow">[ {title} ]</span>
          <button
            type="button"
            className="brief-chip"
            data-active={spotlight ? 'true' : 'false'}
            onClick={() => setSpotlight(s => !s)}
          >
            {spotlight ? 'Акцент: вкл · Показать общую ленту' : 'Обычная выдача · Подсветить карточку'}
          </button>
        </div>

        <div className="mp-shelf__grid">
          {slots.map((slot, i) => (
            <div
              key={i}
              className="mp-shelf__item"
              data-hero={slot.isHero ? 'true' : 'false'}
              data-dimmed={spotlight && !slot.isHero ? 'true' : 'false'}
            >
              <div className="mp-shelf__frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolveSrc(slug, slot.src)} alt="" loading="lazy" decoding="async" />
              </div>
              {slot.isHero && <span className="mp-shelf__badge">{badge}</span>}
              <div className="mp-shelf__meta">
                <span>{slot.isHero ? (heroLabel ?? 'Выделяется в ленте') : 'Выдача WB'}</span>
                <span className="mp-shelf__rating">★ 4.9</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
