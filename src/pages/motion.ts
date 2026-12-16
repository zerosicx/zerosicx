import { paint } from './frames';
import { mountControls } from '../controls';
export function mountMotion(signal?: AbortSignal) {
  const { stop, run, isPaused } = mountControls(signal);
  function animate(host: HTMLElement, img: HTMLImageElement, name: string, link?: HTMLElement) {
    if (!window.IntersectionObserver) return;
    const still = document.createElement('canvas');
    const canvas = document.createElement('canvas');
    canvas.width = still.width = Number(img.getAttribute('width'));
    canvas.height = still.height = Number(img.getAttribute('height'));
    const base = still.getContext('2d');
    const ctx = canvas.getContext('2d');
    if (!base || !ctx || !canvas.width) return;
    base.imageSmoothingEnabled = ctx.imageSmoothingEnabled = false;
    base.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.setAttribute('aria-hidden', 'true');
    let visible = false;
    let engaged = !link;
    let timer = 0;
    let frame = 0;
    function halt() {
      clearInterval(timer);
      timer = 0;
      canvas.remove();
      img.style.opacity = '';
    }
    function tick() {
      try {
        paint(ctx!, still, name, frame++);
      } catch {
        halt();
      }
    }
    function update() {
      if (!engaged || !visible || document.hidden || isPaused()) return halt();
      if (timer) return;
      host.append(canvas);
      if (link) img.style.opacity = '0';
      timer = window.setInterval(tick, 125);
      tick();
    }
    if (link) {
      const engage = () => {
        engaged = true;
        update();
      };
      const release = () => {
        engaged = false;
        frame = 0;
        halt();
      };
      link.addEventListener('pointerenter', engage);
      link.addEventListener('focus', engage);
      link.addEventListener('pointerleave', release);
      link.addEventListener('blur', release);
    }
    run.add(update);
    stop.add(halt);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(host);
    signal?.addEventListener('abort', () => observer.disconnect());
  }

  for (const img of document.querySelectorAll<HTMLImageElement>('.scene img')) {
    const host = img.parentElement!;
    function loaded() {
      if (!img.naturalWidth) {
        return;
      }
      const name = host.dataset.scene!;
      animate(host, img, name, name === 'flower' ? host.parentElement! : undefined);
    }
    if (img.complete) loaded();
    else {
      img.addEventListener('load', loaded, { once: true });
      img.addEventListener('error', loaded, { once: true });
    }
  }
}
