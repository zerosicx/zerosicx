import { preference } from '../preference';
import Phaser from 'phaser';
import { paused } from '../controls';

/** Day and night for a scene: the header button, the purple tint and warm pools of light. */
export class Daylight {
  readonly button = document.querySelector<HTMLButtonElement>('[data-light]')!;
  private night = new Date().getHours() < 5 || preference('lights') === 'night';
  private level = Number(this.night);
  private tint: Phaser.GameObjects.Rectangle;
  private pools: Phaser.GameObjects.Graphics;
  constructor(scene: Phaser.Scene, lights: number[][]) {
    this.tint = scene.add
      .rectangle(0, 0, 1152, 864, 0x6a5aa8)
      .setOrigin(0)
      .setDepth(920)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.pools = scene.add.graphics().setDepth(921).setBlendMode(Phaser.BlendModes.SCREEN);
    for (const [x, y, r, c] of lights) {
      for (const [radius, alpha] of [
        [1, 0.03],
        [0.86, 0.04],
        [0.72, 0.05],
        [0.58, 0.065],
        [0.46, 0.08],
        [0.34, 0.09],
        [0.23, 0.115],
        [0.13, 0.15],
      ])
        this.pools.fillStyle(c, alpha).fillCircle(x, y, r * radius);
    }
    this.button.hidden = false;
    this.button.onclick = () => {
      this.night = !this.night;
      preference('lights', this.night ? 'night' : 'day');
      this.label();
    };
    this.label();
    document.body.classList.add('in-room');
    scene.events.once('shutdown', () => {
      this.button.hidden = true;
      this.button.onclick = null;
      document.body.classList.remove('in-room', 'night');
    });
  }
  private label() {
    this.button.querySelector('.face')!.textContent = this.night ? 'Turn on the sun' : 'Turn down the lights';
    this.button.setAttribute('aria-pressed', String(this.night));
    document.body.classList.toggle('night', this.night);
  }
  /** Moves towards day or night and returns how dark it is, 0 to 1. */
  update(time: number, dt: number) {
    const still = paused();
    this.level = still
      ? Number(this.night)
      : Phaser.Math.Clamp(this.level + (this.night ? dt : -dt) / 600, 0, 1);
    const shade = Math.round(this.level * 6) / 6;
    this.tint.setAlpha(shade);
    this.pools.setAlpha(shade * (still || time % 3270 < 3020 ? 1 : 0.93));
    return shade;
  }
}
