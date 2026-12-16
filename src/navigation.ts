import { paused } from './controls';
import { mountDelights } from './delights';
import { mountMusic } from './music';

type Mount = (signal: AbortSignal) => void;
const mounts = new Map<boolean, Mount>();
let lifetime = new AbortController();
let busy = false,
  guard = 0;
let installed = false,
  softHistory = false;
let mountedPath = location.pathname;
const root = document.documentElement;
const musicOn = () => document.querySelector('[data-music][aria-pressed=true]');
const native = () => 'onpageswap' in window && 'onpagereveal' in window && !!document.startViewTransition;
function remember(key: string, value?: string) {
  try {
    if (value !== undefined) sessionStorage.setItem(key, value);
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function origin(point?: DOMRect) {
  const selected = document.querySelector('.hit.selected .house')?.getBoundingClientRect();
  const box = point ?? selected;
  const hero = document.querySelector('.hannah')?.getBoundingClientRect();
  const xy =
    box && box.width
      ? `${hero ? hero.left + hero.width / 2 : box.left + box.width / 2}px ${box.top + box.height * 0.78}px`
      : '50% 50%';
  if (box?.width) remember('iris', xy);
  const door = remember('iris') || xy;
  root.style.setProperty('--exit', document.body.classList.contains('street') ? door : xy);
  root.style.setProperty('--arrival', document.body.classList.contains('street') ? '50% 50%' : door);
}
function reset() {
  busy = false;
  root.classList.remove('closing', 'opening', 'zoom-letter');
  document.querySelectorAll<HTMLElement>('[data-zoom]').forEach((el) => el.removeAttribute('data-zoom'));
}
function reveal() {
  reset();
  if (paused()) return;
  root.style.setProperty(
    '--arrival',
    document.body.classList.contains('street') ? remember('iris') || '50% 50%' : '50% 50%',
  );
  root.classList.add('opening');
  window.setTimeout(reset, 720);
}
const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

// Keep the running Web Audio clock alive during local visits. Only import the
// destination's own application entry after its generated document is ready.
async function swap(url: URL, letter: boolean, historyVisit = false) {
  const response = await fetch(url.href, { signal: AbortSignal.timeout(1350) });
  if (!response.ok || new URL(response.url).origin !== location.origin) throw Error('Navigation failed');
  const next = new DOMParser().parseFromString(await response.text(), 'text/html');
  const game = url.pathname === '/';
  const script = next.querySelector<HTMLScriptElement>('script[type=module][src]:not([src*="@vite"])');
  if (
    !script ||
    !next.querySelector('[data-music]') ||
    new URL(script.src, location.href).origin !== location.origin
  )
    throw Error('Missing entry');
  const styles = [...next.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')];
  const old = [...document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]')];
  const added = styles.filter((link) => !old.some((prev) => prev.href === link.href));
  const loading = added.map(
    (link) =>
      new Promise<void>((resolve, reject) => {
        link.media = 'print';
        link.onload = () => resolve();
        link.onerror = reject;
        document.head.append(link);
      }),
  );
  if (!mounts.has(game)) await import(/* @vite-ignore */ script.src);
  await Promise.all(loading);
  // A second Back press has already moved on. The newer visit finishes the job.
  if (historyVisit && location.href !== url.href) return;
  if (!busy || !mounts.has(game)) throw Error('Visit cancelled');
  const update = () => {
    lifetime.abort();
    lifetime = new AbortController();
    old
      .filter((link) => !styles.some((nextLink) => nextLink.href === link.href))
      .forEach((link) => link.remove());
    added.forEach((link) => (link.media = 'all'));
    document.title = next.title;
    document.head.querySelectorAll('meta[property],meta[name=description]').forEach((tag) => tag.remove());
    document.head.append(...next.head.querySelectorAll('meta[property],meta[name=description]'));
    next.body.querySelectorAll('script').forEach((tag) => tag.remove());
    document.body.replaceWith(next.body);
    softHistory = true;
    const from = mountedPath.split('/')[1] || 'world';
    if (!historyVisit) history.pushState({ musical: true, door: from }, '', url.href);
    mountedPath = url.pathname;
    window.scrollTo(0, 0);
    mounts.get(game)!(lifetime.signal);
    mountMusic();
    mountDelights(lifetime.signal);
    if (letter)
      (document.querySelector('.reading') ?? document.activeElement?.closest('.letter'))?.setAttribute(
        'data-zoom',
        '',
      );
  };
  if (document.startViewTransition && !paused()) {
    const transition = document.startViewTransition(update);
    await transition.updateCallbackDone;
    void transition.finished.then(reset, reset);
  } else {
    update();
    reveal();
  }
}
export async function visit(link: HTMLAnchorElement, point?: DOMRect) {
  if (busy) return;
  busy = true;
  const url = new URL(link.href);
  const letter =
    link.classList.contains('letter') || (!!document.querySelector('.reading') && url.pathname === '/garden/');
  const musical = !!musicOn();
  const fallback = musical ? !document.startViewTransition : !native();
  origin(point);
  if (letter && !paused()) {
    const target = link.classList.contains('letter') ? link : document.querySelector('.reading');
    target?.setAttribute('data-zoom', '');
    root.classList.add('zoom-letter');
  }
  guard = window.setTimeout(() => location.assign(url.href), 1500);
  try {
    if (fallback && !paused() && !letter) {
      root.classList.add('closing');
      await delay(660);
      remember('open', String(Date.now()));
    }
    if (musical) {
      await swap(url, letter);
      remember('open', '');
      window.clearTimeout(guard);
    } else location.assign(url.href);
  } catch {
    location.assign(url.href);
  }
}

export function register(game: boolean, mount: Mount) {
  mounts.set(game, mount);
  if (installed) return;
  installed = true;
  mount(lifetime.signal);
  mountMusic();
  mountDelights(lifetime.signal);
  if (Date.now() - Number(remember('open')) < 5000) reveal();
  remember('open', '');
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (
      !link ||
      e.defaultPrevented ||
      link.target ||
      link.hasAttribute('download') ||
      e.button ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey
    )
      return;
    if (
      link.origin !== location.origin ||
      link.hash ||
      link.pathname === location.pathname ||
      !/^\/(?:village\/|resources\/.*|garden\/.*)?$/.test(link.pathname)
    )
      return;
    e.preventDefault();
    void visit(link);
  });
  window.addEventListener('pagehide', () => {
    window.clearTimeout(guard);
  });

  window.addEventListener('pageshow', (e) => {
    if (e.persisted) reset();
  });
  window.addEventListener('popstate', () => {
    if (!softHistory || mountedPath === location.pathname) return;
    if (!musicOn()) return location.reload();
    reset();
    busy = true;
    origin();
    const letter = !!document.querySelector('.reading') || !!history.state?.letter;
    if (letter) {
      root.classList.add('zoom-letter');
      document.querySelector('.reading')?.setAttribute('data-zoom', '');
    }
    void swap(new URL(location.href), letter, true).catch(() => location.reload());
  });
  window.addEventListener('pageswap', (event) => {
    if (paused())
      (
        event as unknown as PageTransitionEvent & { viewTransition?: ViewTransition }
      ).viewTransition?.skipTransition();
    if (!busy) origin();
  });
  window.addEventListener('pagereveal', (event) => {
    const transition = (event as unknown as PageTransitionEvent & { viewTransition?: ViewTransition })
      .viewTransition;
    if (!transition) return;
    if (paused()) return transition.skipTransition();
    const street = document.body.classList.contains('street');
    const door = remember('iris') || '50% 50%';
    root.style.setProperty('--exit', street ? '50% 50%' : door);
    root.style.setProperty('--arrival', street ? door : '50% 50%');
    const target = document.querySelector('.reading') ?? document.getElementById(history.state?.letter || '');
    if (target) {
      root.classList.add('zoom-letter');
      target.setAttribute('data-zoom', '');
    }
    void transition.finished.then(reset, reset);
  });
}
