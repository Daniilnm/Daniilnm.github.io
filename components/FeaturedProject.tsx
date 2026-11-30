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
    if (event.pointerType !== 'mouse' ||
        !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    button.style.setProperty('--project-x', `${((event.clientX - rect.left) / rect.width - 0.5) * -19}px`);
    button.style.setProperty('--project-y', `${((event.clientY - rect.top) / rect.height - 0.5) * -15}px`);
  }

  function resetPointer(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.style.removeProperty('--project-x');
    event.currentTarget.style.removeProperty('--project-y');
  }

  return (
    <button
      type="button"
      className={`portfolio-project${cover ? ' portfolio-project--cover' : ''}`}
      data-featured-project={project.slug}
      aria-haspopup="dialog"
      onPointerMove={followPointer}
      onPointerLeave={resetPointer}
      onClick={event => onOpen(project, event.currentTarget)}
    >
      <span className="portfolio-project__media" style={{ backgroundColor: project.coverColor }}>
        {project.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/projects/${project.slug}/${project.coverImage}`} alt=""
            loading={cover ? 'eager' : 'lazy'} fetchPriority={cover ? 'high' : undefined}
          />
        )}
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
