import Phaser from 'phaser';
import { paused } from '../controls';
import { heart, petals } from '../delights';
import { sound } from '../music';
import { flowerOf } from '../data/articles';
import { loadArticles, type Article } from '../data/content-loader';
import { YARD_LINES } from '../data/musings';
import { distance, walkPath, type Hotspot, type Point } from '../data/room';
import { SakuraVisitor } from '../data/sakura-sprites';
import { toFrameMap } from '../data/tilemaps';
import { bloomSpot, yard, yardLayers, yardObjects } from '../data/yard';
import { Daylight } from '../systems/Daylight';
import { DialogueSystem, SPEAKERS } from '../systems/DialogueSystem';
import { Hotspots } from '../systems/Hotspots';
import { Visitor } from '../systems/Visitor';
import { Walker } from '../systems/Walker';
import { ArticlePanel } from '../ui/ArticlePanel';

const VF = toFrameMap(SakuraVisitor);
const FEET = 54;
const CAT_FEET = 42;
const FISH = [
  { x: 206, y: 606, rx: 46, ry: 18, pace: 5200, color: 0xf08a4b },
  { x: 292, y: 694, rx: 58, ry: 24, pace: 6900, color: 0xfff6ea },
  { x: 270, y: 676, rx: 40, ry: 30, pace: -8300, color: 0xe86a6a },
];

/**
 * GardenScene
 * The garden behind the cottage. The bed grows one flower for each recent post,
 * the mailbox lists them, and the path at the bottom leads out to the village.
 */
