'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { rewindToSection } from '@/lib/lenis';
import { SITE_CONFIG } from '@/lib/siteConfig';
import type { BriefOpenDetail } from '@/lib/briefConfig';

const SECTIONS = [
  { id: 'top', label: 'Главная' },
  { id: 'works', label: 'Портфолио' },
  { id: 'about', label: 'Обо мне' },
  { id: 'pricing', label: 'Услуги' },
  { id: 'contact', label: 'Контакты' },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const rewindRef = useRef<HTMLDivElement>(null);
  const blurRef = useRef<Animation | null>(null);

  useEffect(() => () => blurRef.current?.cancel(), []);

  useEffect(() => {
    const header = menuRef.current;
    if (!header) return;
    const mobile = window.matchMedia('(max-width: 720px) and (pointer: coarse)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let swipe: { id: number; x: number; y: number } | null = null;
    let docked = header.dataset.docked === 'true';
    let currentSide: 'left' | 'right' = (header.dataset.side as 'left' | 'right') || 'right';
    let moveAnim: Animation | undefined;
    let pulseAnim: Animation | undefined;

    function animateMenuPosition(
      prevDocked: boolean,
      prevSide: 'left' | 'right',
      nextDocked: boolean,
      nextSide: 'left' | 'right',
      initialized: boolean
    ) {
      if (!header) return;
      const fromRect = header.getBoundingClientRect();
      const fromX = fromRect.left;
      const fromY = fromRect.top;

      moveAnim?.cancel();
      pulseAnim?.cancel();

      header.dataset.docked = String(nextDocked);
      header.dataset.side = nextSide;

      if (!initialized || !mobile.matches || reduce.matches) return;

      const toRect = header.getBoundingClientRect();
      const toX = toRect.left;
      const toY = toRect.top;

      const dx = Math.abs(toX - fromX);
      const dy = Math.abs(toY - fromY);
      if (dx < 2 && dy < 2) return;

      // Case 1: Top-Right -> Bottom-Left (route along right edge through bottom-right corner)
      if (!prevDocked && nextDocked && nextSide === 'left' && dy > 24 && dx > 24) {
        moveAnim = header.animate(
          [
            { transform: `translate3d(${fromX}px, ${fromY}px, 0)`, easing: 'cubic-bezier(0.32, 0, 0.24, 1)' },
            { transform: `translate3d(${fromX}px, ${toY}px, 0)`, offset: 0.54, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { transform: `translate3d(${toX}px, ${toY}px, 0)` },
          ],
          { duration: 560, fill: 'none' }
        );
      }
      // Case 2: Bottom-Left -> Top-Right (route along bottom edge to bottom-right corner, then up)
      else if (prevDocked && !nextDocked && prevSide === 'left' && dy > 24 && dx > 24) {
        moveAnim = header.animate(
          [
            { transform: `translate3d(${fromX}px, ${fromY}px, 0)`, easing: 'cubic-bezier(0.32, 0, 0.24, 1)' },
            { transform: `translate3d(${toX}px, ${fromY}px, 0)`, offset: 0.44, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { transform: `translate3d(${toX}px, ${toY}px, 0)` },
          ],
          { duration: 540, fill: 'none' }
        );
      }
      // Case 3: Switching hands along bottom edge (Bottom-Right <-> Bottom-Left) or vertical dock along right edge
      else {
        const isHorizontalHandSwitch = prevDocked && nextDocked && prevSide !== nextSide;
        moveAnim = header.animate(
          [
            { transform: `translate3d(${fromX}px, ${fromY}px, 0)` },
            { transform: `translate3d(${toX}px, ${toY}px, 0)` },
          ],
          {
            duration: isHorizontalHandSwitch ? 420 : 380,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'none',
          }
        );
      }

      pulseAnim = triggerRef.current?.animate(
        [
          { scale: 1 },
          { scale: 0.94, offset: 0.38 },
          { scale: 1 },
        ],
        { duration: 360, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }

    function syncPosition(nextSideOverride?: 'left' | 'right') {
      if (!header) return;
      const initialized = header.dataset.docked !== undefined;
      const prevDocked = docked;
      const prevSide = currentSide;

      const nextDocked = mobile.matches && window.scrollY > (docked ? 68 : 136);
      const nextSide = nextSideOverride ?? currentSide;

      docked = nextDocked;
      currentSide = nextSide;

      if (!initialized || prevDocked !== nextDocked || prevSide !== nextSide) {
        animateMenuPosition(prevDocked, prevSide, nextDocked, nextSide, initialized);
      }
    }

    function startSwipe(event: TouchEvent) {
      const target = event.target;
      if (!mobile.matches || header?.dataset.open === 'true' || event.touches.length !== 1 ||
          (target instanceof Element && target.closest('.site-menu, .foil-sticker, [role="dialog"]'))) {
        swipe = null;
        return;
      }
      const touch = event.touches[0];
      swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
    }

    function trackSwipe(event: TouchEvent) {
      const start = swipe;
      if (!start || !header) return;
      const touch = Array.from(event.changedTouches).find(item => item.identifier === start.id);
      if (!touch) return;
      const travelY = Math.abs(start.y - touch.clientY);
      const travelX = Math.abs(start.x - touch.clientX);
      if (travelY < 30 || travelY < travelX * 1.2) return;

      const detectedSide =
        start.x < window.innerWidth * 0.42
          ? 'left'
          : start.x > window.innerWidth * 0.58
          ? 'right'
          : currentSide;

      syncPosition(detectedSide);
    }

    function finishSwipe(event: TouchEvent) {
      if (event.type === 'touchend') trackSwipe(event);
      swipe = null;
    }

    syncPosition();
    const onScroll = () => syncPosition();
    window.addEventListener('scroll', onScroll, { passive: true });
    mobile.addEventListener('change', onScroll);
    window.addEventListener('touchstart', startSwipe, { passive: true });
    window.addEventListener('touchmove', trackSwipe, { passive: true });
    window.addEventListener('touchend', finishSwipe, { passive: true });
    window.addEventListener('touchcancel', finishSwipe, { passive: true });
    return () => {
      moveAnim?.cancel();
      pulseAnim?.cancel();
      window.removeEventListener('scroll', onScroll);
      mobile.removeEventListener('change', onScroll);
      window.removeEventListener('touchstart', startSwipe);
      window.removeEventListener('touchmove', trackSwipe);
      window.removeEventListener('touchend', finishSwipe);
      window.removeEventListener('touchcancel', finishSwipe);
    };
  }, []);

  useEffect(() => {
    if (navRef.current) navRef.current.inert = !open;
    if (!open) return;

    function closeOutside(event: PointerEvent) {
      if (menuRef.current?.contains(event.target as Node)) return;
      if (navRef.current?.contains(document.activeElement)) triggerRef.current?.focus();
      setOpen(false);
    }

    function closeWithEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeWithEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeWithEscape);
    };
  }, [open]);

  function goToSection(event: MouseEvent<HTMLAnchorElement>, sectionId: string) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const target = document.getElementById(sectionId);
    if (!target) return;
    event.preventDefault();
    setOpen(false);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });

    if (location.hash !== event.currentTarget.hash) {
      history.pushState(null, '', event.currentTarget.hash);
    }
    blurRef.current?.cancel();
    if (rewindToSection(target)) {
      blurRef.current = rewindRef.current?.animate(
        [
          { backdropFilter: 'blur(0px)' },
          { backdropFilter: 'blur(4px)', offset: 0.48 },
          { backdropFilter: 'blur(0px)' },
        ],
        { duration: 1000, easing: 'ease-in-out' }
      ) ?? null;
    } else {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function openBrief() {
    setOpen(false);
    const detail: BriefOpenDetail = { trigger: triggerRef.current };
    window.dispatchEvent(new CustomEvent('openBrief', { detail }));
  }

  return (
    <>
      <div className="site-menu__rewind" ref={rewindRef} aria-hidden="true" />
      <header className="site-menu" ref={menuRef} data-open={open}>
        <button
          ref={triggerRef}
          className="site-menu__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="site-navigation"
          aria-label={open ? 'Закрыть меню' : 'Меню'}
          onClick={() => setOpen(current => !current)}
        >
          <span className="site-menu__toggle-label" aria-hidden="true">Меню</span>
          <span className="site-menu__toggle-mark" aria-hidden="true"><span /><span /></span>
        </button>
        <nav id="site-navigation" ref={navRef} aria-label="Разделы сайта" aria-hidden={!open}>
          <ul className="site-menu__items">
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <a href={`#${id}`} onClick={event => goToSection(event, id)}>
                  <span className="site-menu__label">{label}</span>
                </a>
              </li>
            ))}
            <li>
              <button className="site-menu__brief" type="button" aria-haspopup="dialog" aria-label="Заполнить бриф" onClick={openBrief}>
                <span className="site-menu__label">Бриф <span aria-hidden="true">↗</span></span>
              </button>
            </li>
          </ul>
          <div className="site-menu__details">
            <ul aria-label="Профили и соцсети">
              {SITE_CONFIG.socials.map(({ label, href }) => (
                <li key={label}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>
              ))}
            </ul>
          </div>
        </nav>
      </header>
    </>
  );
}
