import { paused } from './controls';
import { sound } from './music';

export function heart(target: Element) {
  sound('purr');
  const r = target.getBoundingClientRect();
  const mark = document.createElement('i');
  mark.className = 'pet-heart';
  mark.setAttribute('aria-hidden', 'true');
  mark.style.left = r.left + r.width / 2 + 'px';
  mark.style.top = Math.max(24, r.top) + 'px';
  document.body.append(mark);
  window.setTimeout(() => mark.remove(), 900);
}

export function petals(x = innerWidth / 2, y = innerHeight / 2) {
  if (paused()) return;
  for (let i = 0; i < 24; i++) {
    const p = document.createElement('i');
    p.setAttribute('aria-hidden', 'true');
    p.className = 'petal pixel';
    p.style.cssText = `left:${x}px;top:${y}px;background-position-x:-${(i % 4) * 15}px`;
    document.body.append(p);
    const dx = Math.round((Math.random() - 0.5) * 500);
    const dy = 60 + Math.round(Math.random() * 200);
    p.animate?.(
      [
        { transform: 'none' },
        { transform: `translate(${dx * 0.7}px,-${dy}px)`, offset: 0.42 },
        { transform: `translate(${dx}px,${dy}px)`, opacity: 0 },
      ],
      { duration: 1250 + i * 24, easing: 'steps(16)' },
    );
    window.setTimeout(() => p.remove(), 1850);
  }
}

export function petalCode() {
  const code = 'uuddlrlrba';
  let entered = '';
  return (key: string) => {
    entered = (entered + key[0].toLowerCase()).slice(-code.length);
    if (entered === code) petals();
  };
}

export function mountDelights(signal: AbortSignal) {
  const cats = [...document.querySelectorAll<HTMLElement>('.yuumi')];
  const key = petalCode();
  let timer = 0;
  function wake() {
    window.clearTimeout(timer);
    cats.forEach((c) => c.classList.remove('nap'));
    timer = window.setTimeout(() => cats.forEach((c) => c.classList.add('nap')), 30000);
  }
  wake();
  signal.addEventListener('abort', () => window.clearTimeout(timer));
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || (e.target as Element).closest?.('input,textarea') || !e.key) return;
      wake();
      key(e.key.replace(/^Arrow(?=Up|Down|Left|Right)/, ''));
    },
    { signal },
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      wake();
      const t = (e.target as Element).closest<HTMLElement>('[data-dir],[data-btn]');
      if (t) key(t.dataset.dir || t.dataset.btn!);
    },
    { signal },
  );
  document.addEventListener(
    'pointerover',
    (e) => {
      const hit = (e.target as Element).closest('a,button');
      if (hit && !hit.contains(e.relatedTarget as Node)) sound('select');
      if (hit) wake();
    },
    { signal },
  );
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element).closest('a,button');
      if (!el || el.hasAttribute('data-music')) return;
      if (el.matches('.yuumi,.pet-area')) return heart(el);
      if (el.matches('.hit,.room-ui button')) sound('bell');
      else if (el.matches('.letter')) sound('letter');
      else if (el.matches('.next,.slot,.tab')) sound('page');
      else sound('press');
    },
    { signal },
  );
  const flower = document.querySelector<HTMLElement>('.reading-flower');
  const article = document.querySelector('article');
  if (flower && article) {
    let frame = 0;
    const grow = () => {
      frame = 0;
      const end = article.getBoundingClientRect().bottom + scrollY - innerHeight + 20;
      const progress = end <= 0 || paused() ? 1 : Math.min(1, Math.max(0, scrollY / end));
      flower.style.backgroundPositionX = Math.floor(progress * 4) * 25 + '%';
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(grow);
    };
    window.addEventListener('scroll', schedule, { passive: true, signal });
    window.addEventListener('resize', schedule, { signal });
    document.addEventListener('visibilitychange', schedule, { signal });
    document.querySelector('[data-motion]')?.addEventListener('click', schedule, { signal });
    document.fonts?.ready.then(grow);
    grow();
  }
}
