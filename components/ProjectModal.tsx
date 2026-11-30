'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { Project } from '@/types/project';
import BlockRenderer from './BlockRenderer';
import ProjectModalFooter from './ProjectModalFooter';
import { lockPageScroll } from '@/lib/lenis';

interface Props {
  project: Project | null;
  onClose: () => void;
}

export default function ProjectModal({ project, onClose }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef    = useRef<HTMLDivElement>(null);
  const contentRef  = useRef<HTMLDivElement>(null);
  const closeRef    = useRef<HTMLButtonElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const closingRef  = useRef(false);

  useEffect(() => {
    if (!project || !backdropRef.current || !panelRef.current || !contentRef.current) return;

    closingRef.current = false;
    const unlockScroll = lockPageScroll();

    const backdrop = backdropRef.current;
    const panel    = panelRef.current;
    const content  = contentRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    content.scrollTop = 0;
    closeRef.current?.focus({ preventScroll: true });

    const els = content.querySelectorAll<HTMLElement>(
      '.project-modal__header > *, .project-blocks > *'
    );

    if (reduced) {
      gsap.set(backdrop, { opacity: 1 });
      gsap.set(panel, { opacity: 1, y: 0 });
    } else if (window.matchMedia('(hover: none)').matches) {
      timelineRef.current = gsap.timeline()
        .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0)
        .fromTo(panel, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.26, ease: 'power3.out' }, 0);
    } else {
      timelineRef.current = gsap.timeline()
        .fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0)
        .fromTo(panel, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out' }, 0)
        .fromTo(els, { opacity: 0, y: 14 }, {
          opacity: 1,
          y: 0,
          duration: 0.32,
          ease: 'power2.out',
          stagger: 0.035,
        }, 0.05);
    }

    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        handleClose();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex="0"]'
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      timelineRef.current?.kill();
      unlockScroll();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  function handleClose() {
    if (closingRef.current || !panelRef.current || !backdropRef.current) return;
    closingRef.current = true;
    timelineRef.current?.kill();

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose();
      return;
    }

    const backdrop = backdropRef.current;
    const panel    = panelRef.current;

    timelineRef.current = gsap.timeline({ onComplete: onClose })
      .to(panel, { y: 24, opacity: 0, duration: 0.22, ease: 'power2.in' }, 0)
      .to(backdrop, { opacity: 0, duration: 0.22 }, 0);
  }

  if (!project) return null;

  return createPortal(
    <>
      <div
        ref={backdropRef}
        className="portfolio-modal-backdrop"
        onClick={handleClose}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        className="project-modal"
      >
        <div className="project-modal__topbar">
          <span className="project-modal__meta">
            {project.category}{project.year ? ` · ${project.year}` : ''}
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={handleClose}
            className="portfolio-modal-close"
            aria-label="Закрыть кейс"
          >
            <span className="portfolio-modal-close__label" aria-hidden="true">Закрыть</span>
            <span className="portfolio-modal-close__mark" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
          </button>
        </div>

        <div
          ref={contentRef}
          data-lenis-prevent
          className="project-modal__scroll"
        >
          <div className="project-modal__inner">
            <div className="project-modal__header">
              <h2 id="project-title" className="project-modal__title">
                {project.title}
              </h2>
              {project.description && (
                <p className="project-modal__description">
                  {project.description}
                </p>
              )}
            </div>

            <BlockRenderer blocks={project.content} slug={project.slug} />
            <ProjectModalFooter />
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}
