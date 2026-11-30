import type Lenis from 'lenis';

let instance: Lenis | null = null;
let scrollLocks = 0;
let previousOverflow = '';

export function setLenisInstance(lenis: Lenis | null) {
  instance = lenis;
  if (scrollLocks > 0) instance?.stop();
}

export function rewindToSection(section: HTMLElement) {
  if (!instance || scrollLocks > 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const position = section.getBoundingClientRect().top + window.scrollY - margin;
  const destination = Math.max(0, Math.min(position, document.documentElement.scrollHeight - innerHeight));
  if (Math.abs(destination - window.scrollY) < 48) return false;

  instance.scrollTo(destination, {
    duration: 1,
    easing: t => t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2,
  });
  return true;
}

export function lockPageScroll() {
  const root = document.documentElement;
  if (scrollLocks === 0) {
    previousOverflow = root.style.overflow;
    instance?.stop();
    root.style.overflow = 'hidden';
  }
  scrollLocks += 1;

  return () => {
    scrollLocks -= 1;
    if (scrollLocks === 0) {
      root.style.overflow = previousOverflow;
      instance?.start();
    }
  };
}
