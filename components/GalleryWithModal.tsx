'use client';

import { useEffect, useRef, useState } from 'react';
import type { Project } from '@/types/project';
import Hero from './Hero';
import MoreWork from './MoreWork';
import ProjectModal from './ProjectModal';

export default function GalleryWithModal({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState<Project | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const featured = projects.filter(project => project.featured).slice(0, 3);
  const [cover, ...spread] = featured;
  const archive = projects.filter(project => !featured.includes(project));

  useEffect(() => {
    function syncFromUrl() {
      const params = new URLSearchParams(window.location.search);
      const slug = params.get('project');
      if (!slug) {
        setSelected(null);
        return;
      }
      const found = projects.find(p => p.slug === slug);
      if (found) setSelected(found);
    }

    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [projects]);

  function handleOpen(project: Project, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    setSelected(project);
    const url = new URL(window.location.href);
    if (url.searchParams.get('project') !== project.slug) {
      url.searchParams.set('project', project.slug);
      window.history.pushState({ project: project.slug }, '', url.toString());
    }
  }

  function handleClose() {
    setSelected(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has('project')) {
      url.searchParams.delete('project');
      window.history.pushState({}, '', url.pathname + url.search + url.hash);
    }
    requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }

  return (
    <>
      <Hero project={cover} onOpen={handleOpen} />
      <MoreWork featured={spread} archive={archive} projectCount={projects.length} onOpen={handleOpen} />
      <ProjectModal project={selected} onClose={handleClose} />
    </>
  );
}