export class GardenScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite;
  private visitor!: Visitor;
  private catSprite!: Phaser.GameObjects.Sprite;
  private cat!: Walker;
  private spots!: Hotspots;
  private daylight!: Daylight;
  private dialogue!: DialogueSystem;
  private panel!: ArticlePanel;
  private door!: Phaser.GameObjects.Image;
  private shadows: Phaser.GameObjects.Ellipse[] = [];
  private life!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Graphics;
  private blooms: { sprite: Phaser.GameObjects.Sprite; spot: Hotspot; article: Article }[] = [];
  private lines: string[] = [];
  private seated = false;
  private leaving = false;

  constructor() {
    super({ key: 'GardenScene' });
  }

  create() {
    this.blooms = [];
    this.shadows = [];
    this.lines = [];
    this.seated = this.leaving = false;

    this.add.image(0, 0, 'yard').setOrigin(0).setScale(2);
    this.door = this.add.image(0, 0, 'yard-door').setOrigin(0).setScale(2).setDepth(1).setVisible(false);
    for (const [id, depth] of Object.entries(yardLayers))
      this.add
        .image(0, 0, 'yard-' + id)
        .setOrigin(0)
        .setScale(2)
        .setDepth(depth);
    this.life = this.add.graphics().setDepth(2);
    this.glow = this.add.graphics().setDepth(924);
    this.daylight = new Daylight(this, [
      [468, 736, 170, 0xffb769],
      [684, 736, 170, 0xffb769],
      [320, 166, 130, 0xffc76e],
      [832, 166, 130, 0xffc76e],
    ]);
    this.spots = new Hotspots(this, (id) => {
      if (this.lines.length) return this.onAction();
      const spot = this.targets().find((t) => t.id === id);
      if (spot) this.go(spot, spot);
    });
    this.dialogue = new DialogueSystem();
    this.panel = new ArticlePanel();

    this.visitor = new Visitor(this, { x: 576, y: 330 }, 'down', yard, {
      busy: () => !!this.lines.length,
      go: (goal) => this.go(goal),
      arrive: (target) => this.interact(target),
      action: () => this.onAction(),
      cancel: () => this.onCancel(),
      steer: (dx, dy) => {
        if (dx || dy) this.stirred();
        return false;
      },
    });
    this.player = this.visitor.sprite;
    this.catSprite = this.add.sprite(474, 560 - CAT_FEET, 'cat', 0).setScale(3);
    this.cat = new Walker(this.catSprite, 'cat', 0.115, 12);
    // Back from the village can restore this page exactly as it was left: halfway out.
    const restored = (e: PageTransitionEvent) => e.persisted && this.scene.restart();
    window.addEventListener('pageshow', restored);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('pageshow', restored);
      this.panel.hide();
      this.dialogue.hide();
    });

    this.addPetals();
    void this.plant();
    void this.runCat();
  }

  update(time: number, delta: number) {
    const still = paused();
    this.tweens.timeScale = still ? 0 : 1;
    this.children.each((child) => {
      if (child instanceof Phaser.GameObjects.Particles.ParticleEmitter) child.timeScale = still ? 0 : 1;
      if (child instanceof Phaser.GameObjects.Sprite) child.anims.timeScale = still ? 0 : 1;
    });
    if (!this.lines.length && !this.leaving) this.visitor.update(time, delta);
    if (!still) this.cat.update(delta);
    const actors = [this.player, this.catSprite];
    actors.forEach((actor, i) => {
      const feet = actor.y + (i ? CAT_FEET : FEET);
      if (i || !this.seated) actor.setDepth(feet);
      const shadow = (this.shadows[i] ??= this.add.ellipse(0, 0, i ? 48 : 66, 15, 0x2b4a4d, 0.3));
      shadow
        .setPosition(actor.x, feet)
        .setDepth(actor.depth - 1)
        .setVisible(!!i || !this.seated);
    });

    const targets = this.targets();
    const near = this.visitor.near(targets);
    this.spots.draw(targets, this.visitor.target?.id || (this.lines.length ? '' : (near?.id ?? '')));
    this.drawLife(time, this.daylight.update(time, delta), still);

    const feet = this.visitor.feet();
    this.door.setVisible(distance(feet, { x: 576, y: 290 }) < 80);
    if (this.leaving) return;
    if (feet.y <= 278) {
      sound('door');
      this.leaving = true;
      this.scene.start('BedroomScene', { from: 'garden' });
    } else if (feet.y >= 852) {
      this.leaving = true;
      this.visitor.stop();
      // The header link already knows how to wipe to the village and keep the music going.
      document.querySelector<HTMLAnchorElement>('#game-links a[href="/village/"]')!.click();
    }
  }

  // ── Movement ───────────────────────────────────────────────────────────────

  private targets(): Hotspot[] {
    const { x, y } = this.catSprite;
    const side = x > 560 ? -1 : 1;
    const cat: Hotspot = {
      id: 'cat',
      title: 'Yuumi',
      box: [x - 40, y - 38, 80, 84],
      x: x + side * 70,
      y: Math.min(770, y + CAT_FEET),
      face: side > 0 ? 'left' : 'right',
    };
    return [cat, ...this.blooms.map((b) => b.spot), ...yardObjects];
  }

  private go(goal: Point, target?: Hotspot) {
    if (this.leaving) return;
    this.stirred();
    this.visitor.go(goal, target);
  }

  /** Setting off gets the visitor off the swing and folds the letter away. */
  private stirred() {
    if (this.seated) this.stand();
    this.panel.hide();
  }

  // ── Interaction ────────────────────────────────────────────────────────────

  private onAction() {
    if (this.lines.length) {
      if (this.dialogue.isTyping()) return this.dialogue.skipTyping();
      this.lines.shift();
      if (this.lines.length) this.dialogue.show(this.lines[0]);
      else this.endTalk();
      return;
    }
    const near = this.visitor.near(this.targets());
    if (!near || this.leaving) return;
    this.visitor.stop();
    this.interact(near);
  }

  private onCancel() {
    if (this.lines.length) this.endTalk();
    else if (this.seated) this.stand();
    else {
      this.panel.hide();
      this.visitor.stop();
    }
  }

  private endTalk() {
    this.lines = [];
    this.dialogue.hide();
  }

  private interact(spot: Hotspot) {
    const { id } = spot;
    const bloom = this.blooms.find((b) => b.spot.id === id);
    if (bloom) {
      this.sway(bloom.sprite);
      this.panel.showPreview(bloom.article);
      return;
    }
    if (id === 'house') this.visitor.standAt(576, 276);
    else if (id === 'village') this.visitor.standAt(576, 856);
    else if (id === 'mailbox') this.panel.showRecent(this.blooms.slice(0, 5).map((b) => b.article));
    else if (id === 'lantern') this.daylight.button.click();
    else if (id === 'cat') {
      const hit = this.spots.overlay.querySelector('[aria-label="Yuumi"]');
      if (hit) heart(hit);
      this.cat.face('down');
    } else if (id === 'tree' || id === 'roses') {
      const { left, top, width } = this.game.canvas.getBoundingClientRect();
      const view = this.cameras.main.worldView;
      const [x, y, w] = spot.box;
      const scale = width / view.width;
      if (!paused()) petals(left + (x + w / 2 - view.x) * scale, top + (y + 60 - view.y) * scale);
    } else if (id === 'pond') this.splash();
    else if (id === 'pots') this.water();
    else if (id === 'swing') this.sit();

    const lines = YARD_LINES[id];
    if (!lines) return;
    this.lines = [...lines];
    this.dialogue.show(lines[0], SPEAKERS.hannah);
    const view = this.cameras.main.worldView;
    document
      .getElementById('dialogue-box')
      ?.classList.toggle('above', spot.box[1] + spot.box[3] / 2 > view.y + view.height * 0.5);
  }

  /** On the cushion, in front of the swing's frame, until the visitor moves. */
  private sit() {
    this.seated = true;
    this.player.stop().setFlipX(false).setPosition(750, 432).setFrame(VF.happy_0).setCrop(0, 0, 45, 35).setDepth(539);
  }

  private stand() {
    this.seated = false;
    this.player.setCrop();
    this.visitor.standAt(756, 546);
    this.visitor.face('down');
  }

  private sway(target: Phaser.GameObjects.Sprite) {
    if (paused()) return;
    const { home } = target.getData('spot') as { home: number };
    this.tweens.add({
      targets: target.setX(home),
      x: home + 4,
      duration: 110,
      yoyo: true,
      repeat: 2,
      ease: 'Stepped',
      easeParams: [2],
    });
  }

  private water() {
    this.blooms.forEach((bloom, i) => this.time.delayedCall(i * 90, () => this.sway(bloom.sprite)));
    if (paused()) return;
    for (let i = 0; i < 9; i++) {
      const drop = this.add.rectangle(890 + (i % 3) * 8, 268, 5, 8, 0x8cc9dd).setDepth(600);
      this.tweens.add({
        targets: drop,
        x: drop.x - 26,
        y: 330,
        alpha: 0.2,
        duration: 420,
        delay: i * 70,
        onComplete: () => drop.destroy(),
      });
    }
  }

  private splash() {
    if (paused()) return;
    for (let i = 0; i < 3; i++) {
      const ring = this.add.ellipse(286, 694, 18, 8).setStrokeStyle(3, 0xd9f2f5).setDepth(3);
      this.tweens.add({
        targets: ring,
        scaleX: 5,
        scaleY: 5,
        alpha: 0,
        duration: 1100,
        delay: i * 220,
        ease: 'Stepped',
        easeParams: [9],
        onComplete: () => ring.destroy(),
      });
    }
  }

  // ── Scenery ────────────────────────────────────────────────────────────────

  private async plant() {
    const articles = await loadArticles().catch(() => [] as Article[]);
    if (!this.scene.isActive()) return;
    // Sprouts hold the places of posts still to come.
    for (let i = articles.length; i < 10; i++) {
      const { x, y } = bloomSpot(i);
      this.add.image(x, y, 'grow-thoughts', 1).setOrigin(0.5, 1).setScale(2).setDepth(y);
    }
    this.blooms = articles.slice(0, 10).map((article, i) => {
      const { x, y, stand } = bloomSpot(i);
      const topic = flowerOf(article.tags);
      const sprite = this.add
        .sprite(x, y, 'grow-' + topic, paused() ? 4 : 0)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setDepth(y)
        .setData('spot', { home: x });
      if (!paused())
        for (let frame = 1; frame < 5; frame++)
          this.time.delayedCall(300 + i * 120 + frame * 170, () => sprite.setFrame(frame));
      const spot: Hotspot = {
        id: 'bloom' + i,
        title: article.title,
        box: [x - 22, y - 64, 44, 64],
        ...stand,
        face: 'up',
      };
      return { sprite, spot, article };
    });
  }

  private addPetals() {
    const drift = {
      frame: [0, 1, 2, 3],
      scale: 3,
      speedX: { min: -44, max: -14 },
      speedY: { min: 26, max: 50 },
      alpha: { start: 1, end: 0, ease: 'Expo.easeIn' },
    };
    this.add
      .particles(0, -10, 'sakura-petals', { ...drift, x: { min: 0, max: 1300 }, lifespan: 18000, frequency: 900 })
      .setDepth(900);
    this.add
      .particles(984, 520, 'sakura-petals', { ...drift, x: { min: -120, max: 120 }, lifespan: 5000, frequency: 620 })
      .setDepth(900);
  }

  /** Koi, butterflies by day and fireflies by night, drawn on a 3 px grid. */
  private drawLife(time: number, dark: number, still: boolean) {
    const t = still ? 0 : time;
    const snap = (n: number) => Math.round(n / 3) * 3;
    this.life.clear();
    for (const fish of FISH) {
      const a = (t / fish.pace) * Math.PI * 2;
      const x = snap(fish.x + Math.cos(a) * fish.rx);
      const y = snap(fish.y + Math.sin(a) * fish.ry);
      const back = Math.sin(a) * fish.pace > 0 ? 1 : -1;
      const tail = Math.floor(t / 180) % 2 ? 3 : 0;
      this.life
        .fillStyle(0x2f6f92, 0.5)
        .fillRect(x - 9, y + 6, 21, 3)
        .fillStyle(fish.color, 0.95)
        .fillRect(x - 6, y - 3, 12, 6)
        .fillRect(x - 9, y, 18, 3)
        .fillRect(x + back * 12 - 1, y - tail, 3, 6);
    }
    this.glow.clear();
    for (let i = 0; i < 12; i++) {
      const x = snap(160 + ((i * 271) % 840) + Math.sin(t / (1700 + i * 90) + i) * 42);
      const y = snap(350 + ((i * 157) % 400) + Math.cos(t / (1300 + i * 70) + i * 2) * 27);
      const pulse = still ? 0.7 : 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + i * 1.7));
      this.glow.fillStyle(0xffc76e, dark * pulse * 0.3).fillRect(x - 6, y - 6, 18, 18);
      this.glow.fillStyle(0xfff0b8, dark * pulse).fillRect(x, y, 6, 6);
      if (i > 2 || dark > 0.5) continue;
      const open = Math.floor(t / 140 + i) % 2 ? 9 : 6;
      this.glow.fillStyle([0xffe08a, 0xc9b6f2, 0xfff6ea][i], 1 - dark).fillRect(x - open, y - 9, open, 9);
      this.glow
        .fillRect(x + 3, y - 9, open, 9)
        .fillRect(x - 6, y, 6, 6)
        .fillRect(x + 3, y, 6, 6)
        .fillStyle([0xf08a4b, 0x8f7fd0, 0xf3a9c1][i], 1 - dark)
        .fillRect(x - open, y - 9, 3, 3)
        .fillRect(x + open, y - 9, 3, 3)
        .fillStyle(0x5a3550, 1 - dark)
        .fillRect(x, y - 9, 3, 15);
    }
  }

  private async runCat() {
    const wait = (ms: number) => new Promise<void>((done) => this.time.delayedCall(ms, done));
    for (;;) {
      await wait(Phaser.Math.Between(2500, 6000));
      if (paused() || this.visitor.target?.id === 'cat') continue;
      const goal = { x: Phaser.Math.Between(440, 900), y: Phaser.Math.Between(400, 750) };
      await this.cat.walk(walkPath(this.catSprite, CAT_FEET, goal, yard));
      this.cat.face('down');
    }
  }
}
