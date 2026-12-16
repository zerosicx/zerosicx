import { paused } from '../controls';
import { sound } from '../music';
import { clearing, lawnHeight, pathX } from './meadow';

export function selection(tags: string[][], topic: string, limit: number) {
  const matches = tags.flatMap((names, i) => (!topic || names.includes(topic) ? [i] : []));
  const visible = matches.slice(0, limit);
  return { visible, total: matches.length, more: Math.min(10, matches.length - visible.length) };
}

export function enhanceGarden(signal?: AbortSignal) {
  const meadow = document.querySelector<HTMLElement>('.meadow');
  if (!meadow) return;
  const filters = document.querySelector<HTMLElement>('.filters');
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  const more = document.querySelector<HTMLElement>('.more')!;
  const rows = [...meadow.querySelectorAll<HTMLElement>('.letters li')];
  const tags = rows.map((row) => JSON.parse(row.dataset.tags!));
  const cat = meadow.querySelector<HTMLElement>('.yuumi')!;
  const saved = history.state?.garden;
  let topic =
    saved?.topic ?? buttons.find((b) => b.dataset.filter === filters?.dataset.topic)?.dataset.filter ?? '';
  let limit = saved?.limit ?? 10;
  function update() {
    const result = selection(tags, topic, limit);
    rows.forEach((row, index) => {
      const i = result.visible.indexOf(index);
      row.hidden = i < 0;
      if (i < 0) return;
      const { x, y } = clearing(i, result.visible.length);
      row.style.setProperty('--x', x + 'px');
      row.style.setProperty('--y', y + 'px');
    });
    meadow!.style.setProperty('--height', lawnHeight(result.visible.length) + 'px');
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === topic)));
    more.hidden = !result.more;
    more.querySelector('[role=status]')!.textContent = `Showing ${result.visible.length} of ${result.total}`;
    return result.visible;
  }
  for (const b of buttons)
    b.onclick = () => {
      topic = b.dataset.filter!;
      limit = 10;
      update();
    };
  more.querySelector('button')!.onclick = () => {
    limit += 10;
    const visible = update();
    rows[visible[limit - 10]].querySelector('a')!.focus();
  };
  if (filters) filters.hidden = false;
  update();
  for (const row of rows) {
    const a = row.querySelector('a')!;
    a.onclick = (e) => {
      if (e.metaKey || e.ctrlKey || e.button || e.shiftKey || e.altKey) return;
      const state = { letter: a.id, garden: { topic, limit }, y: window.scrollY };
      history.replaceState({ ...history.state, ...state }, '');
      try {
        sessionStorage.setItem('garden-return', JSON.stringify(state));
      } catch {}
    };
  }
  let returning = history.state;
  if (!returning?.letter && document.referrer.includes('/garden/')) {
    try {
      returning = JSON.parse(sessionStorage.getItem('garden-return') || 'null');
    } catch {}
  }
  if (returning?.letter && document.getElementById(returning.letter)) {
    topic = returning.garden.topic;
    limit = returning.garden.limit;
    update();
    const letter = document.getElementById(returning.letter)!;
    letter.focus({ preventScroll: true });
    window.scrollTo(0, returning.y);
  }
  let frame = 0,
    lastX = 0,
    lastY = -1,
    timer = 0;
  function follow() {
    frame = 0;
    if (paused()) return;
    const rect = meadow!.getBoundingClientRect();
    if (rect.top > innerHeight || rect.bottom < 0) return;
    const y = Math.min(rect.height - cat.offsetHeight, Math.max(0, innerHeight * 0.56 - rect.top));
    const x = pathX(y + cat.offsetHeight * 0.92, rect.height);
    cat.style.transform = `translateX(${x}px)`;
    if (lastY >= 0 && lastY !== y) {
      cat.classList.add('trot');
      cat.classList.remove('nap');
      if (x !== lastX) cat.classList.toggle('right', x > lastX);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => cat.classList.remove('trot'), 160);
    }
    lastX = x;
    lastY = y;
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(follow);
  };
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', onScroll, { signal });
  follow();
  const wish = document.querySelector<HTMLButtonElement>('.wish')!;
  wish.onclick = () => {
    sound('bell');
    wish.querySelector('[role=status]')!.textContent = 'Your wish is in the water.';
    if (paused()) return;
    const coin = document.createElement('i');
    coin.className = 'coin';
    wish.append(coin);
    window.setTimeout(() => coin.remove(), 1500);
  };
  let gust = 0;
  meadow.addEventListener('pointermove', (e) => {
    if (paused() || e.pointerType === 'touch' || e.timeStamp - gust < 130) return;
    gust = e.timeStamp;
    requestAnimationFrame(() => {
      const rect = meadow.getBoundingClientRect();
      const fleck = document.createElement('i');
      fleck.className = 'stir pixel';
      fleck.style.left = e.clientX - rect.left + 'px';
      fleck.style.top = e.clientY - rect.top + 'px';
      meadow.append(fleck);
      window.setTimeout(() => fleck.remove(), 760);
    });
  });
}
