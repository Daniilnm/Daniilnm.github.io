'use client';

import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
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
  prevPointer: Point;
  velocity: Point;
  grab: Point;
  original: Point;
  baseAngleRad: number;
  peelAngleDeg: number;
  localUnit: Point;
  peelProgress: number;
  peeling: boolean;
  lifted: boolean;
  detach: () => void;
}

const PEEL_START_MOUSE = 4;
const PEEL_START_TOUCH = 8;
const PEEL_THRESHOLD_MOUSE = 74;
const PEEL_THRESHOLD_TOUCH = 84;

const MOVE_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -24 },
  ArrowDown: { x: 0, y: 24 },
  ArrowLeft: { x: -24, y: 0 },
  ArrowRight: { x: 24, y: 0 },
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(n, max));
}

function readBaseAngleRad(el: HTMLElement): number {
  const raw = getComputedStyle(el).getPropertyValue('--sticker-angle').trim();
  const deg = parseFloat(raw) || 0;
  return (deg * Math.PI) / 180;
}

export default function FoilSticker({
  kind,
  className,
}: {
  kind: StickerKind;
  className: string;
}) {
  const sticker = STICKERS[kind];
  const src = `/stickers/series/${sticker.file}`;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const faceRef = useRef<HTMLSpanElement>(null);
  const flashRef = useRef<gsap.core.Timeline | null>(null);
  const waveTweenRef = useRef<gsap.core.Timeline | null>(null);
  const holdRef = useRef<Hold | null>(null);
  const frameRef = useRef<number | null>(null);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const suppressClick = useRef(false);

  const setOffset = useCallback((offset: Point) => {
    const button = buttonRef.current;
    if (!button) return;
    offsetRef.current = offset;
    button.style.setProperty('--place-x', `${offset.x}px`);
    button.style.setProperty('--place-y', `${offset.y}px`);
  }, []);

  // Plays a holographic wave sweep across the sticker at any angle
  const playHoloWave = useCallback((angleDeg = 115, duration = 0.95) => {
    const button = buttonRef.current;
    if (!button) return;

    flashRef.current?.kill();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const state = { pos: -25, intensity: 0, holoShift: 0 };
    button.style.setProperty('--peel-angle', `${angleDeg.toFixed(1)}deg`);

    const tl = gsap.timeline({
      onUpdate() {
        button.style.setProperty('--wave-pos', `${state.pos.toFixed(1)}%`);
        button.style.setProperty('--wave-alpha', state.intensity.toFixed(3));
        button.style.setProperty('--holo-shift', `${state.holoShift.toFixed(1)}%`);
      },
      onComplete() {
        button.style.setProperty('--wave-alpha', '0');
      },
    });

    tl.to(state, { intensity: 0.95, duration: duration * 0.22, ease: 'power2.out' }, 0)
      .to(state, { pos: 125, holoShift: 100, duration, ease: 'power2.inOut' }, 0)
      .to(state, { intensity: 0, duration: duration * 0.32, ease: 'power2.in' }, duration * 0.68);

    flashRef.current = tl;
  }, []);

  // Applies 3D wave curl & holographic dispersion for progressive peeling (p in 0..1)
  const applyPeelPose = useCallback((p: number, localUnit: Point, peelAngleDeg: number) => {
    const button = buttonRef.current;
    const face = faceRef.current;
    if (!button || !face) return;

    const ux = localUnit.x;
    const uy = localUnit.y;

    // Hinge origin is on the opposite edge (the side still stuck to the surface)
    const originX = clamp(50 + ux * 44, 6, 94);
    const originY = clamp(50 + uy * 44, 6, 94);

    // Non-linear wave arch curve: peaks around p=0.72 right before full rip-off
    const arch = Math.sin(Math.pow(p, 0.78) * Math.PI * 0.82);
    const tiltMag = arch * 36; // degrees of 3D curl away from surface
    const rx = -uy * tiltMag;
    const ry = ux * tiltMag;

    // Slight elastic pull translation & wave bulge
    const pullShiftX = ux * p * 14;
    const pullShiftY = uy * p * 14;
    const liftZ = arch * 26;
    const scaleArch = 1 + arch * 0.055;

    button.style.setProperty('--peel-angle', `${peelAngleDeg.toFixed(1)}deg`);
    button.style.setProperty('--wave-pos', `${(p * 104).toFixed(1)}%`);
    button.style.setProperty('--wave-alpha', `${clamp(Math.sin(p * Math.PI) * 1.15 + p * 0.35, 0, 1).toFixed(3)}`);
    button.style.setProperty('--peel-progress', p.toFixed(3));
    button.style.setProperty('--holo-angle', `${(peelAngleDeg + p * 72).toFixed(1)}deg`);
    button.style.setProperty('--holo-shift', `${(p * 85).toFixed(1)}%`);
    button.style.setProperty('--foil-x', `${(50 - ux * (p - 0.5) * 70).toFixed(1)}%`);
    button.style.setProperty('--foil-y', `${(50 - uy * (p - 0.5) * 70).toFixed(1)}%`);

    face.style.transformOrigin = `${originX.toFixed(1)}% ${originY.toFixed(1)}%`;
    face.style.transform = `perspective(440px) translate3d(${pullShiftX.toFixed(1)}px, ${pullShiftY.toFixed(1)}px, ${liftZ.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scaleArch.toFixed(3)})`;
  }, []);

  // Wave snap-back if user releases before completing the peel
  const animateSnapBack = useCallback((fromProgress: number, localUnit: Point, peelAngleDeg: number, wasPlaced: boolean) => {
    const button = buttonRef.current;
    const face = faceRef.current;
    if (!button || !face) return;

    waveTweenRef.current?.kill();
    const state = { p: fromProgress };

    const tl = gsap.timeline({
      onUpdate() {
        applyPeelPose(Math.max(0, state.p), localUnit, peelAngleDeg);
      },
      onComplete() {
        button.dataset.peel = wasPlaced ? 'placed' : 'resting';
        button.style.setProperty('--wave-alpha', '0');
        button.style.setProperty('--peel-progress', '0');
        face.style.transform = '';
        face.style.transformOrigin = '50% 50%';
      },
    });

    tl.to(state, {
      p: 0,
      duration: 0.48,
      ease: 'elastic.out(1, 0.55)',
    });

    waveTweenRef.current = tl;
  }, [applyPeelPose]);

  // Dramatic S-wave ripple when the sticker finally detaches from the surface
  const animateRipOffWave = useCallback((localUnit: Point, peelAngleDeg: number) => {
    const button = buttonRef.current;
    const face = faceRef.current;
    if (!button || !face) return;

    waveTweenRef.current?.kill();
    const ux = localUnit.x;
    const uy = localUnit.y;
    button.style.setProperty('--peel-angle', `${peelAngleDeg.toFixed(1)}deg`);

    const state = {
      rx: -uy * 34,
      ry: ux * 34,
      scaleX: 1.06,
      scaleY: 0.94,
      lift: 24,
      wavePos: 96,
      waveAlpha: 1,
      holoShift: 85,
    };

    face.style.transformOrigin = '50% 50%';

    const tl = gsap.timeline({
      onUpdate() {
        button.style.setProperty('--wave-pos', `${state.wavePos.toFixed(1)}%`);
        button.style.setProperty('--wave-alpha', state.waveAlpha.toFixed(3));
        button.style.setProperty('--holo-shift', `${state.holoShift.toFixed(1)}%`);
        face.style.transform = `perspective(440px) translate3d(0px, 0px, ${state.lift.toFixed(1)}px) rotateX(${state.rx.toFixed(2)}deg) rotateY(${state.ry.toFixed(2)}deg) scaleX(${state.scaleX.toFixed(3)}) scaleY(${state.scaleY.toFixed(3)})`;
      },
    });

    // S-curve wave oscillation as the vinyl sticker springs free
    tl.to(state, {
      rx: uy * 22,
      ry: -ux * 22,
      scaleX: 0.95,
      scaleY: 1.07,
      lift: 32,
      wavePos: 22,
      holoShift: 145,
      duration: 0.16,
      ease: 'power2.out',
    })
      .to(state, {
        rx: -uy * 11,
        ry: ux * 11,
        scaleX: 1.03,
        scaleY: 0.98,
        lift: 20,
        wavePos: 110,
        waveAlpha: 0.55,
        holoShift: 190,
        duration: 0.18,
        ease: 'sine.inOut',
      })
      .to(state, {
        rx: 0,
        ry: 0,
        scaleX: 1.04,
        scaleY: 1.04,
        lift: 16,
        waveAlpha: 0.25,
        duration: 0.18,
        ease: 'power2.out',
      });

    waveTweenRef.current = tl;
  }, []);

  // Rolling press-down wave when sticking the sticker onto a new spot
  const animateStickDownWave = useCallback((localUnit: Point, peelAngleDeg: number) => {
    const button = buttonRef.current;
    const face = faceRef.current;
    if (!button || !face) return;

    waveTweenRef.current?.kill();
    const ux = localUnit.x || 0.7;
    const uy = localUnit.y || 0.7;

    // Touch down on the trailing edge first, then roll the wave across to the leading edge
    const originX = clamp(50 - ux * 40, 10, 90);
    const originY = clamp(50 - uy * 40, 10, 90);
    face.style.transformOrigin = `${originX.toFixed(1)}% ${originY.toFixed(1)}%`;

    const state = {
      p: 0,
      tilt: 26,
      scale: 1.05,
      wavePos: -10,
      waveAlpha: 0.95,
      holoShift: 0,
    };

    button.style.setProperty('--peel-angle', `${peelAngleDeg.toFixed(1)}deg`);

    const tl = gsap.timeline({
      onUpdate() {
        const rx = uy * state.tilt;
        const ry = -ux * state.tilt;
        button.style.setProperty('--wave-pos', `${state.wavePos.toFixed(1)}%`);
        button.style.setProperty('--wave-alpha', state.waveAlpha.toFixed(3));
        button.style.setProperty('--peel-progress', ((1 - state.p) * 0.45).toFixed(3));
        button.style.setProperty('--holo-shift', `${state.holoShift.toFixed(1)}%`);
        face.style.transform = `perspective(440px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${state.scale.toFixed(3)})`;
      },
      onComplete() {
        button.style.setProperty('--wave-alpha', '0');
        button.style.setProperty('--peel-progress', '0');
        face.style.transform = '';
        face.style.transformOrigin = '50% 50%';
      },
    });

    tl.to(state, {
      p: 1,
      tilt: -4,
      scale: 0.985,
      wavePos: 112,
      holoShift: 95,
      duration: 0.34,
      ease: 'power3.out',
    })
      .to(state, {
        tilt: 0,
        scale: 1,
        waveAlpha: 0,
        duration: 0.18,
        ease: 'power2.out',
      });

    waveTweenRef.current = tl;
  }, []);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.65)) return;
      observer.disconnect();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && !holdRef.current) {
        playHoloWave(118, 1.05);
      }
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
      playHoloWave(115, 0.85);
    };

    window.addEventListener('resize', fitOnResize);
    window.addEventListener('resetPortfolioStickers', resetPosition);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitOnResize);
      window.removeEventListener('resetPortfolioStickers', resetPosition);
      flashRef.current?.kill();
      waveTweenRef.current?.kill();
      holdRef.current?.detach();
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    };
  }, [setOffset, playHoloWave]);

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
    const button = buttonRef.current;
    const face = faceRef.current;
    if (!hold?.lifted || !button) return;

    const edge = 58;
    const scrollSpeed = hold.pointer.y < edge
      ? -Math.min(18, (edge - hold.pointer.y) / 4)
      : Math.max(0, Math.min(18, (hold.pointer.y - innerHeight + edge) / 4));
    if (scrollSpeed) window.scrollBy({ top: scrollSpeed, behavior: 'instant' });

    placeAt({ x: hold.pointer.x - hold.grab.x, y: hold.pointer.y - hold.grab.y });

    // Smoothly decay velocity and tilt the floating sticker + shift holographic foil
    hold.velocity.x *= 0.84;
    hold.velocity.y *= 0.84;

    if (face && (!waveTweenRef.current || !waveTweenRef.current.isActive())) {
      const cos = Math.cos(-hold.baseAngleRad);
      const sin = Math.sin(-hold.baseAngleRad);
      const lvx = hold.velocity.x * cos - hold.velocity.y * sin;
      const lvy = hold.velocity.x * sin + hold.velocity.y * cos;

      const tiltY = clamp(lvx * 1.15, -26, 26);
      const tiltX = clamp(-lvy * 1.15, -26, 26);
      face.style.transform = `perspective(440px) translate3d(0px, 0px, 16px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(1.045)`;

      const foilX = clamp(50 + tiltY * 1.6, 5, 95);
      const foilY = clamp(50 - tiltX * 1.6, 5, 95);
      button.style.setProperty('--foil-x', `${foilX.toFixed(1)}%`);
      button.style.setProperty('--foil-y', `${foilY.toFixed(1)}%`);
      button.style.setProperty('--holo-angle', `${(125 + tiltY * 2.2 - tiltX * 1.8).toFixed(1)}deg`);
      button.style.setProperty('--holo-shift', `${(50 + (tiltY - tiltX) * 1.8).toFixed(1)}%`);
    }

    frameRef.current = requestAnimationFrame(carrySticker);
  }

  function beginHold(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || holdRef.current) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const point = { x: event.clientX, y: event.clientY };
    const isTouch = event.pointerType === 'touch';

    suppressClick.current = false;
    flashRef.current?.kill();
    waveTweenRef.current?.kill();
    button.setPointerCapture(event.pointerId);

    const baseAngleRad = readBaseAngleRad(button);

    // Initial peel direction guessed from which edge/corner the user grabbed (away from that edge toward center)
    const grabRelX = (point.x - (rect.left + rect.width / 2)) / (rect.width / 2);
    const grabRelY = (point.y - (rect.top + rect.height / 2)) / (rect.height / 2);
    const cos = Math.cos(-baseAngleRad);
    const sin = Math.sin(-baseAngleRad);
    const localGrabX = grabRelX * cos - grabRelY * sin;
    const localGrabY = grabRelX * sin + grabRelY * cos;
    const grabMag = Math.hypot(localGrabX, localGrabY) || 1;
    const initialUnit = { x: -localGrabX / grabMag, y: -localGrabY / grabMag };
    const initialPeelAngle = (Math.atan2(initialUnit.y, initialUnit.x) * 180) / Math.PI + 90;

    function lift() {
      if (hold.lifted) return;
      hold.lifted = true;
      hold.peeling = false;
      suppressClick.current = true;
      button.dataset.peel = 'lifted';
      button.style.setProperty('--peel-progress', '0.85');

      // Re-anchor grab offset cleanly to current pointer so the sticker pops right under the cursor
      hold.grab = { x: 0, y: 0 };
      placeAt(hold.pointer);
      animateRipOffWave(hold.localUnit, hold.peelAngleDeg);
      carrySticker();
    }

    function move(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== hold.id) return;
      const nextPoint = { x: pointer.clientX, y: pointer.clientY };
      hold.velocity = {
        x: hold.velocity.x * 0.5 + (nextPoint.x - hold.prevPointer.x) * 0.5,
        y: hold.velocity.y * 0.5 + (nextPoint.y - hold.prevPointer.y) * 0.5,
      };
      hold.prevPointer = nextPoint;
      hold.pointer = nextPoint;

      if (hold.lifted) return;

      const dx = hold.pointer.x - hold.start.x;
      const dy = hold.pointer.y - hold.start.y;
      const dist = Math.hypot(dx, dy);
      const startThreshold = isTouch ? PEEL_START_TOUCH : PEEL_START_MOUSE;
      const ripThreshold = isTouch ? PEEL_THRESHOLD_TOUCH : PEEL_THRESHOLD_MOUSE;

      if (dist < startThreshold) return;

      // Convert screen pull vector (dx, dy) into sticker's local coordinate system
      const ldx = dx * cos - dy * sin;
      const ldy = dx * sin + dy * cos;
      const lmag = Math.hypot(ldx, ldy) || 1;
      hold.localUnit = { x: ldx / lmag, y: ldy / lmag };
      hold.peelAngleDeg = (Math.atan2(hold.localUnit.y, hold.localUnit.x) * 180) / Math.PI + 90;

      const progress = clamp((dist - startThreshold) / (ripThreshold - startThreshold), 0, 1);
      hold.peelProgress = progress;

      if (!hold.peeling) {
        hold.peeling = true;
        suppressClick.current = true;
        button.dataset.peel = 'peeling';
      }

      if (progress >= 1) {
        lift();
      } else {
        applyPeelPose(progress, hold.localUnit, hold.peelAngleDeg);
      }
    }

    function preventTouchScroll(touchEvent: globalThis.TouchEvent) {
      if (hold.peeling || hold.lifted) {
        touchEvent.preventDefault();
      }
    }

    function release(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== hold.id) return;
      hold.pointer = { x: pointer.clientX, y: pointer.clientY };
      endHold(pointer.type === 'pointercancel', pointer.pointerId);
    }

    function cancel() {
      endHold(true, hold.id);
    }

    const hold: Hold = {
      id: event.pointerId,
      pointerType: event.pointerType,
      start: point,
      pointer: point,
      prevPointer: point,
      velocity: { x: 0, y: 0 },
      grab: { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 },
      original: offsetRef.current,
      baseAngleRad,
      peelAngleDeg: initialPeelAngle,
      localUnit: initialUnit,
      peelProgress: 0,
      peeling: false,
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
    // Slight initial edge lift hint on pointerdown
    applyPeelPose(0.08, initialUnit, initialPeelAngle);
    button.dataset.peel = 'peeling';

    window.addEventListener('pointermove', move, { capture: true, passive: true });
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    if (isTouch) {
      window.addEventListener('touchmove', preventTouchScroll, { capture: true, passive: false });
    }
    window.addEventListener('blur', cancel);
  }

  function trackPointer(event: PointerEvent<HTMLButtonElement>) {
    if (holdRef.current) return;
    if ((event.pointerType !== 'mouse' && event.pointerType !== 'pen') ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    const tiltX = (0.5 - y) * 18;
    const tiltY = (x - 0.5) * 18;
    const holoAngle = 115 + (x - 0.5) * 95 + (y - 0.5) * 65;
    const holoShift = (x * 65 + y * 35);

    button.style.setProperty('--foil-x', `${(x * 100).toFixed(1)}%`);
    button.style.setProperty('--foil-y', `${(y * 100).toFixed(1)}%`);
    button.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
    button.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
    button.style.setProperty('--holo-angle', `${holoAngle.toFixed(1)}deg`);
    button.style.setProperty('--holo-shift', `${holoShift.toFixed(1)}%`);
  }

  function resetHoverTilt(event: PointerEvent<HTMLButtonElement>) {
    if (holdRef.current) return;
    const button = event.currentTarget;
    button.style.setProperty('--tilt-x', '0deg');
    button.style.setProperty('--tilt-y', '0deg');
  }

  function endHold(cancelled: boolean, pointerId: number) {
    const hold = holdRef.current;
    const button = buttonRef.current;
    if (!hold || !button || hold.id !== pointerId) return;
    holdRef.current = null;
    hold.detach();
    if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    try {
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    } catch {
      // ignore
    }

    const wasPlaced = hold.original.x !== 0 || hold.original.y !== 0;

    // If user didn't pull far enough to rip the sticker off, snap the wave back onto its spot
    if (!hold.lifted) {
      animateSnapBack(Math.max(0.12, hold.peelProgress), hold.localUnit, hold.peelAngleDeg, wasPlaced);
      return;
    }

    if (cancelled) {
      setOffset(hold.original);
      button.dataset.peel = wasPlaced ? 'placed' : 'resting';
      animateStickDownWave(hold.localUnit, hold.peelAngleDeg);
      return;
    }

    placeAt({ x: hold.pointer.x - hold.grab.x, y: hold.pointer.y - hold.grab.y });
    button.dataset.peel = 'placed';

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      animateStickDownWave(hold.localUnit, hold.peelAngleDeg);
    }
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
      playHoloWave(115, 0.85);
    } else if (event.shiftKey && MOVE_KEYS[event.key]) {
      event.preventDefault();
      const step = MOVE_KEYS[event.key];
      const rect = event.currentTarget.getBoundingClientRect();
      placeAt({ x: rect.left + rect.width / 2 + step.x, y: rect.top + rect.height / 2 + step.y });
      event.currentTarget.dataset.peel = 'placed';
      const angle = (Math.atan2(step.y, step.x) * 180) / Math.PI + 90;
      playHoloWave(angle, 0.65);
    }
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0 || !suppressClick.current) {
      playHoloWave(120, 0.9);
    }
  }

  return (
    <span className={`foil-sticker-anchor ${className}`} ref={anchorRef}>
      <button
        ref={buttonRef}
        type="button"
        className="foil-sticker"
        aria-label={`Стикер «${sticker.name}». Потяни за любой край, чтобы отклеить`}
        aria-describedby="sticker-hint"
        data-foil-sticker={kind}
        onPointerDown={beginHold}
        onPointerMove={trackPointer}
        onPointerLeave={resetHoverTilt}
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
            <span className="foil-sticker__holo" />
            <span className="foil-sticker__glare" />
            <span className="foil-sticker__wave" />
          </span>
        </span>
      </button>
    </span>
  );
}
