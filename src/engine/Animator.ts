export type EasingFn = (t: number) => number;

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export interface TweenOptions {
  from: number;
  to: number;
  durationMs: number;
  ease?: EasingFn;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}

export class Animator {
  private rafId: number | null = null;

  isRunning(): boolean {
    return this.rafId !== null;
  }

  cancel(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  animate(options: TweenOptions): void {
    this.cancel();

    const { from, to, durationMs, onUpdate, onComplete } = options;
    const ease = options.ease ?? easeOutCubic;

    if (prefersReducedMotion() || durationMs <= 0 || Math.abs(to - from) < 1e-6) {
      onUpdate(to);
      onComplete?.();
      return;
    }

    const startTime = performance.now();

    const tick = (now: number): void => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = ease(progress);
      const current = from + (to - from) * eased;

      onUpdate(current);

      if (progress < 1) {
        this.rafId = window.requestAnimationFrame(tick);
      } else {
        this.rafId = null;
        onUpdate(to);
        onComplete?.();
      }
    };

    this.rafId = window.requestAnimationFrame(tick);
  }
}
