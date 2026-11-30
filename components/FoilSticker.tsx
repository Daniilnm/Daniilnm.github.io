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
  register: { name: 'Кофейное зерно', file: 'bakery.webp', idleInterval: 5200 },
  swallow: { name: 'Лампа', file: 'green.webp', idleInterval: 6400 },
  spark: { name: 'Пластинка', file: 'basics.webp', idleInterval: 7600 },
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
  baseAngleRad: number;
  localUnit: Point;
  peelProgress: number;
  peeling: boolean;
  lifted: boolean;
  detach: () => void;
}

const PEEL_START_MOUSE = 3;
const PEEL_START_TOUCH = 7;
const PEEL_RIP_DISTANCE_MOUSE = 82;
const PEEL_RIP_DISTANCE_TOUCH = 92;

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

/**
 * Computes the two clip-path polygons (front remaining half-plane & peeled backside flap half-plane)
 * and the CSS reflection transform across the fold line for peel progress p in [0..1]
 * along local unit pull vector u = (ux, uy).
 */
function computeFoldGeometry(p: number, u: Point) {
  const ux = u.x;
  const uy = u.y;
  // Normal along the fold crease (perpendicular to pull direction)
  const nx = -uy;
  const ny = ux;

  // The sticker's opaque artwork sits roughly within radius ~42% from center (50%, 50%).
  // At p=0, fold line is at the outer edge (-43% along u). At p=1, it reaches the opposite edge (+43% along u).
  const span = 43;
  const distFromCenter = (p - 0.5) * 2 * span;
  const fx = 50 + ux * distFromCenter;
  const fy = 50 + uy * distFromCenter;

  // Two far points on the fold line L
  const reach = 170;
  const ax = fx - nx * reach;
  const ay = fy - ny * reach;
  const bx = fx + nx * reach;
  const by = fy + ny * reach;

  // Front half-plane (ahead of fold line in direction +u, still stuck to the surface)
  const cx = bx + ux * 220;
  const cy = by + uy * 220;
  const dx = ax + ux * 220;
  const dy = ay + uy * 220;
  const frontClip = `polygon(${ax.toFixed(1)}% ${ay.toFixed(1)}%, ${bx.toFixed(1)}% ${by.toFixed(1)}%, ${cx.toFixed(1)}% ${cy.toFixed(1)}%, ${dx.toFixed(1)}% ${dy.toFixed(1)}%)`;

  // Peeled half-plane (behind fold line in direction -u, which gets reflected across L)
  const ex = bx - ux * 220;
  const ey = by - uy * 220;
  const gx = ax - ux * 220;
  const gy = ay - uy * 220;
  const flapClip = `polygon(${ax.toFixed(1)}% ${ay.toFixed(1)}%, ${bx.toFixed(1)}% ${by.toFixed(1)}%, ${ex.toFixed(1)}% ${ey.toFixed(1)}%, ${gx.toFixed(1)}% ${gy.toFixed(1)}%)`;

  const pullAngleDeg = (Math.atan2(uy, ux) * 180) / Math.PI;
  // CSS linear-gradient angle pointing from the fold line into the unpeeled front (+u)
  const gradAngleFront = pullAngleDeg + 90;
  // CSS linear-gradient angle inside the pre-reflected flap pointing away from the fold line (-u)
  const gradAngleFlap = pullAngleDeg - 90;

  // Slight foreshortening (0.93) simulates the 3D curvature radius of the rolled paper flap
  const flapScale = 0.92 + p * 0.04;
  const flapTransform = `rotate(${pullAngleDeg.toFixed(2)}deg) scaleX(-${flapScale.toFixed(3)}) rotate(${(-pullAngleDeg).toFixed(2)}deg)`;
  const flapOrigin = `${fx.toFixed(2)}% ${fy.toFixed(2)}%`;

  // Where the fold line sits along a 0%..100% gradient at gradAngleFront
  const creasePercent = clamp(50 + distFromCenter * 0.72, 0, 100);

  return {
    frontClip,
    flapClip,
    flapTransform,
    flapOrigin,
    gradAngleFront,
    gradAngleFlap,
    creasePercent,
  };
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
  const frontRef = useRef<HTMLSpanElement>(null);
  const flapWrapRef = useRef<HTMLSpanElement>(null);
  const flapInnerRef = useRef<HTMLSpanElement>(null);
  const scanRef = useRef<HTMLSpanElement>(null);

  const flashRef = useRef<gsap.core.Timeline | null>(null);
  const peelTweenRef = useRef<gsap.core.Tween | gsap.core.Timeline | null>(null);
  const holdRef = useRef<Hold | null>(null);
  const frameRef = useRef<number | null>(null);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const currentPeelRef = useRef<{ p: number; u: Point }>({
    p: 0,
    u: { x: 0.707, y: 0.707 },
  });
  const inViewRef = useRef(false);
  const suppressClick = useRef(false);

  // Original soft holographic scan sweep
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
      .set(scan, { xPercent: -75, opacity: 0 })
      .to(scan, { opacity: 0.9, duration: 0.2, ease: 'power2.out' }, 0)
      .to(scan, { xPercent: 75, duration: 0.92, ease: 'power2.inOut' }, 0)
      .to(scan, { opacity: 0, duration: 0.3 }, 0.58);
  }, []);

  const setOffset = useCallback((offset: Point) => {
    const button = buttonRef.current;
    if (!button) return;
    offsetRef.current = offset;
    button.style.setProperty('--place-x', `${offset.x}px`);
    button.style.setProperty('--place-y', `${offset.y}px`);
  }, []);

  // Applies the geometric peel-back fold at progress p in [0..1] along direction u
  const renderPeelFold = useCallback((p: number, u: Point) => {
    const button = buttonRef.current;
    const front = frontRef.current;
    const flapWrap = flapWrapRef.current;
    const flapInner = flapInnerRef.current;
    if (!button || !front || !flapWrap || !flapInner) return;

    currentPeelRef.current = { p, u };

    if (p <= 0.005) {
      front.style.clipPath = 'none';
      flapWrap.style.opacity = '0';
      button.style.setProperty('--crease-alpha', '0');
      button.style.setProperty('--peel-progress', '0');
      return;
    }

    const geom = computeFoldGeometry(p, u);
    front.style.clipPath = geom.frontClip;

    flapWrap.style.opacity = '1';
    flapWrap.style.transformOrigin = geom.flapOrigin;
    flapWrap.style.transform = geom.flapTransform;
    flapInner.style.clipPath = geom.flapClip;

    button.style.setProperty('--peel-progress', p.toFixed(3));
    button.style.setProperty('--crease-angle', `${geom.gradAngleFront.toFixed(1)}deg`);
    button.style.setProperty('--flap-angle', `${geom.gradAngleFlap.toFixed(1)}deg`);
    button.style.setProperty('--crease-pos', `${geom.creasePercent.toFixed(1)}%`);
    button.style.setProperty('--crease-alpha', clamp(p * 3.2, 0, 1).toFixed(3));
  }, []);

  // Smoothly animates the peel fold to target progress
  const animatePeelTo = useCallback(
    (targetP: number, targetU: Point, duration = 0.28, ease = 'power3.out', onDone?: () => void) => {
      peelTweenRef.current?.kill();
      const startP = currentPeelRef.current.p;
      const startU = currentPeelRef.current.u;
      const proxy = { t: 0 };

      peelTweenRef.current = gsap.to(proxy, {
        t: 1,
        duration,
        ease,
        onUpdate() {
          const p = startP + (targetP - startP) * proxy.t;
          // Interpolate unit vector smoothly if peel has already started
          const rawUx = startP > 0.02 ? startU.x + (targetU.x - startU.x) * proxy.t : targetU.x;
          const rawUy = startP > 0.02 ? startU.y + (targetU.y - startU.y) * proxy.t : targetU.y;
          const mag = Math.hypot(rawUx, rawUy) || 1;
          renderPeelFold(p, { x: rawUx / mag, y: rawUy / mag });
        },
        onComplete: onDone,
      });
    },
    [renderPeelFold]
  );

  // IntersectionObserver + periodic static holographic shimmer + mobile gyroscope
  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    const observer = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.4);
        const wasVisible = inViewRef.current;
        inViewRef.current = visible;
        if (visible && !wasVisible && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !holdRef.current) {
          showFoil();
        }
      },
      { threshold: [0, 0.4, 0.7] }
    );
    observer.observe(button);

    // Periodic holographic shimmer in static state
    const idleTimer = window.setInterval(() => {
      if (
        inViewRef.current &&
        !holdRef.current &&
        !document.hidden &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        showFoil();
      }
    }, sticker.idleInterval);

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
      animatePeelTo(0, currentPeelRef.current.u, 0.25);
    };

    // Mobile Accelerometer / Gyroscope holographic shimmer
    let gyroBase: { beta: number; gamma: number } | null = null;
    const gyroCurrent = { x: 50, y: 50 };
    let gyroListening = false;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (!inViewRef.current || holdRef.current?.lifted || event.gamma == null || event.beta == null) return;
      if (!gyroBase) {
        gyroBase = { beta: event.beta, gamma: event.gamma };
      }
      // Recenter baseline slowly so it adapts to how the user holds their phone
      gyroBase.beta += (event.beta - gyroBase.beta) * 0.015;
      gyroBase.gamma += (event.gamma - gyroBase.gamma) * 0.015;

      const dGamma = clamp(event.gamma - gyroBase.gamma, -28, 28);
      const dBeta = clamp(event.beta - gyroBase.beta, -28, 28);

      const targetX = clamp(50 + (dGamma / 28) * 48, 2, 98);
      const targetY = clamp(50 + (dBeta / 28) * 48, 2, 98);

      gyroCurrent.x += (targetX - gyroCurrent.x) * 0.22;
      gyroCurrent.y += (targetY - gyroCurrent.y) * 0.22;

      const motionIntensity = clamp(Math.hypot(dGamma, dBeta) / 16, 0.22, 0.72);

      button.style.setProperty('--foil-x', `${gyroCurrent.x.toFixed(1)}%`);
      button.style.setProperty('--foil-y', `${gyroCurrent.y.toFixed(1)}%`);
      button.style.setProperty('--tilt-x', `${((50 - gyroCurrent.y) * 0.18).toFixed(2)}deg`);
      button.style.setProperty('--tilt-y', `${((gyroCurrent.x - 50) * 0.18).toFixed(2)}deg`);
      button.style.setProperty('--gyro-spot', motionIntensity.toFixed(3));
    };

    const startGyro = () => {
      if (gyroListening || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
      const DOE = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DOE.requestPermission === 'function') {
        DOE.requestPermission()
          .then(state => {
            if (state === 'granted' && !gyroListening) {
              gyroListening = true;
              window.addEventListener('deviceorientation', handleOrientation, { passive: true });
            }
          })
          .catch(() => {});
      } else {
        gyroListening = true;
        window.addEventListener('deviceorientation', handleOrientation, { passive: true });
      }
    };

    if (window.matchMedia('(pointer: coarse)').matches) {
      const DOE = (typeof DeviceOrientationEvent !== 'undefined' ? DeviceOrientationEvent : null) as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      } | null;
      if (DOE && typeof DOE.requestPermission !== 'function') {
        startGyro();
      } else {
        window.addEventListener('touchend', startGyro, { once: true, passive: true });
        window.addEventListener('click', startGyro, { once: true, passive: true });
      }
    }

    window.addEventListener('resize', fitOnResize);
    window.addEventListener('resetPortfolioStickers', resetPosition);
    return () => {
      observer.disconnect();
      window.clearInterval(idleTimer);
      window.removeEventListener('resize', fitOnResize);
      window.removeEventListener('resetPortfolioStickers', resetPosition);
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('touchend', startGyro);
      window.removeEventListener('click', startGyro);
      flashRef.current?.kill();
      peelTweenRef.current?.kill();
      holdRef.current?.detach();
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
    };
  }, [setOffset, showFoil, sticker.idleInterval, animatePeelTo]);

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
    peelTweenRef.current?.kill();
    button.setPointerCapture(event.pointerId);

    const baseAngleRad = readBaseAngleRad(button);
    const cos = Math.cos(-baseAngleRad);
    const sin = Math.sin(-baseAngleRad);

    // Determine which side/corner the user grabbed relative to sticker center
    const grabRelX = (point.x - (rect.left + rect.width / 2)) / (rect.width / 2);
    const grabRelY = (point.y - (rect.top + rect.height / 2)) / (rect.height / 2);
    const localGrabX = grabRelX * cos - grabRelY * sin;
    const localGrabY = grabRelX * sin + grabRelY * cos;
    const grabMag = Math.hypot(localGrabX, localGrabY);

    // Peel inward from the grabbed edge toward center (just like the reference image!)
    const initialUnit =
      grabMag > 0.12
        ? { x: -localGrabX / grabMag, y: -localGrabY / grabMag }
        : { x: 0.707, y: 0.707 };

    function lift() {
      if (hold.lifted) return;
      hold.lifted = true;
      hold.peeling = false;
      suppressClick.current = true;
      button.dataset.peel = 'lifted';

      // Finish rolling the peel flap off (p -> 0) as the sticker pops free under the pointer
      hold.grab = { x: 0, y: 0 };
      placeAt(hold.pointer);

      // Quick wave unroll as the sticker detaches into the air
      animatePeelTo(0.14, hold.localUnit, 0.22, 'back.out(1.6)');
      showFoil();
      carrySticker();
    }

    function move(pointer: globalThis.PointerEvent) {
      if (pointer.pointerId !== hold.id) return;
      hold.pointer = { x: pointer.clientX, y: pointer.clientY };

      if (hold.lifted) return;

      const dx = hold.pointer.x - hold.start.x;
      const dy = hold.pointer.y - hold.start.y;
      const dist = Math.hypot(dx, dy);
      const startDist = isTouch ? PEEL_START_TOUCH : PEEL_START_MOUSE;
      const ripDist = isTouch ? PEEL_RIP_DISTANCE_TOUCH : PEEL_RIP_DISTANCE_MOUSE;

      if (dist < startDist) return;

      // Convert pull vector (dx, dy) into sticker's local space
      const ldx = dx * cos - dy * sin;
      const ldy = dx * sin + dy * cos;
      const lmag = Math.hypot(ldx, ldy) || 1;
      const pullUnit = { x: ldx / lmag, y: ldy / lmag };

      // Blend initial grabbed-edge direction with actual pull vector so pulling from any edge feels natural
      const blend = clamp((dist - startDist) / 28, 0, 1);
      const bx = initialUnit.x * (1 - blend) + pullUnit.x * blend;
      const by = initialUnit.y * (1 - blend) + pullUnit.y * blend;
      const bmag = Math.hypot(bx, by) || 1;
      hold.localUnit = { x: bx / bmag, y: by / bmag };

      // Progress p from 0.18 (initial corner fold) up to 0.86 (rip-off point)
      const rawProgress = clamp((dist - startDist) / (ripDist - startDist), 0, 1);
      const foldProgress = 0.18 + rawProgress * 0.68;
      hold.peelProgress = foldProgress;

      if (!hold.peeling) {
        hold.peeling = true;
        suppressClick.current = true;
        button.dataset.peel = 'peeling';
      }

      if (rawProgress >= 1) {
        lift();
      } else {
        renderPeelFold(foldProgress, hold.localUnit);
        button.style.setProperty('--foil-x', `${clamp(50 + hold.localUnit.x * rawProgress * 45, 5, 95).toFixed(1)}%`);
        button.style.setProperty('--foil-y', `${clamp(50 + hold.localUnit.y * rawProgress * 45, 5, 95).toFixed(1)}%`);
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
      grab: { x: point.x - rect.left - rect.width / 2, y: point.y - rect.top - rect.height / 2 },
      original: offsetRef.current,
      baseAngleRad,
      localUnit: initialUnit,
      peelProgress: 0.18,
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
    button.dataset.peel = 'peeling';
    // Immediately curl the grabbed corner/edge like the reference mockup!
    animatePeelTo(0.2, initialUnit, 0.18, 'power2.out');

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
    if (
      (event.pointerType !== 'mouse' && event.pointerType !== 'pen') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);

    button.style.setProperty('--foil-x', `${(x * 100).toFixed(1)}%`);
    button.style.setProperty('--foil-y', `${(y * 100).toFixed(1)}%`);
    button.style.setProperty('--tilt-x', `${((0.5 - y) * 12).toFixed(2)}deg`);
    button.style.setProperty('--tilt-y', `${((x - 0.5) * 12).toFixed(2)}deg`);

    // Subtle corner peel preview on the edge closest to the cursor
    const baseAngleRad = readBaseAngleRad(button);
    const cos = Math.cos(-baseAngleRad);
    const sin = Math.sin(-baseAngleRad);
    const relX = (x - 0.5) * 2;
    const relY = (y - 0.5) * 2;
    const lx = relX * cos - relY * sin;
    const ly = relX * sin + relY * cos;
    const mag = Math.hypot(lx, ly);

    if (mag > 0.25) {
      const hoverUnit = { x: -lx / mag, y: -ly / mag };
      renderPeelFold(0.14, hoverUnit);
    }
  }

  function resetHover(event: PointerEvent<HTMLButtonElement>) {
    if (holdRef.current) return;
    const button = event.currentTarget;
    button.style.setProperty('--tilt-x', '0deg');
    button.style.setProperty('--tilt-y', '0deg');
    animatePeelTo(0, currentPeelRef.current.u, 0.26, 'power2.out');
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

    // Partial peel: user let go before ripping off -> roll the folded flap back down onto the surface!
    if (!hold.lifted) {
      button.dataset.peel = wasPlaced ? 'placed' : 'resting';
      animatePeelTo(0, hold.localUnit, 0.36, 'back.out(1.4)');
      return;
    }

    if (cancelled) {
      setOffset(hold.original);
      button.dataset.peel = wasPlaced ? 'placed' : 'resting';
      animatePeelTo(0, hold.localUnit, 0.32, 'power3.out');
      return;
    }

    placeAt({ x: hold.pointer.x - hold.grab.x, y: hold.pointer.y - hold.grab.y });
    button.dataset.peel = 'placed';

    // When sticking down to a new place: unroll the folded flap from 0.42 -> 0 like smoothing a sticker down!
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      renderPeelFold(0.42, hold.localUnit);
      animatePeelTo(0, hold.localUnit, 0.42, 'power3.out');
    } else {
      renderPeelFold(0, hold.localUnit);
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
      animatePeelTo(0, currentPeelRef.current.u, 0.25);
      showFoil();
    } else if (event.shiftKey && MOVE_KEYS[event.key]) {
      event.preventDefault();
      const step = MOVE_KEYS[event.key];
      const rect = event.currentTarget.getBoundingClientRect();
      placeAt({ x: rect.left + rect.width / 2 + step.x, y: rect.top + rect.height / 2 + step.y });
      event.currentTarget.dataset.peel = 'placed';
      showFoil();
    }
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0 || !suppressClick.current) {
      showFoil();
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
        onPointerLeave={resetHover}
        onDragStart={event => event.preventDefault()}
        onContextMenu={event => event.preventDefault()}
        onKeyDown={handleKey}
        onClick={handleClick}
        style={{ '--foil-mask': `url("${src}")` } as CSSProperties}
      >
        <span className="foil-sticker__shadow" aria-hidden="true" />
        <span className="foil-sticker__stage">
          {/* Front unpeeled part of the sticker (clipped along the moving fold line) */}
          <span className="foil-sticker__front" ref={frontRef}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width="448" height="448" alt="" draggable={false} />
            <span className="foil-sticker__mask" aria-hidden="true">
              <span className="foil-sticker__spot" />
              <span className="foil-sticker__scan" ref={scanRef} />
            </span>
            <span className="foil-sticker__crease-shadow" aria-hidden="true" />
          </span>

          {/* Mirrored backside paper flap folded over across the fold line (like reference image) */}
          <span className="foil-sticker__flap-wrap" ref={flapWrapRef} aria-hidden="true">
            <span className="foil-sticker__flap-inner" ref={flapInnerRef}>
              <span className="foil-sticker__flap-back" />
            </span>
          </span>
        </span>
      </button>
    </span>
  );
}
