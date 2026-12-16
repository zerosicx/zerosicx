import { preference } from './preference';

export function mountControls(signal?: AbortSignal) {
  const button = document.querySelector<HTMLButtonElement>('[data-motion]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const stop = new Set<() => void>();
  const run = new Set<() => void>();
  let paused = preference('motion') === 'paused';

  const isPaused = () => paused || reduced.matches;

  function sync() {
    const off = isPaused();
    document.documentElement.classList.toggle('paused', off);
    document.documentElement.classList.toggle('asleep', document.hidden);
    button.querySelector('.face span')!.textContent = reduced.matches ? 'Reduced' : off ? '▶' : 'Ⅱ';
    button.setAttribute(
      'aria-label',
      reduced.matches ? 'Reduced motion enabled on device' : off ? 'Resume motion' : 'Pause motion',
    );
    button.setAttribute('aria-pressed', String(off));
    button.disabled = reduced.matches;
    button.title = reduced.matches
      ? 'Reduced motion is enabled on your device'
      : button.getAttribute('aria-label')!;
    // CSS rules do not stop script-driven speech, slot and petal effects.
    if (off || document.hidden) {
      for (const animation of document.getAnimations?.() ?? []) {
        if (animation.constructor.name === 'Animation') animation.cancel();
      }
    }
    for (const update of off || document.hidden ? stop : run) update();
  }
  button.onclick = () => {
    paused = !paused;
    preference('motion', paused ? 'paused' : 'on');
    sync();
  };
  reduced.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  window.addEventListener(
    'pageshow',
    () => {
      paused = preference('motion') === 'paused';
      sync();
    },
    { signal },
  );
  sync();
  button.parentElement!.hidden = false;
  document.addEventListener(
    'click',
    (e) => {
      const hit = (e.target as Element).closest('.btn');
      if (!hit || isPaused()) return;
      hit.classList.add('release');
      setTimeout(() => hit.classList.remove('release'), 155);
    },
    { signal },
  );
  signal?.addEventListener('abort', () => stop.forEach((halt) => halt()));
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver((items) => {
      for (const item of items) item.target.classList.toggle('offstage', !item.isIntersecting);
    });
    signal?.addEventListener('abort', () => observer.disconnect());
    document.querySelectorAll('.yuumi,.scene,.letter,.stage,.ribbon').forEach((el) => observer.observe(el));
  }
  return { run, stop, isPaused };
}

export const paused = () => document.documentElement.classList.contains('paused') || document.hidden;
