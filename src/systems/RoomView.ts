import Phaser from 'phaser';
import type { Hotspot } from '../data/room';
import { preference } from '../music';
import { paused } from '../controls';
import { isTouchDevice } from './Gamepad';

export const layers: Record<string, number> = {
  bed: 774,
  head: 557,
  blanket: 773,
  chair: 464, // anyone seated is drawn at 465, between the chair and its back
  'chair-back': 466,
  tea: 702,
  basket: 796,
  plant: 470,
  palm: 796,
  leaves: 394,
};

export class RoomView {
  private light = document.querySelector<HTMLButtonElement>('[data-light]')!;
  private night = new Date().getHours() < 5 || preference('lights') === 'night';
  private overlay = document.createElement('div');
  private buttons = new Map<string, HTMLButtonElement>();
  private beam: Phaser.GameObjects.Graphics;
  private darkness: Phaser.GameObjects.Rectangle;
  private pools: Phaser.GameObjects.Graphics;
  private motes: Phaser.GameObjects.Rectangle[];
  private level = 0;
  private stars: Phaser.GameObjects.Graphics;
  private furniture = new Map<string, Phaser.GameObjects.Image>();
  private shadows: Phaser.GameObjects.Ellipse[] = [];
  private hover = '';
  private last = '';
  constructor(
    private scene: Phaser.Scene,
    private use: (id: string) => void,
  ) {
    scene.add.image(0, 0, 'bedroom').setOrigin(0).setScale(2);
    for (const [key, depth] of Object.entries(layers)) {
      this.furniture.set(
        key,
        scene.add
          .image(0, 0, 'layer-' + key)
          .setOrigin(0)
          .setScale(2)
          .setDepth(depth)
          .setVisible(key !== 'blanket'),
      );
    }
    this.overlay.className = 'room-ui';
    document.getElementById('screen')!.append(this.overlay);
    this.beam = scene.add.graphics().setDepth(1);
    this.beam.fillStyle(0xfff0b8, 0.2).fillPoints(
      [
        { x: 492, y: 386 },
        { x: 668, y: 386 },
        { x: 690, y: 596 },
        { x: 470, y: 596 },
      ],
      true,
    );
    this.motes = Array.from({ length: 6 }, (_, i) =>
      scene.add.rectangle(0, 0, i < 4 ? 4 : 6, i < 4 ? 4 : 6, 0xfff6d8).setDepth(399),
    );
    this.darkness = scene.add
      .rectangle(0, 0, 1152, 864, 0x6a5aa8)
      .setOrigin(0)
      .setDepth(920)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.pools = scene.add.graphics().setDepth(921).setBlendMode(Phaser.BlendModes.SCREEN);
    for (const [x, y, r, c] of [
      [398, 248, 260, 0xffb769],
      [955, 265, 155, 0x84d7fc],
    ]) {
      for (const [radius, alpha] of [
        [1, 0.03],
        [0.86, 0.04],
        [0.72, 0.05],
        [0.58, 0.065],
        [0.46, 0.08],
        [0.34, 0.09],
        [0.23, 0.115],
        [0.13, 0.15],
      ]) {
        this.pools.fillStyle(c, alpha).fillCircle(x, y, r * radius);
      }
    }
    this.clock = scene.add.graphics().setDepth(304);
    this.stars = scene.add.graphics().setDepth(924).fillStyle(0xfff6de);
    for (const [x, y] of [
      [543, 153],
      [595, 127],
      [615, 187],
      [556, 219],
      [607, 225],
    ]) {
      this.stars.fillRect(x - 4, y, 10, 2).fillRect(x, y - 4, 2, 10);
    }
    this.level = Number(this.night);
    this.light.hidden = false;
    this.light.onclick = () => {
      this.night = !this.night;
      preference('lights', this.night ? 'night' : 'day');
      this.label();
    };
    this.label();
    scene.events.once('shutdown', () => {
      this.overlay.remove();
      this.light.hidden = true;
      this.light.onclick = null;
      document.body.classList.remove('in-room', 'night');
    });
    document.body.classList.add('in-room');
  }
  private label() {
    this.light.querySelector('.face')!.textContent = this.night ? 'Turn on the sun' : 'Turn down the lights';
    this.light.setAttribute('aria-pressed', String(this.night));
    document.body.classList.toggle('night', this.night);
  }
  showCompletion() {
    const badge = document.createElement('div');
    badge.className = 'room-complete ink m';
    badge.setAttribute('role', 'status');
    badge.innerHTML = '<span class="m">9 of 9</span>';
    this.overlay.append(badge);
    this.scene.time.delayedCall(2200, () => badge.remove());
  }

