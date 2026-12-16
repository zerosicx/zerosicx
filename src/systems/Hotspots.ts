import type Phaser from 'phaser';
import type { Hotspot } from '../data/room';
import { isTouchDevice } from './Gamepad';

/** Invisible buttons over the scene: brackets, a name plate, and one click to walk there. */
export class Hotspots {
  readonly overlay = document.createElement('div');
  private buttons = new Map<string, HTMLButtonElement>();
  private hover = '';
  private last = '';
  constructor(
    private scene: Phaser.Scene,
    private use: (id: string) => void,
  ) {
    this.overlay.className = 'room-ui';
    document.getElementById('screen')!.append(this.overlay);
    scene.events.once('shutdown', () => this.overlay.remove());
  }

  draw(targets: Hotspot[], active: string) {
    const cam = this.scene.cameras.main;
    const { x, y, width, height } = cam.worldView;
    const chosen = this.hover || active;
    for (const obj of targets) {
      const [left, top, w, h] = obj.box;
      let btn = this.buttons.get(obj.id);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', obj.title);
        btn.innerHTML =
          '<b></b><b></b><b></b><b></b><span class="plate lift"><span class="ink m"><span class="m"></span></span></span>';
        btn.querySelector('.m>.m')!.textContent = obj.title + (isTouchDevice() ? ' · A' : ' · Space');
        btn.onpointerenter = (e) => {
          if (e.pointerType !== 'touch') this.hover = obj.id;
        };
        btn.onfocus = () => {
          this.hover = obj.id;
        };
        btn.onpointerleave = btn.onblur = () => {
          this.hover = '';
        };
        btn.onclick = () => {
          this.hover = '';
          this.use(obj.id);
          btn!.blur();
        };
        this.buttons.set(obj.id, btn);
        this.overlay.prepend(btn);
      }
      if (this.last !== chosen || !btn.style.width) btn.classList.toggle('on', chosen === obj.id);
      const style = `left:${((left - x) * 100) / width}%;top:${((top - y) * 100) / height}%;width:${(w * 100) / width}%;height:${(h * 100) / height}%`;
      if (btn.dataset.pos !== style) {
        btn.style.cssText = style;
        btn.dataset.pos = style;
        btn.hidden = left + w < x || left > x + width || top + h < y || top > y + height;
      }
    }
    this.last = chosen;
  }
}
