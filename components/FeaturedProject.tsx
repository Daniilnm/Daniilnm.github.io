'use client';

import type { PointerEvent } from 'react';
import type { Project } from '@/types/project';

interface Props {
  project: Project;
  cover?: boolean;
  onOpen: (project: Project, trigger: HTMLButtonElement) => void;
}

export default function FeaturedProject({ project, cover, onOpen }: Props) {
  function followPointer(event: PointerEvent<HTMLButtonElement>) {
    if (
      event.pointerType !== 'mouse' ||
      !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches
    ) {
      return;
    }
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    button.style.setProperty('--project-x', `${(nx - 0.5) * -19}px`);
    button.style.setProperty('--project-y', `${(ny - 0.5) * -15}px`);

    if (project.coverShowcase?.kind === 'ai-xray') {
      const scanPct = Math.max(12, Math.min(88, (nx / 0.62) * 100));
      button.dataset.scanning = 'true';
      button.style.setProperty('--scan-x', `${scanPct.toFixed(1)}%`);
    }
  }

  function resetPointer(event: PointerEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    button.style.removeProperty('--project-x');
    button.style.removeProperty('--project-y');
    button.style.removeProperty('--scan-x');
    delete button.dataset.scanning;
  }

  const showcase = project.coverShowcase;

  return (
    <button
      type="button"
      className={`portfolio-project${cover ? ' portfolio-project--cover' : ''}${showcase ? ` portfolio-project--${showcase.kind}` : ''}`}
      data-featured-project={project.slug}
      aria-haspopup="dialog"
      onPointerMove={followPointer}
      onPointerLeave={resetPointer}
      onClick={event => onOpen(project, event.currentTarget)}
    >
      <span className="portfolio-project__media" style={{ backgroundColor: project.coverColor }}>
        {showcase?.kind === 'ai-xray' ? (
          <span className="cover-xray" aria-hidden="true">
            <span className="cover-xray__hero">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="cover-xray__img cover-xray__img--ai"
                src={'/projects/' + project.slug + '/' + showcase.ai}
                alt=""
                loading={cover ? 'eager' : 'lazy'}
                decoding="async"
              />
              <span className="cover-xray__raw-layer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  className="cover-xray__img cover-xray__img--raw"
                  src={'/projects/' + project.slug + '/' + showcase.raw}
                  alt=""
                  loading={cover ? 'eager' : 'lazy'}
                  decoding="async"
                />
              </span>
              <span className="cover-xray__beam">
                <span className="cover-xray__knob">RAW ⇄ AI</span>
              </span>
              <span className="cover-xray__chip cover-xray__chip--raw">
                {showcase.rawLabel ?? 'RAW'}
              </span>
              <span className="cover-xray__chip cover-xray__chip--ai">
                {showcase.aiLabel ?? 'AI'}
              </span>
            </span>

            <span className="cover-xray__side">
              <span className="cover-xray__tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={'/projects/' + project.slug + '/' + showcase.sideTop}
                  alt=""
                  loading={cover ? 'eager' : 'lazy'}
                  decoding="async"
                />
                <span className="cover-xray__code">01A</span>
              </span>
              <span className="cover-xray__tile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={'/projects/' + project.slug + '/' + showcase.sideBottom}
                  alt=""
                  loading={cover ? 'eager' : 'lazy'}
                  decoding="async"
                />
                <span className="cover-xray__code">02A</span>
              </span>
            </span>
          </span>
        ) : showcase?.kind === 'mp-wall' ? (
          <span className="cover-wall" aria-hidden="true">
            <span className="cover-wall__stage">
              {showcase.columns.map((col, colIdx) => (
                <span
                  key={colIdx}
                  className={`cover-wall__col cover-wall__col--${colIdx}`}
                >
                  <span className="cover-wall__track">
                    {[...col, ...col].map((img, iIdx) => (
                      <span key={iIdx} className="cover-wall__tile">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={'/projects/' + project.slug + '/' + img}
                          alt=""
                          loading={cover ? 'eager' : 'lazy'}
                          decoding="async"
                        />
                      </span>
                    ))}
                  </span>
                </span>
              ))}
            </span>
            <span className="cover-wall__vignette" />
            {showcase.badge && (
              <span className="cover-wall__badge">{showcase.badge}</span>
            )}
          </span>
        ) : project.coverFrames?.length ? (
          <span className="portfolio-project__fan" style={{ ['--fan-bg' as string]: project.coverColor }}>
            {project.coverFrames.slice(0, 3).map((frame, fIdx, arr) => {
              const slot = arr.length === 1 || fIdx === 1 ? 'center' : fIdx === 0 ? 'left' : 'right';
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={fIdx}
                  className={`portfolio-project__fan-card portfolio-project__fan-card--${slot}`}
                  src={'/projects/' + project.slug + '/' + frame}
                  alt=""
                  loading={cover ? 'eager' : 'lazy'}
                  decoding="async"
                />
              );
            })}
          </span>
        ) : project.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={'/projects/' + project.slug + '/' + project.coverImage}
            alt=""
            loading={cover ? 'eager' : 'lazy'}
            fetchPriority={cover ? 'high' : undefined}
          />
        ) : null}
        <span className="portfolio-project__view portfolio-action" aria-hidden="true">
          Смотреть кейс <span className="portfolio-action__icon">↗</span>
        </span>
      </span>
      <span className="portfolio-project__caption">
        <span>{project.title}</span>
        <span className="portfolio-project__category">{project.category}</span>
        <span className="portfolio-project__arrow" aria-hidden="true">↗</span>
      </span>
    </button>
  );
}