  yawn(host: Phaser.GameObjects.Sprite) {
    // The closed-eye frame stays anchored at the desk. Add a tiny opening mouth.
    const startX = host.x;
    const mouth = this.scene.add.graphics().setDepth(465.5).setName('yawn');
    const draw = (height: number) => {
      if (paused() || host.anims.isPlaying || host.x !== startX) return mouth.clear();
      mouth
        .clear()
        .fillStyle(0x642b4b)
        .fillRect(host.x - 4, host.y - 4, 9, height);
      if (height > 3) mouth.fillStyle(0xef86a4).fillRect(host.x - 1, host.y + height - 7, 3, 3);
    };
    [3, 6, 9, 9, 6, 3].forEach((height, i) => this.scene.time.delayedCall(110 + i * 145, () => draw(height)));
    this.scene.time.delayedCall(1010, () => mouth.destroy());
  }

  tuck(active: boolean) {
    this.furniture.get('blanket')!.setVisible(active);
  }

  draw(
    time: number,
    dt: number,
    actors: Phaser.GameObjects.Sprite[],
    targets: Hotspot[],
    active: string,
    sleeping: boolean,
  ) {
    const still = paused();
    this.level = still
      ? Number(this.night)
      : Phaser.Math.Clamp(this.level + (this.night ? dt : -dt) / 600, 0, 1);
    const shade = Math.round(this.level * 6) / 6;
    this.drawClock();
    this.stars.setAlpha(shade);
    this.darkness.setAlpha(shade);
    this.pools.setAlpha(shade * (still || time % 3270 < 3020 ? 1 : 0.93));
    this.beam.setAlpha((1 - shade) * (still ? 0.6 : 0.65 + Math.round(Math.sin(time / 1114) * 3) / 10));
    this.motes.forEach((dot, i) => {
      const steam = i >= 4;
      const t = still ? 0.5 : (time / (steam ? 2400 : 8000) + i * 0.472) % 1;
      const u = Math.floor(t * (steam ? 8 : 40)) / (steam ? 8 : 40);
      dot.setPosition(
        steam ? 874 + (i - 4) * 10 + 6 * u : 502 + i * 45 + Math.floor(4 * Math.sin(u * 6)) * 3,
        steam ? 290 - 34 * u : 546 - u * 154,
      );
      dot.setAlpha(steam ? 0.8 * (1 - u) : Math.sin(u * Math.PI) * (1 - shade));
    });
    actors.forEach((actor, i) => {
      const feet = actor.y + (i === 3 ? 42 : 54);
      const shadow = (this.shadows[i] ??= this.scene.add.ellipse(0, 0, i === 3 ? 48 : 66, 15, 0x4a2432, 0.3));
      shadow
        .setPosition(actor.x, feet)
        .setDepth(actor.depth - 1)
        .setVisible(!(i === 0 && sleeping));
    });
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

  private clock!: Phaser.GameObjects.Graphics;
  private minute = -1;
  private drawClock() {
    const date = new Date();
    if (date.getMinutes() === this.minute) return;
    this.minute = date.getMinutes();
    this.clock.clear().fillStyle(0xffedcd).fillCircle(777, 144, 19);
    this.clock.fillStyle(0x623c42);
    for (const [angle, length] of [
      [((date.getHours() + this.minute / 60) * Math.PI) / 6, 10],
      [(this.minute * Math.PI) / 30, 16],
    ]) {
      for (let i = 0; i <= length; i += 2)
        this.clock.fillRect(776 + Math.round(i * Math.sin(angle)), 143 - Math.round(i * Math.cos(angle)), 3, 3);
    }
  }

  react(id: string) {
    if (id === 'lamp') {
      this.light.click();
      return;
    }
    if (paused()) return;
    const scene = this.scene;
    const puff = (x: number, y: number) => {
      for (let i = 0; i < 4; i++) {
        const steam = scene.add.rectangle(x + i * 6, y, 8, 8, 0xfff6ea).setDepth(850);
        scene.tweens.add({
          targets: steam,
          y: y - 54,
          x: steam.x + 12,
          alpha: 0,
          duration: 480,
          delay: i * 90,
          onComplete: () => steam.destroy(),
        });
      }
    };
    if (id === 'tea' || id === 'kettle') puff(879, 578);
    if (id === 'clock') {
      scene.tweens.add({
        targets: this.clock,
        x: 3,
        duration: 100,
        yoyo: true,
        repeat: 2,
        ease: 'Stepped',
        easeParams: [2],
      });
    }
    if (id === 'window') {
      for (let i = 0; i < 10; i++) {
        const petal = scene.add
          .image(504 + i * 13, 204, 'sakura-petals', i % 4)
          .setScale(3)
          .setDepth(405);
        scene.tweens.add({
          targets: petal,
          x: petal.x + 60,
          y: 455 + i * 12,
          alpha: 0,
          duration: 1500 + i * 100,
          ease: 'Stepped',
          easeParams: [18],
          onComplete: () => petal.destroy(),
        });
      }
    }
    if (id === 'computer') {
      const flicker = scene.add.rectangle(952, 262, 58, 38, 0xa9d4f0, 0.67).setDepth(335);
      scene.tweens.add({
        targets: flicker,
        alpha: 0,
        duration: 65,
        repeat: 3,
        onComplete: () => flicker.destroy(),
      });
    }
    // The book, note and bottle are complete foreground objects. Moving a
    // rectangular crop here would also drag the shelf or wallpaper along.
    if (['books', 'notes', 'dresser'].includes(id)) {
      const note = id === 'notes',
        book = id === 'books';
      const [x, y, w, h] = note ? [1016, 192, 28, 24] : book ? [139, 199, 15, 32] : [322, 278, 18, 20];
      const sprite = scene.add.graphics({ x, y }).setDepth(480);
      sprite.fillStyle(0x5a3550).fillRect(-3, -3, w + 6, h + 6);
      sprite.fillStyle(note ? 0xffe08a : book ? 0xc9567f : 0xa8dcae).fillRect(0, 0, w, h);
      sprite
        .fillStyle(0xfff6ea)
        .fillRect(3, 4, w - 6, 3)
        .fillRect(3, h - 8, w - 6, 3);
      if (note) {
        sprite.fillStyle(0xfff6ea).fillTriangle(w - 9, h, w, h - 9, w, h);
        const flutter = [
          [0, 0],
          [-4, -9],
          [-10, -13],
          [-18, -6],
          [-27, 6],
          [-31, 18],
          [-25, 36],
          [-11, 53],
          [-7, 70],
          [-14, 91],
          [-30, 108],
          [-38, 125],
          [-32, 150],
        ];
        scene.tweens.addCounter({
          from: 0,
          to: flutter.length - 1,
          duration: 910,
          onUpdate: (tween) => {
            const [dx, dy] = flutter[Math.round(tween.getValue() ?? 0)];
            sprite.setPosition(x + dx, y + dy);
          },
          onComplete: () => sprite.destroy(),
        });
        return;
      }
      scene.tweens.add({
        targets: sprite,
        x: x + 6,
        y: y + (book ? -25 : -6),
        duration: 150,
        yoyo: true,
        repeat: 1,
        ease: 'Stepped',
        easeParams: [3],
        onComplete: () => sprite.destroy(),
      });
    }
    const prop = this.furniture.get(id);
    if (prop) {
      const vertical = id === 'bed' || id === 'tea' || id === 'basket';
      scene.tweens.add({
        targets: prop,
        x: vertical ? 0 : 3,
        y: vertical ? -4 : 0,
        duration: 100,
        yoyo: true,
        repeat: 1,
        ease: 'Stepped',
        easeParams: [3],
      });
    }
  }
}
