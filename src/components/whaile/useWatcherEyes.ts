import { useEffect, type RefObject } from 'react';
import { clamp, projectEye, springStep } from './watcherPhysics';

/** One animation driver owns gaze/blinks; React never receives pointer positions. */
export function useWatcherEyes(wrapper: RefObject<HTMLSpanElement>, interactive: boolean, revision: unknown) {
  useEffect(() => {
    const host = wrapper.current;
    if (!host) return;
    const eyes = Array.from(host.querySelectorAll<SVGGraphicsElement>('.mo-eye > path'));
    if (eyes.length !== 2) return;
    const centers = eyes.map(eye => {
      const b = eye.getBBox();
      eye.style.animation = 'none';
      eye.style.transformBox = 'view-box';
      eye.style.transformOrigin = '0 0';
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    });
    const group = host.querySelector<SVGGElement>('.mo-eyes');
    if (group) { group.style.animation = 'none'; group.style.translate = 'none'; }
    let bounds = host.getBoundingClientRect();
    const measure = () => { bounds = host.getBoundingClientRect(); };
    let boundsDirty = false;
    let lastMeasure = 0;
    let pendingPointer: { x: number; y: number } | null = null;
    const resize = new ResizeObserver(() => { boundsDirty = true; });
    resize.observe(host);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    let scrolling = false;
    const coarseScroll = window.matchMedia('(pointer: coarse)').matches;
    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let previous = 0;
    let clock = 0;
    let blinkAt = 3 + Math.random() * 3;
    let blinkStart = -1;
    let x = 0, y = 0, vx = 0, vy = 0;
    const target = { x: 0, y: 0 };
    const centerX = (centers[0].x + centers[1].x) / 2;
    const radius = 18;
    const tick = (now: number) => {
      frame = 0;
      if (!interactive || scrolling || !visible || document.hidden || reduced.matches) return;
      const dt = previous ? Math.min((now - previous) / 1000, 1 / 30) : 1 / 60;
      previous = now;
      // Coalesce pointer events, read before SVG writes, never measure on scroll.
      if (pendingPointer) {
        if (boundsDirty || now - lastMeasure >= 120) {
          measure(); lastMeasure = now; boundsDirty = false;
        }
        target.x = clamp((pendingPointer.x - bounds.left - bounds.width / 2) / Math.max(bounds.width * 2, 1), -0.92, 0.92);
        target.y = clamp((pendingPointer.y - bounds.top - bounds.height / 2) / Math.max(bounds.height * 2, 1), -0.92, 0.92);
        pendingPointer = null;
      }
      clock += dt;
      const xs = springStep(x, vx, target.x, dt), ys = springStep(y, vy, target.y, dt);
      x = xs.position; vx = xs.velocity; y = ys.position; vy = ys.velocity;
      if (clock >= blinkAt && blinkStart < 0) blinkStart = clock;
      const progress = blinkStart < 0 ? 0 : clamp((clock - blinkStart) / 0.22, 0, 1);
      const lid = 1 - 0.9 * Math.sin(progress * Math.PI);
      if (progress >= 1) { blinkStart = -1; blinkAt = clock + 3 + Math.random() * 4; }
      eyes.forEach((eye, i) => {
        const c = centers[i];
        const base = (c.x - centerX) / radius;
        const p = projectEye(base, x * 0.72, y * 0.55);
        const resting = projectEye(base, 0, 0);
        eye.style.transform = `translate(${centerX + p.x * radius}px, ${c.y + p.y * radius}px) rotate(${p.tilt}deg) scale(${p.sx / resting.sx}, ${p.sy / resting.sy * lid}) translate(${-c.x}px, ${-c.y}px)`;
      });
      frame = requestAnimationFrame(tick);
    };
    const update = () => {
      cancelAnimationFrame(frame); frame = 0; previous = 0;
      if (interactive && !scrolling && visible && !document.hidden && !reduced.matches) { boundsDirty = true; frame = requestAnimationFrame(tick); }
      if (reduced.matches || !interactive) eyes.forEach(eye => { eye.style.transform = 'none'; });
    };
    // Capture nested inertial scrolling without reading layout or updating React.
    const pauseForScroll = () => {
      if (!interactive) return;
      scrolling = true;
      cancelAnimationFrame(frame); frame = 0; previous = 0;
      pendingPointer = null;
      host.classList.add('whaile-scroll-paused');
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        scrolling = false;
        host.classList.remove('whaile-scroll-paused');
        vx = 0; vy = 0;
        update();
      }, coarseScroll ? 450 : 180);
    };
    const pointer = (e: PointerEvent) => {
      if (!interactive || scrolling || !visible || document.hidden) return;
      if (e.type === 'pointerdown') boundsDirty = true;
      pendingPointer = { x: e.clientX, y: e.clientY };
    };
    const reset = () => { pendingPointer = null; target.x = 0; target.y = 0; };
    const observer = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; update(); });
    observer.observe(host);
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('pointerdown', pointer, { passive: true });
    window.addEventListener('pointercancel', reset, { passive: true });
    window.addEventListener('scroll', pauseForScroll, { passive: true, capture: true });
    window.addEventListener('touchmove', pauseForScroll, { passive: true, capture: true });
    document.addEventListener('visibilitychange', update);
    reduced.addEventListener('change', update);
    update();
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect();
      if (resumeTimer) clearTimeout(resumeTimer);
      host.classList.remove('whaile-scroll-paused');
      window.removeEventListener('scroll', pauseForScroll, true);
      window.removeEventListener('touchmove', pauseForScroll, true);
      window.removeEventListener('pointermove', pointer);
      window.removeEventListener('pointerdown', pointer);
      window.removeEventListener('pointercancel', reset);
      document.removeEventListener('visibilitychange', update);
      reduced.removeEventListener('change', update);
      eyes.forEach(eye => { eye.style.transform = ''; eye.style.animation = ''; });
    };
  }, [wrapper, interactive, revision]);
}