'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CardWallItem } from '@/types/project';

function resolveSrc(slug: string, src: string) {
  return src.startsWith('http') || src.startsWith('/') ? src : '/projects/' + slug + '/' + src;
}

interface Props {
  slug: string;
  title?: string;
  items: CardWallItem[];
  caption?: string;
}

export default function CardWallBlock({ slug, title, items, caption }: Props) {
  const groups = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    items.forEach(item => {
      if (!seen.has(item.group)) {
        seen.add(item.group);
        list.push(item.group);
      }
    });
    return list;
  }, [items]);

  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [inspectIdx, setInspectIdx] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const visible = useMemo(
    () => (activeGroup === 'all' ? items : items.filter(it => it.group === activeGroup)),
    [items, activeGroup],
  );

  useEffect(() => {
    setInspectIdx(null);
    if (!gridRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = gridRef.current.querySelectorAll('.card-wall__card');
    if (!cards.length) return;
    gsap.fromTo(
      cards,
      { opacity: 0.25, y: 12 },
      { opacity: 1, y: 0, duration: 0.32, stagger: 0.03, ease: 'power3.out' },
    );
  }, [activeGroup]);

  useEffect(() => {
    if (inspectIdx === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setInspectIdx(null);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setInspectIdx(i => (i === null ? null : (i + 1) % visible.length));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setInspectIdx(i => (i === null ? null : (i - 1 + visible.length) % visible.length));
      }
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [inspectIdx, visible.length]);

  if (!items?.length) return null;

  const inspected = inspectIdx !== null ? visible[inspectIdx] : null;

  return (
    <div className="showcase-block">
      <div className="showcase-surface card-wall">
        <div className="showcase-head">
          <span className="showcase-eyebrow">[ {title ?? 'Витрина серий и брендов'} ]</span>
          {groups.length > 1 && (
            <div className="brief-chips" role="tablist" aria-label="Фильтр серий карточек">
              <button
                type="button"
                role="tab"
                aria-selected={activeGroup === 'all'}
                className="brief-chip"
                data-active={activeGroup === 'all' ? 'true' : 'false'}
                onClick={() => setActiveGroup('all')}
              >
                Все · {items.length}
              </button>
              {groups.map(group => {
                const count = items.filter(it => it.group === group).length;
                return (
                  <button
                    key={group}
                    type="button"
                    role="tab"
                    aria-selected={activeGroup === group}
                    className="brief-chip"
                    data-active={activeGroup === group ? 'true' : 'false'}
                    onClick={() => setActiveGroup(group)}
                  >
                    {group} · {count}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div ref={gridRef} className="card-wall__grid">
          {visible.map((item, idx) => (
            <button
              key={`${item.src}-${idx}`}
              type="button"
              className="card-wall__card"
              onClick={() => setInspectIdx(idx)}
              aria-label={`Открыть карточку ${item.title}`}
            >
              <span className="card-wall__frame">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveSrc(slug, item.src)}
                  alt={`${item.brand} — ${item.title}`}
                  loading="lazy"
                  decoding="async"
                />
                <span className="card-wall__zoom" aria-hidden="true">↗</span>
              </span>
              <span className="card-wall__meta">
                <span className="card-wall__brand">{item.brand}</span>
                <span className="card-wall__title">{item.title}</span>
              </span>
            </button>
          ))}
        </div>

        {inspected && inspectIdx !== null && (
          <div className="card-wall__inspector" role="region" aria-label="Просмотр карточки">
            <div className="card-wall__inspector-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolveSrc(slug, inspected.src)} alt={`${inspected.brand} — ${inspected.title}`} />
            </div>
            <div className="card-wall__inspector-body">
              <span className="showcase-eyebrow">
                [ {inspected.group.startsWith(inspected.brand) ? inspected.group : `${inspected.brand} · ${inspected.group}`} ]
              </span>
              <h4 className="showcase-title">{inspected.title}</h4>
              {inspected.note && <p className="showcase-body">{inspected.note}</p>}
              <div className="card-wall__inspector-actions">
                <div className="contact-sheet__nav">
                  <span className="contact-sheet__counter">
                    {String(inspectIdx + 1).padStart(2, '0')} / {String(visible.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    className="showcase-icon-btn"
                    onClick={() => setInspectIdx((inspectIdx - 1 + visible.length) % visible.length)}
                    aria-label="Предыдущая карточка"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    className="showcase-icon-btn showcase-icon-btn--accent"
                    onClick={() => setInspectIdx((inspectIdx + 1) % visible.length)}
                    aria-label="Следующая карточка"
                  >
                    →
                  </button>
                </div>
                <button
                  type="button"
                  className="brief-chip"
                  onClick={() => setInspectIdx(null)}
                >
                  Свернуть ✕
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {caption && <p className="project-block__caption">{caption}</p>}
    </div>
  );
}
