'use client';

import { useEffect, useRef, useState, type PointerEvent, type UIEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Project } from '@/types/project';
import FoilSticker, { PROJECT_STICKER_MAP, type StickerKind } from './FoilSticker';
import FeaturedProject from './FeaturedProject';

const ARCHIVE_STICKERS: Record<string, string> = {
  kuvalda: 'kuvalda.webp',
  'hang-tag': 'hang-tag.webp',
  cherdak: 'cherdak.webp',
  shchepotka: 'shchepotka.webp',
};

const FALLBACK_FEATURED_STICKERS: StickerKind[] = ['swallow', 'spark'];

interface Props {
  featured: Project[];
  archive: Project[];
  projectCount: number;
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}

export default function MoreWork({ featured, archive, projectCount, onOpen }: Props) {
  const countRef = useRef<HTMLSpanElement>(null);
  const previewRef = useRef<HTMLSpanElement>(null);
  const previewImage = useRef<HTMLImageElement>(null);
  const previewTitle = useRef<HTMLSpanElement>(null);
  const previewReveal = useRef<Animation | null>(null);
  const archiveTrackRef = useRef<HTMLUListElement>(null);
  const [archiveSlide, setArchiveSlide] = useState(0);
  const firstPreview = archive.find(project => project.coverImage);
  const count = projectCount;

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const counter = countRef.current;
    if (!counter) return;

    const motion = gsap.matchMedia();
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const dial = { turn: 0 };
      const final = String(count).padStart(2, '0');
      const spin = gsap.to(dial, {
        turn: 18,
        ease: 'power2.out',
        duration: 0.85,
        scrollTrigger: { trigger: counter, start: 'top 94%', once: true },
        onUpdate() {
          const tick = Math.floor(dial.turn);
          counter.textContent = tick >= 17 ? final : String((tick * 7 + 2) % (count + 5)).padStart(2, '0');
        },
      });
      return () => {
        spin.kill();
        counter.textContent = final;
      };
    });
    return () => motion.revert();
  }, [count]);

  useEffect(() => () => previewReveal.current?.cancel(), []);

  function previewArchive(event: PointerEvent<HTMLButtonElement>, project: Project) {
    const preview = previewRef.current;
    const image = previewImage.current;
    const title = previewTitle.current;
    if (!preview || !image || !title || !project.coverImage || event.pointerType !== 'mouse' ||
        !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const row = event.currentTarget;
    const bounds = row.getBoundingClientRect();
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    row.style.setProperty('--preview-y', `${y * 16}px`);

    const enter = preview.dataset.project !== project.slug || preview.dataset.active !== 'true';
    const width = preview.offsetWidth;
    const height = preview.offsetHeight;
    const x = event.clientX + width + 34 > window.innerWidth ? event.clientX - width - 20 : event.clientX + 20;
    const top = Math.max(12, Math.min(window.innerHeight - height - 12, event.clientY - height * 0.5));
    preview.style.translate = `${Math.max(12, x)}px ${top}px`;

    if (enter) {
      const fromTop = y < 0;
      preview.dataset.project = project.slug;
      preview.dataset.entry = fromTop ? 'top' : 'bottom';
      preview.style.setProperty('--preview-paper', project.coverColor);
      const src = `/projects/${project.slug}/${project.coverImage}`;
      if (image.getAttribute('src') !== src) image.src = src;
      title.textContent = project.title;
      previewReveal.current?.cancel();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        previewReveal.current = image.animate([
          { clipPath: fromTop ? 'inset(0 0 100% 0)' : 'inset(100% 0 0 0)',
            translate: fromTop ? '0 -11%' : '0 11%' },
          { clipPath: 'inset(0)', translate: '0' },
        ], { duration: 410, easing: 'cubic-bezier(.22,.72,.25,1)' });
      }
    }
    preview.dataset.active = 'true';
  }

  function clearPreview(row: HTMLButtonElement) {
    row.style.removeProperty('--preview-y');
    if (previewRef.current) previewRef.current.dataset.active = 'false';
  }

  function syncArchiveSlide(event: UIEvent<HTMLUListElement>) {
    const track = event.currentTarget;
    if (track.scrollWidth <= track.clientWidth) return;
    const width = track.firstElementChild?.getBoundingClientRect().width ?? 0;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    if (width > 0) {
      const index = Math.round(track.scrollLeft / (width + gap));
      setArchiveSlide(Math.min(archive.length - 1, Math.max(0, index)));
    }
  }

  function showArchiveSlide(index: number) {
    const track = archiveTrackRef.current;
    const item = track?.children[index];
    if (!track || !(item instanceof HTMLElement)) return;
    const padding = parseFloat(getComputedStyle(track).paddingInlineStart) || 0;
    track.scrollTo({
      left: item.offsetLeft - padding,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  if (!featured.length && !archive.length) return null;

  return (
    <section id="works" className="portfolio-works" aria-labelledby="works-title">
      <div className="portfolio-works__heading">
        <h2 id="works-title">{featured.length ? 'Избранные работы' : 'Работы'}</h2>
        {archive.length > 0 && featured.length > 0 && (
          <a href="#archive">
            Все проекты
            <span className="portfolio-works__count" aria-hidden="true">(<span ref={countRef}>{String(count).padStart(2, '0')}</span>)</span>
            <span aria-hidden="true">↓</span>
          </a>
        )}
      </div>

      {featured.length > 0 && (
        <div className="portfolio-works__spread">
          {featured.map((project, index) => {
            const stickerKind = PROJECT_STICKER_MAP[project.slug] ?? FALLBACK_FEATURED_STICKERS[index];
            const stickerClass = index === 0 ? 'portfolio-works__swallow' : 'portfolio-works__spark';
            return (
              <div className="portfolio-works__feature" key={project.slug}>
                <FeaturedProject project={project} onOpen={onOpen} />
                {stickerKind && index < 2 && <FoilSticker kind={stickerKind} className={stickerClass} />}
              </div>
            );
          })}
        </div>
      )}

      {archive.length > 0 && (
        <section id="archive" className="portfolio-archive" aria-labelledby="archive-title">
          <h2 id="archive-title">Остальные работы</h2>
          <ul id="archive-track" className="portfolio-archive__track" ref={archiveTrackRef}
            onScroll={syncArchiveSlide} data-lenis-prevent-horizontal
          >
            {archive.map(project => (
              <li key={project.slug}>
                <button
                  type="button"
                  className="portfolio-archive__row"
                  data-archive-project={project.slug}
                  aria-haspopup="dialog"
                  onPointerEnter={event => previewArchive(event, project)}
                  onPointerMove={event => previewArchive(event, project)}
                  onPointerLeave={event => clearPreview(event.currentTarget)}
                  onClick={event => {
                    clearPreview(event.currentTarget);
                    onOpen(project, event.currentTarget);
                  }}
                >
                  <span className="portfolio-archive__art">
                    <span className="portfolio-archive__thumb" style={{ backgroundColor: project.coverColor }}>
                      {project.coverImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/projects/${project.slug}/${project.coverImage}`} alt="" loading="lazy" decoding="async" />
                      )}
                    </span>
                    {ARCHIVE_STICKERS[project.slug] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="portfolio-archive__sticker" src={`/stickers/series/${ARCHIVE_STICKERS[project.slug]}`} alt="" width="84" height="84" loading="lazy" />
                    )}
                  </span>
                  <span className="portfolio-archive__title">{project.title}</span>
                  <span className="portfolio-archive__category">{project.category}</span>
                  <span className="portfolio-project__arrow" aria-hidden="true">↗</span>
                </button>
              </li>
            ))}
          </ul>
          {archive.length > 1 && <div className="portfolio-archive__controls">
            <span aria-live="polite" aria-atomic="true">
              {String(archiveSlide + 1).padStart(2, '0')} <span aria-hidden="true">/</span> {String(archive.length).padStart(2, '0')}
            </span>
            <button type="button" className="portfolio-action" aria-controls="archive-track" aria-label="Предыдущая работа"
              disabled={archiveSlide === 0} onClick={() => showArchiveSlide(archiveSlide - 1)}>←</button>
            <button type="button" className="portfolio-action" aria-controls="archive-track" aria-label="Следующая работа"
              disabled={archiveSlide === archive.length - 1} onClick={() => showArchiveSlide(archiveSlide + 1)}>→</button>
          </div>}
        </section>
      )}
      {firstPreview && <span className="portfolio-archive__preview" ref={previewRef} aria-hidden="true">
        <span className="portfolio-archive__preview-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={previewImage} src={`/projects/${firstPreview.slug}/${firstPreview.coverImage}`} alt="" loading="lazy" />
        </span>
        <span className="portfolio-archive__preview-caption"><span ref={previewTitle} /> <span>↗</span></span>
      </span>}
    </section>
  );
}
