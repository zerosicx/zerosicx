import { sound } from '../music';
import { paused } from '../controls';

export function journey(from: number, to: number) {
  const gap = Math.abs(to - from);
  const duration = Math.max(180, gap * 1.7);
  return (x: number, dt: number) =>
    x + Math.sign(to - x) * Math.min(Math.abs(to - x), (gap * dt) / duration, 12);
}

export function mountVillage(navigate: (to: HTMLAnchorElement, point: DOMRect) => void, signal?: AbortSignal) {
  const stage = document.querySelector<HTMLElement>('.stage');
  if (!stage) return;
  const links = [...stage.querySelectorAll<HTMLAnchorElement>('.hit')];
  const speech = stage.querySelector<HTMLElement>('.speech')!;
  const go = speech.querySelector('a')!;
  const phone = matchMedia('(max-width:767px)');
  const hero = stage.querySelector<HTMLElement>('.hannah')!;
  const girl = hero.querySelector('span')!;
  const cat = stage.querySelector<HTMLElement>('.yuumi')!;
  let hot = links[1];
  let locked = false,
    dwell = 0,
    follow = 0,
    door = 0;
  const center = (el: HTMLAnchorElement) => Number(el.dataset.door);
  const pos = (x: number, width: number) => `translateX(${(x / width - 0.5) * 100}%)`;
  function actor(element: HTMLElement, width: number) {
    let x = 0,
      destination = 0,
      frame = 0;
    function place(value: number) {
      x = value;
      element.style.transform = pos(value, width);
      if (element === hero) stage!.style.setProperty('--center', (value * 920) / 1440 + 'px');
    }
    function set(value: number) {
      cancelAnimationFrame(frame);
      frame = 0;
      place((destination = value));
      if (element === hero) girl.className = 'girl pixel still';
      else element.classList.remove('trot');
    }
    function walk(to: number, arrive?: () => void) {
      if (paused() || to === x) {
        set(to);
        arrive?.();
        return;
      }
      if (frame && destination === to && !arrive) return;
      cancelAnimationFrame(frame);
      destination = to;
      const advance = journey(x, to);
      const right = to > x;
      if (element === hero) girl.className = 'girl pixel ' + (right ? 'right' : 'left');
      else {
        element.classList.add('trot');
        element.classList.toggle('right', right);
      }
      let last = performance.now();
      function tick(now: number) {
        if (paused()) {
          set(to);
          arrive?.();
          return;
        }
        place(advance(x, Math.max(0, now - last)));
        if (element === hero && Math.floor(now / 215) !== Math.floor(last / 215)) sound('step');
        last = now;
        if (Math.abs(to - x) < 0.01) {
          set(to);
          arrive?.();
        } else frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    return { walk, set, position: () => x };
  }
  const hannah = actor(hero, 135),
    yuumi = actor(cat, 105);
  function select(link: HTMLAnchorElement) {
    if (hot === link) return;
    window.clearTimeout(dwell);
    hot.classList.remove('selected');
    hot = link;
    hot.classList.add('selected');
    const { name, line, go: label } = link.dataset;
    speech.querySelector('strong')!.textContent = name!;
    const paragraph = speech.querySelector('p')!;
    paragraph.textContent = line!;
    if (!paused())
      paragraph.animate?.([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], {
        duration: 700,
        easing: 'steps(26)',
      });
    go.href = link.href;
    go.querySelector('.face')!.textContent = label!;
  }
  function travel(enter = false) {
    const dest = center(hot);
    const behind = dest + (dest < hannah.position() ? 112 : -112);
    window.clearTimeout(follow);
    follow = window.setTimeout(() => yuumi.walk(behind), paused() ? 0 : 260);
    hannah.walk(
      dest,
      enter
        ? () => {
            sound('door');
            hot.classList.add('open');
            stage!.classList.add('entering');
            girl.className = 'girl pixel up';
            door = window.setTimeout(
              () => navigate(hot, hot.querySelector('.house')!.getBoundingClientRect()),
              paused() ? 0 : 600,
            );
          }
        : undefined,
    );
  }
  function look(link: HTMLAnchorElement) {
    if (locked || (link === hot && (dwell || center(link) === hannah.position()))) return;
    select(link);
    dwell = window.setTimeout(() => {
      dwell = 0;
      travel();
    }, 120);
  }
  function enter(e: MouseEvent, link: HTMLAnchorElement) {
    if (e.button || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey || link.origin !== location.origin) return;
    e.preventDefault();
    if (locked) return;
    locked = true;
    select(link);
    window.clearTimeout(dwell);
    history.replaceState({ ...history.state, door: link.dataset.id }, '');
    travel(true);
  }
  function restore() {
    locked = false;
    window.clearTimeout(dwell);
    window.clearTimeout(follow);
    window.clearTimeout(door);
    stage!.classList.remove('entering');
    hot.classList.remove('open');
    const prev =
      history.state?.door || (document.referrer && new URL(document.referrer).pathname.split('/')[1]);
    select(links.find((l) => l.dataset.id === prev) ?? links[1]);
    hannah.set(center(hot));
    yuumi.set(center(hot) - 112);
  }
  for (const link of links) {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') look(link);
    });
    link.addEventListener('pointerleave', () => {
      if (!locked && link === hot && document.activeElement !== link) {
        window.clearTimeout(dwell);
        dwell = 0;
      }
    });
    link.addEventListener('focus', () => look(link));
    link.addEventListener('click', (e) => enter(e, link));
  }
  go.addEventListener('click', (e) => enter(e, hot));
  let frame = 0,
    x = 0;
  stage.addEventListener('pointermove', (e) => {
    if (locked || paused() || phone.matches || e.pointerType === 'touch') return;
    x = e.clientX;
    if (!frame)
      frame = requestAnimationFrame(() => {
        stage.style.setProperty('--m', (x / stage.clientWidth - 0.5).toFixed(3));
        frame = 0;
      });
  });
  window.addEventListener(
    'pageshow',
    (e) => {
      if (e.persisted) restore();
    },
    { signal },
  );
  signal?.addEventListener('abort', restore);
  restore();
}
