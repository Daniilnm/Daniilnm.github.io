'use client';

import { useEffect, useRef } from 'react';

export default function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = ref.current;
    if (!cursor) return;
    const root = document.documentElement;
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)');

    function hide() {
      delete root.dataset.customCursor;
    }

    function follow(event: PointerEvent) {
      if (!mouse.matches || event.pointerType !== 'mouse' || !(event.target instanceof Element)) {
        hide();
        return;
      }
      ref.current?.style.setProperty('translate', `${event.clientX}px ${event.clientY}px`);

      if (event.target.closest('input, textarea, select, [contenteditable="true"]')) {
        root.dataset.customCursor = 'text';
      } else if (event.target.closest('[data-foil-sticker]')) {
        root.dataset.customCursor = 'grab';
      } else if (event.target.closest('a, button, [role="button"]')) {
        root.dataset.customCursor = 'action';
      } else {
        root.dataset.customCursor = 'visible';
      }
    }

    document.addEventListener('pointermove', follow, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    mouse.addEventListener('change', hide);
    return () => {
      hide();
      document.removeEventListener('pointermove', follow);
      document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide);
      mouse.removeEventListener('change', hide);
    };
  }, []);

  return <div className="portfolio-cursor" ref={ref} aria-hidden="true" />;
}
