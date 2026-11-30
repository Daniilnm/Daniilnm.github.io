'use client';

import { useCallback, useEffect, useRef, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import gsap from 'gsap';

export const STICKERS = {
  register: { name: 'Кофейное зерно', file: 'bakery.webp' },
  swallow: { name: 'Лампа', file: 'green.webp' },
  spark: { name: 'Пластинка', file: 'basics.webp' },
} as const;

export type StickerKind = keyof typeof STICKERS;

export const PROJECT_STICKER_MAP: Record<string, StickerKind> = {
  'bakery-studio': 'register',
  'green-light': 'swallow',
  basics: 'spark',
};

type Point = { x: number; y: number };

interface Hold {
  id: number;
  pointerType: string;
  start: Point;
  pointer: Point;
  grab: Point;
  original: Point;
  timer: number | null;
  lifted: boolean;
  detach: () => void;
}

const HOLD_MS = 280;
const DRAG_DISTANCE_MOUSE = 6;
const SCROLL_CANCEL_DISTANCE_TOUCH = 10;
const MOVE_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -24 },
  ArrowDown: { x: 0, y: 24 },
  ArrowLeft: { x: -24, y: 0 },
  ArrowRight: { x: 24, y: 0 },
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(n, max));
}

export default function FoilSticker({ kind, className }: {
  kind: StickerKind;
  className: string;
}) {
  const sticker = STICKERS[kind];
  const src = `/stickers/series/${sticker.file}`;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const scanRef = useRef<HTMLSpanElement>(null);
  const flashRef = useRef<gsap.core.Timeline | null>(null);
  const landingRef = useRef<Animation | null>(null);
  const holdRef = useRef<Hold | null>(null);
  const frameRef = useRef<number | null>(null);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const suppressClick = useRef(false);

  const showFoil = useCallback(() => {
    const scan = scanRef.current;
    if (!scan) return;

    flashRef.current?.kill();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flash = gsap.timeline();
    flashRef.current = flash;

    if (reduce) {
      flash.set(scan, { xPercent: 0, opacity: 0.65 });
      flash.set(scan, { opacity: 0 }, '+=0.6');
      return;
    }

    flash
      .set(scan, { xPercent: -72, opacity: 0 })
      .to(scan, { opacity: 0.9, duration: 0.18, ease: 'power2.out' }, 0)
      .to(scan, { xPercent: 72, duration: 0.86, ease: 'power2.inOut' }, 0)
      .to(scan, { opacity: 0, duration: 0.27 }, 0.55);
  }, []);

  const setOffset = useCallback((offset: Point) => {
    const button = buttonRef.current;
    if (!button) return;
    offsetRef.current = offset;
    button.style.setProperty('--place-x', `${offset.x}px`);
    button.style.setProperty('--place-y', `${offset.y}px`);
  }, []);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.65)) return;
      observer.disconnect();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !holdRef.current) showFoil();
    }, { threshold: 0.65 });
    observer.observe(button);

    const fitOnResize = () => {
      const { x, y } = offsetRef.current;
      if (x === 0 && y === 0) return;
      const rect = button.getBoundingClientRect();
      const left = clamp(rect.left, 8, window.innerWidth - rect.width - 8);
      setOffset({ x: x + left - rect.left, y });
    };

    const resetPosition = () => {
      if (holdRef.current) return;
      setOffset({ x: 0, y: 0 });
      button.dataset.peel = 'resting';
    };

    window.addEventListener('resize', fitOnResize);
    window.addEventListener('resetPortfolioStickers', resetPosition);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitOnResize);
      window.removeEventListener('resetPortfolioStickers', resetPosition);
      flashRef.current?.kill();
      landingRef.current?.cancel();
      if (holdRef.current?.timer != null) window.clearTimeout(holdRef.current.timer);
      holdRef.current?.detach();
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    };
  }, [setOffset, showFoil]);

  function placeAt(point: Point) {
    const anchor = anchorRef.current?.getBoundingClientRect();
    const button = buttonRef.current?.getBoundingClientRect();
    if (!anchor || !button) return;
    const halfWidth = button.width / 2;
    const halfHeight = button.height / 2;
    const centerX = clamp(point.x, halfWidth + 8, innerWidth - halfWidth - 8);
    const centerY = clamp(point.y, halfHeight + 8, innerHeight - halfHeight - 8);
    setOffset({
      x: centerX - anchor.left - anchor.width / 2,
      y: centerY - anchor.top - anchor.height / 2,
    });
  }

  function carrySticker() {
    const hold = holdRef.current;
    if (!hold?.lifted) return;
    const edge = 58;
    const scrollSpeed = hold.pointer.y < edge
      ? -Math.min(18, (edge - hold.pointer.y) / 4)
      : Math.max(0, Math.min(18, (hold.pointer.y - innerHeight + edge) / 4));
    if (scrollSpeed) window.scrollBy({ top: scrollSpeed, behavior: 'instant' });
    placeAt({ x: hold.pointer.x - hold.grab.x, y: hold.pointer.y - hold.grab.y });
    frameRef.current = requestAnimationFrame(carrySticker);
  }

  function beginHold(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || holdRef.current) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const point = { x: event.clientX, y: event.clientY };
    const isTouch = event.pointerType === 'touch';
    suppressClick.current = false;
    landingRef.current?.cancel();
    if (!isTouch) {
      button.setPointerCapture(event.pointerId);
    }

    function lift() {
      if (hold.lifted) return;
      if (hold.timer != null) window.clearTimeout(hold.timer);
      hold.timer = null;
      hold.lifted = true;
      suppressClick.current = true;
      button.dataset.peel = 'lifted';
      try {
        if (!button.hasPointerCapture(hold.id)) button.setPointerCapture(hold.id);
      } catch {
        // Ignore if pointer capture is unavailable on delayed touch
      }
      showFoil();
      carrySticker();
    }

    function move(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== hold.id) return;
      hold.pointer = { x: pointer.clientX, y: pointer.clientY };
      const dist = Math.hypot(hold.pointer.x - hold.start.x, hold.pointer.y - hold.start.y);
      if (!hold.lifted) {
        if (isTouch) {
          // On touch screens, if the user swipes before HOLD_MS, allow native page scroll
          if (dist >= SCROLL_CANCEL_DISTANCE_TOUCH) {
            endHold(true, hold.id);
          }
        } else if (dist >= DRAG_DISTANCE_MOUSE) {
          lift();
        }
      }
    }

    function preventTouchScroll(touchEvent: globalThis.TouchEvent) {
      if (hold.lifted) {
        touchEvent.preventDefault();
      }
    }

    function release(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== hold.id) return;
      hold.pointer = { x: pointer.clientX, y: pointer.clientY };
      endHold(pointer.type === 'pointercancel', pointer.pointerId);
    }

    function cancel() { endHold(true, hold.id); }

    const hold: Hold = {
      id: event.pointerId,
      pointerType: event.pointerType,
      start: point,
      pointer: point,
      grab: { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 },
      original: offsetRef.current,
      timer: null,
      lifted: false,
      detach() {
        window.removeEventListener('pointermove', move, true);
        window.removeEventListener('pointerup', release, true);
        window.removeEventListener('pointercancel', release, true);
        window.removeEventListener('touchmove', preventTouchScroll, { capture: true } as EventListenerOptions);
        window.removeEventListener('blur', cancel);
      },
    };
    holdRef.current = hold;
    window.addEventListener('pointermove', move, { capture: true, passive: true });
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    if (isTouch) {
      window.addEventListener('touchmove', preventTouchScroll, { capture: true, passive: false });
    }
    window.addEventListener('blur', cancel);
    hold.timer = window.setTimeout(lift, HOLD_MS);
  }

  function trackPointer(event: PointerEvent<HTMLButtonElement>) {
    if (holdRef.current?.lifted) return;
    if ((event.pointerType !== 'mouse' && event.pointerType !== 'pen') ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const button = event.currentTarget;
    const x = event.nativeEvent.offsetX / button.clientWidth;
    const y = event.nativeEvent.offsetY / button.clientHeight;
    button.style.setProperty('--foil-x', `${x * 100}%`);
    button.style.setProperty('--foil-y', `${y * 100}%`);
    button.style.setProperty('--tilt-x', `${(0.5 - y) * 13}deg`);
    button.style.setProperty('--tilt-y', `${(x - 0.5) * 13}deg`);
  }

  function endHold(cancelled: boolean, pointerId: number) {
    const hold = holdRef.current;
    const button = buttonRef.current;
    if (!hold || !button || hold.id !== pointerId) return;
    holdRef.current = null;
    hold.detach();
    if (hold.timer != null) window.clearTimeout(hold.timer);
    if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    try {
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    } catch {
      // ignore
    }
    if (!hold.lifted) return;

    const face = faceRef.current;
    const pose = face && getComputedStyle(face).transform;
    if (cancelled) setOffset(hold.original);
    else placeAt({ x: hold.pointer.x - hold.grab.x, y: hold.pointer.y - hold.grab.y });
    button.dataset.peel = cancelled && hold.original.x === 0 && hold.original.y === 0 ? 'resting' : 'placed';
    if (cancelled) return;

    if (face && pose && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      landingRef.current = face.animate([
        { transform: pose },
        { transform: 'perspective(480px) rotateX(-9deg) rotate(2deg) scaleX(1.035) scaleY(.95)', offset: 0.67 },
        { transform: 'none' },
      ], { duration: 390, easing: 'cubic-bezier(.22,.68,.23,1)' });
    }
    showFoil();
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && holdRef.current) {
      event.preventDefault();
      endHold(true, holdRef.current.id);
    } else if (event.key === 'Delete' && event.currentTarget.dataset.peel === 'placed') {
      event.preventDefault();
      setOffset({ x: 0, y: 0 });
      event.currentTarget.dataset.peel = 'resting';
      event.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else if (event.shiftKey && MOVE_KEYS[event.key]) {
      event.preventDefault();
      const step = MOVE_KEYS[event.key];
      const rect = event.currentTarget.getBoundingClientRect();
      placeAt({ x: rect.left + rect.width / 2 + step.x, y: rect.top + rect.height / 2 + step.y });
      event.currentTarget.dataset.peel = 'placed';
    }
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0 || !suppressClick.current) showFoil();
  }

  return (
    <span className={`foil-sticker-anchor ${className}`} ref={anchorRef}>
      <button
        ref={buttonRef}
        type="button"
        className="foil-sticker"
        aria-label={`Стикер «${sticker.name}». Показать перелив`}
        aria-describedby="sticker-hint"
        data-foil-sticker={kind}
        onPointerDown={beginHold}
        onPointerMove={trackPointer}
        onDragStart={event => event.preventDefault()}
        onContextMenu={event => event.preventDefault()}
        onKeyDown={handleKey}
        onClick={handleClick}
        style={{ '--foil-mask': `url("${src}")` } as CSSProperties}
      >
        <span className="foil-sticker__paper" aria-hidden="true" />
        <span className="foil-sticker__face" ref={faceRef}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width="448" height="448" alt="" draggable={false} />
          <span className="foil-sticker__mask" aria-hidden="true">
            <span className="foil-sticker__spot" />
            <span className="foil-sticker__scan" ref={scanRef} />
          </span>
          <span className="foil-sticker__fold" aria-hidden="true" />
        </span>
      </button>
    </span>
  );
}
