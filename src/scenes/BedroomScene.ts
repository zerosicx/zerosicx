import { discover } from '../data/discoveries';
import { heart } from '../delights';
import { preference, sound } from '../music';
import Phaser from 'phaser';
import { RoomView } from '../systems/RoomView';
import { paused } from '../controls';
import { route, objects, distance, clear, type Hotspot, type Point } from '../data/room';
import { DialogueSystem, SPEAKERS, type Speaker } from '../systems/DialogueSystem';
import { Walker, type Direction } from '../systems/Walker';
import { ComputerPanel } from '../ui/ComputerPanel';
import { ThoughtBubble } from '../ui/ThoughtBubble';
import { loadProjects, readingMatch, Project } from '../data/content-loader';
import {
  ROOM_LINES,
  FAREWELLS,
  GREETINGS,
  MITCHY_MUSINGS,
  MUSINGS,
  type MitchySpot,
  type MusingSpot,
} from '../data/musings';
import { onPadButton, padDirections } from '../systems/Gamepad';
import { toFrameMap } from '../data/tilemaps';
import { SakuraDoor, SakuraHost, SakuraMitchy, SakuraVisitor } from '../data/sakura-sprites';

// ─── Object dialogue lines ───────────────────────────────────────────────────
const DIALOGUES: Record<string, string[]> = {
  cat: ['Mrow.', '...she stares at you judgementally.', '(adorable)'],
  bed: ['Zzz... not right now.', 'There are things to explore first.'],
  dresser: [
    "A stack of things I'm into right now...",
    "Pixel art: 'The ONLY Pixel Art Guide You Need' by Juniper Dev.",
    "I've watched it three times. Don't judge me.",
    'Also grinding through Shin Kanzen Master N3.',
    'I want to go to Japan again... spring would be perfect.',
    'Cherry blossoms and konbini onigiri. A girl can dream.',
  ],
  window: ['Sunlight filters through the curtains.', 'A good day to make something.'],
};

const DR = toFrameMap(SakuraDoor),
  HF = toFrameMap(SakuraHost),
  VF = toFrameMap(SakuraVisitor),
  MF = toFrameMap(SakuraMitchy);
// TURNED lifts the face over the chair back when Hannah looks round from the desk.
const SEAT = { x: 954, y: 362 },
  TURNED = 322,
  BESIDE_CHAIR = { x: 850, y: 448 };
const BY_BUN = { x: 790, y: 425 };
const COMFY_SPOTS = [
  { x: 749, y: 591 },
  { x: 686, y: 465 },
];
type Spot = { x: number; y: number; face: Direction; musing: MusingSpot };
const SPOTS: Spot[] = [
  { x: 576, y: 382, face: 'up', musing: 'window' },
  { x: 180, y: 394, face: 'up', musing: 'books' },
  { x: 554, y: 514, face: 'down', musing: 'any' },
];

export class BedroomScene extends Phaser.Scene {
  private player!: Phaser.GameObjects.Sprite;
  private dialogue!: DialogueSystem;
  private doorSprite!: Phaser.GameObjects.Image;
  private catSprite!: Phaser.GameObjects.Sprite;
  private cat!: Walker;
  private catNapping = false;
  private host!: Phaser.GameObjects.Sprite;
  private hostWalker!: Walker;
  private hostSeated = false;
  private hostSpot: MusingSpot = 'desk';
  private bubble!: ThoughtBubble;
  private mitchy!: Phaser.GameObjects.Sprite;
  private mitchyWalker!: Walker;
  private mitchyBubble!: ThoughtBubble;
  private mitchySpot: MitchySpot = 'pokemon';
  /** Who the visitor is talking to (they stop and face her), and who she's met. */
  private talkingTo: 'hannah' | 'mitchy' | null = null;
  private met = { hannah: false, mitchy: false };
  private computerPanel!: ComputerPanel;
  private inBed = false;
  private pets = 0;
  private leaving = false;
  private lastFoot = 0;
  private found = false;
  private projects: Project[] | null = null;
  private activeDialogue: string[] = [];
  private dialogueIndex = 0;
  private inDialogue = false;
  private activeSpeaker: Speaker = SPEAKERS.hannah;
  private onLine: ((i: number) => void) | null = null;
  private onDialogueEnd: (() => void) | null = null;
  private sayingBye = false;

  constructor() {
    super({ key: 'BedroomScene' });
  }

  private view!: RoomView;
  private visitor!: Walker;
  private target?: Hotspot;
  private approaching = false;
  private previousMove = false;
  private releaseBed = false;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private trip = 0;
  private idleAt = 0;
  private exitPending = false;
  private screenGlow!: Phaser.GameObjects.Rectangle;

  create(data?: { from?: 'garden' }) {
    this.scale.setGameSize(1152, 864);
    this.inDialogue = this.sayingBye = this.inBed = this.exitPending = this.approaching = false;
    this.target = undefined;
    this.talkingTo = null;
    this.pets = 0;
    this.found = this.leaving = false;
    this.idleAt = this.time.now;
    this.computerPanel = new ComputerPanel();
    this.dialogue = new DialogueSystem();
    this.view = new RoomView(this, (id) => {
      if (this.inDialogue) return this.onAction();
      const obj = this.targets().find((t) => t.id === id);
      if (obj) this.go(obj, obj);
    });
    this.doorSprite = this.add.image(576, 833, 'door-room', DR.door_closed).setScale(4, 3).setDepth(820);
    this.screenGlow = this.add.rectangle(953, 261, 60, 40, 0x92d4fa, 0.1).setDepth(310);
    this.player = this.add.sprite(576, data?.from === 'garden' ? 694 : 633, 'visitor', 0).setScale(3);
    this.visitor = new Walker(this.player, 'visitor', 0.305, 21);
    this.visitor.face(data?.from === 'garden' ? 'up' : 'down');
    this.keys = this.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D', false) as typeof this.keys;
    this.addHost();
    this.addMitchy();
    this.catSprite = this.add.sprite(336, 727, 'cat', 0).setScale(3);
    this.cat = new Walker(this.catSprite, 'cat', 0.115, 12);
    this.bubble = new ThoughtBubble();
    this.mitchyBubble = new ThoughtBubble();
    const camera = this.cameras.main;
    const resize = () => {
      const mobile = window.innerWidth < 768;
      camera
        .setSize(1152, 864)
        .setBounds(0, 0, 1152, 864)
        .setZoom(mobile ? 1.7 : 1);
      camera.startFollow(this.player, true, 1, 1, 0, 110);
    };
    resize();
    window.addEventListener('resize', resize);
    const offA = onPadButton('A', () => this.onAction());
    const offB = onPadButton('B', () => this.onCancel());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offA();
      offB();
      window.removeEventListener('resize', resize);
      this.bubble.destroy();
      this.mitchyBubble.destroy();
      this.dialogue.hide();
      this.computerPanel.hide();
      this.trip++;
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inDialogue) return this.onAction();
      this.go(camera.getWorldPoint(pointer.x, pointer.y));
    });
    this.runHost();
    if (new Date().getHours() < 5 && !paused()) {
      this.host.stop().setFrame(HF.idle_front_3).setY(TURNED);
      this.view.yawn(this.host);
      this.time.delayedCall(1100, () => {
        if (this.hostSeated && this.talkingTo !== 'hannah' && !this.computerPanel.isOpen) this.sit();
      });
    }
    this.runMitchy();
    this.runCat();
    this.scheduleThought();
    this.scheduleMitchyThought();
  }

  private feet() {
    return { x: this.player.x, y: this.player.y + 54 };
  }
  private targets(): Hotspot[] {
    const people: Hotspot[] = [];
    for (const [id, title, s] of [
      ['hannah', 'Hannah', this.host],
      ['mitchy', 'Mitchy', this.mitchy],
      ['cat', 'Yuumi', this.catSprite],
    ] as const) {
      const cat = id === 'cat';
      const seat = id === 'hannah' && this.hostSeated;
      const side = s.x > 560 ? -1 : 1;
      people.push({
        id,
        title,
        box: [s.x - 44, s.y - 54, 88, 108],
        x: seat ? 900 : s.x + side * 80,
        y: seat ? 510 : Math.min(792, s.y + (cat ? 42 : 54)),
        face: seat ? 'up' : side > 0 ? 'left' : 'right',
      });
    }
    return [...people, ...objects];
  }

  private nearest(targets: Hotspot[]) {
    const feet = this.feet();
    // Prefer whatever the visitor is looking at when two things are in reach.
    const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.visitor.dir];
    const score = (obj: Hotspot) => {
      const [x, y, w, h] = obj.box;
      const ahead = (x + w / 2 - feet.x) * look[0] + (y + h / 2 - feet.y) * look[1];
      const decor = ['plant', 'palm', 'leaves', 'basket'].includes(obj.id);
      return distance(obj, feet) + (ahead > 0 ? 0 : 60) + (decor ? 45 : 0);
    };
    return targets.filter((obj) => distance(obj, feet) < 74).sort((a, b) => score(a) - score(b))[0];
  }

  private go(goal: Point, target?: Hotspot) {
    if (this.inBed) this.wake();
    this.idleAt = this.time.now;
    const trip = ++this.trip;
    this.target = target;
    this.approaching = true;
    const path = route(this.feet(), goal).map((p) => ({ x: p.x, y: p.y - 54 }));
    if (paused() && path.length) {
      const last = path[path.length - 1];
      this.player.setPosition(last.x, last.y);
      path.length = 0;
    }
    void this.visitor.walk(path).then(() => {
      if (trip !== this.trip) return;
      this.approaching = false;
      if (target) {
        this.visitor.face(target.face);
        this.interact(target);
      }
      this.target = undefined;
    });
  }

  update(time: number, delta: number) {
    const still = paused();
    this.tweens.timeScale = still ? 0 : 1;
    const actors = [this.player, this.host, this.mitchy, this.catSprite];
    for (const actor of actors) actor.anims.timeScale = still ? 0 : 1;
    if (still && this.leaving && this.cat.moving) this.cat.finish();
    if (!still && this.inDialogue && this.found) this.cat.update(delta);
    if (!still && !this.inDialogue) {
      if (this.target?.id !== 'cat') this.cat.update(delta);
      if (this.talkingTo !== 'hannah' && this.target?.id !== 'hannah') this.hostWalker.update(delta);
      if (this.talkingTo !== 'mitchy' && this.target?.id !== 'mitchy') this.mitchyWalker.update(delta);
      this.screenGlow.setAlpha(0.08 + (Math.floor(time / 690) % 3) * 0.04);
    }
    if (!this.inDialogue && (this.visitor.moving || this.previousMove) && time - this.lastFoot > 225) {
      this.lastFoot = time;
      sound('step');
    }
    const targets = this.targets();
    const near = this.nearest(targets);
    if (!this.inDialogue) this.move(delta);
    this.player.setDepth(this.inBed ? 660 : this.player.y + 54);
    this.catSprite.setDepth(this.catNapping ? 800 : this.catSprite.y + 42);
    this.host.setDepth(this.hostSeated ? 465 : this.host.y + 54);
    this.mitchy.setDepth(this.mitchy.y + 54);
    this.view.draw(
      time,
      delta,
      actors,
      targets,
      this.target?.id || (this.inDialogue ? '' : near?.id || ''),
      this.inBed,
    );
    if (this.bubble.visible) this.place(this.bubble, this.host);
    if (this.mitchyBubble.visible) this.place(this.mitchyBubble, this.mitchy);
    const gap = distance(this.feet(), { x: 576, y: 830 });
    this.doorSprite.setFrame(gap < 58 ? DR.door_open : gap < 105 ? DR.door_half_open : DR.door_closed);
    if (this.feet().y >= 814 && !this.inDialogue && !this.exitPending) {
      sound('door');
      this.exitPending = true;
      this.scale.setGameSize(320, 240);
      this.scene.start('GardenScene', { from: 'bedroom' });
    }
  }

  private place(bubble: ThoughtBubble, who: Phaser.GameObjects.Sprite) {
    const cam = this.cameras.main;
    bubble.place(this.game.canvas, cam.worldView.width, who.x - cam.worldView.x, who.y - 58 - cam.worldView.y);
  }

  private move(dt: number) {
    const k = this.keys;
    const dx =
      Number(k.RIGHT.isDown || k.D.isDown || padDirections.right) -
      Number(k.LEFT.isDown || k.A.isDown || padDirections.left);
    const dy =
      Number(k.DOWN.isDown || k.S.isDown || padDirections.down) -
      Number(k.UP.isDown || k.W.isDown || padDirections.up);
    if (!dx && !dy) {
      this.releaseBed = false;
      if (this.approaching) {
        if (paused()) this.visitor.finish();
        else this.visitor.update(dt);
      } else if (this.previousMove && !this.inBed) this.visitor.play('idle');
      this.previousMove = false;
      return;
    }
    this.idleAt = this.time.now;
    if (this.inBed) {
      if (!this.releaseBed) this.wake();
      return;
    }
    if (this.approaching) this.cancelWalk();
    const step = Math.min(12, dt * 0.29) / Math.hypot(dx, dy);
    const p = this.feet();
    // Walking into the side of the bed tucks the visitor in.
    if (dx < 0 && p.x < 304 && p.y > 600 && p.y < 730) return this.sleep();
    if (clear(p.x + dx * step, p.y)) this.player.x += dx * step;
    if (clear(this.player.x, p.y + dy * step)) this.player.y += dy * step;
    this.visitor.dir = dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.visitor.play(paused() ? 'idle' : 'walk');
    this.previousMove = true;
  }

  private cancelWalk() {
    ++this.trip;
    this.target = undefined;
    this.approaching = false;
    void this.visitor.walk([]);
  }
  private sleep() {
    this.inBed = this.releaseBed = true;

    this.player.stop().setFlipX(false).setFrame(VF.faint_1);
    this.time.delayedCall(paused() ? 0 : 280, () => {
      if (!this.inBed) return;
      this.player.setPosition(180, 601).setFrame(VF.bed_0);
      this.view.tuck(true);
    });
  }
  private wake() {
    this.view.tuck(false);
    this.inBed = false;
    this.player.setPosition(334, 596);
    this.visitor.face('right');
  }

  private async runCat() {
    for (;;) {
      this.catNapping = true;
      this.catSprite.setFlipX(false).play('cat-sleep');
      await this.wait(Phaser.Math.Between(9000, 16000));
      while (this.time.now - this.idleAt > 30000 || this.target?.id === 'cat') await this.wait(500);
      if (this.catNapping) this.catSprite.setPosition(408, 720);
      this.catNapping = false;
      for (let i = 0; i < 4; i++) {
        const goal =
          i % 2 ? this.feet() : { x: Phaser.Math.Between(350, 900), y: Phaser.Math.Between(444, 756) };
        await this.cat.walk(this.path(this.catSprite, { x: goal.x - 56, y: goal.y }, 42));
        await this.wait(Phaser.Math.Between(1500, 4000));
      }
      await this.cat.walk(this.path(this.catSprite, { x: 408, y: 762 }, 42));
      this.catSprite.setPosition(336, 727);
    }
  }

  private path(who: Point, goal: Point, offset = 54) {
    return route({ x: who.x, y: who.y + offset }, goal).map((p) => ({ x: p.x, y: p.y - offset }));
  }

  private interact(obj: Hotspot) {
    const id = obj.id;
    this.idleAt = this.time.now;
    if (id !== 'cat') this.pets = 0;
    const reward = discover(id === 'kettle' ? 'tea' : id).reward;
    // A modal terminal covers the room. Hold the one-time gift until it closes.
    if (reward && id !== 'computer') this.deliver();
    this.view.react(id);
    if (id === 'hannah' || id === 'mitchy') this.greet(id);
    else if (id === 'computer') this.openComputerPanel(reward);
    else if (id === 'door') this.player.setPosition(576, 762);
    else if (id === 'clock') {
      const now = new Date();
      const h = now.getHours() % 12 || 12;
      const m = now.getMinutes().toString().padStart(2, '0');
      const period = now.getHours() >= 12 ? 'PM' : 'AM';
      this.startDialogue([`The time is ${h}:${m} ${period}.`, 'Tick, tock...']);
    } else if (id === 'notes') this.startDialogue(ROOM_LINES.notes);
    else if (id === 'tea' || id === 'kettle') this.serveTea();
    else if (id === 'cat') {
      const hit = document.querySelector('.room-ui [aria-label="Yuumi"]');
      if (hit) heart(hit);
      this.pets++;
      this.catSprite.stop().setFrame(3);
      this.startDialogue(DIALOGUES.cat, SPEAKERS.yuumi, null, () => {
        if (this.pets === 3) {
          this.pets = 0;
          this.leaving = true;
          this.catNapping = false;
          if (!clear(this.catSprite.x, this.catSprite.y + 42)) this.catSprite.setPosition(408, 720);
          const side = this.catSprite.x < 570 ? 930 : 190;
          if (paused()) {
            this.catSprite.setPosition(side, 460);
            this.leaving = false;
          } else
            void this.cat.walk(this.path(this.catSprite, { x: side, y: 502 }, 42)).then(() => {
              this.leaving = false;
            });
        } else if (this.catNapping) this.catSprite.play('cat-sleep');
      });
    } else if (id === 'bed') this.startDialogue(DIALOGUES.bed, SPEAKERS.hannah, null, () => this.sleep());
    else if (id === 'books') this.readBook();
    else if (id === 'dresser') this.startDialogue([ROOM_LINES.dresser, ...DIALOGUES.dresser.slice(4)]);
    else if (id === 'window') this.startDialogue(DIALOGUES.window);
    if (this.inDialogue) {
      const [, y, , height] = obj.box;
      const cam = this.cameras.main.worldView;
      document
        .getElementById('dialogue-box')
        ?.classList.toggle('above', y + height / 2 > cam.y + cam.height * 0.54);
    }
  }

  private readBook() {
    const titles = [[ROOM_LINES.book], DIALOGUES.dresser.slice(0, 3), [DIALOGUES.dresser[3]]];
    const i = Math.abs(Math.trunc(Number(preference('book')) || 0)) % titles.length;
    preference('book', String((i + 1) % titles.length));
    const lines = titles[i];
    this.startDialogue(lines);
    const box = document.getElementById('dialogue-box')!;
    box.classList.add('book');
    const match = readingMatch(lines.join(' '));
    if (match) {
      const anchor = document.createElement('a');
      anchor.href = match.url;
      anchor.textContent = match.title;
      box.querySelector('.l>div')!.append(anchor);
    }
  }

  private serveTea() {
    const nearby = distance(this.mitchy, { x: 865, y: 596 }) < 175;
    const old = { x: this.player.x, y: this.player.y };
    const seat = this.mitchy.x < 865 ? 980 : 748;
    this.player.stop().setPosition(seat, 600).setFrame(VF.happy_0).setCrop(0, 0, 45, 35);
    if (nearby) this.mitchy.stop().setFrame(MF.happy_0);
    const finish = () => {
      this.player.setCrop().setPosition(old.x, old.y);
      this.visitor.face('up');
      if (nearby) this.mitchyWalker.face('down');
    };
    this.startDialogue(ROOM_LINES.tea, SPEAKERS.hannah, null, () => {
      if (nearby && this.dialogueIndex >= ROOM_LINES.tea.length) {
        this.startDialogue([ROOM_LINES.matcha], SPEAKERS.mitchy, null, finish);
        document.getElementById('dialogue-box')?.classList.add('above');
      } else finish();
    });
  }

  private deliver() {
    this.found = true;
    this.leaving = true;
    const gift = this.add
      .image(this.catSprite.x, this.catSprite.y, 'sakura-petals', 0)
      .setScale(4)
      .setDepth(910);
    this.time.delayedCall(500, () => {
      if (!this.found) return;
      this.catNapping = false;
      if (!clear(this.catSprite.x, this.catSprite.y + 42)) this.catSprite.setPosition(408, 720);
      const end = { x: this.player.x + 64, y: this.player.y + 54 };
      const path = this.path(this.catSprite, end, 42);
      const last = path.at(-1);
      if (paused() && last) this.catSprite.setPosition(last.x, last.y);
      void this.cat.walk(paused() ? [] : path).then(() => {
        this.leaving = false;
        this.found = false;
        if (!this.scene.isActive()) return;
        if (!this.inDialogue) this.view.showCompletion();
        gift.setPosition(this.player.x, this.player.y - 58);
        this.time.delayedCall(2000, () => gift.destroy());
      });
      this.events.on('update', this.carry, this);
      this.gift = gift;
    });
  }
  private gift?: Phaser.GameObjects.Image;
  private carry() {
    if (this.found && this.gift?.active) this.gift.setPosition(this.catSprite.x, this.catSprite.y - 15);
    else this.events.off('update', this.carry, this);
  }

  private addHost() {
    this.host = this.add.sprite(SEAT.x, SEAT.y, 'host', 0).setScale(3);
    this.hostWalker = new Walker(this.host, 'host', 0.115, 18);
  }

  private async wait(ms: number) {
    await new Promise<void>((resolve) => this.time.delayedCall(ms, resolve));
    while (
      this.leaving ||
      paused() ||
      this.inDialogue ||
      this.target?.id === 'hannah' ||
      this.target?.id === 'mitchy'
    )
      await new Promise<void>((resolve) => this.time.delayedCall(200, resolve));
  }

  private hostWalkTo(x: number, y: number) {
    return this.hostWalker.walk(this.path(this.host, { x, y: y + 54 }));
  }

  private sit() {
    this.hostSeated = true;
    this.hostSpot = 'desk';
    this.host.setPosition(SEAT.x, SEAT.y).setFlipX(false).play('host-type');
    this.host.setCrop(0, 0, 45, 33);
  }

  private standUp() {
    this.hostSeated = false;
    this.host.setCrop();
    this.host.setPosition(BESIDE_CHAIR.x, BESIDE_CHAIR.y);
    this.hostWalker.face('down');
  }

  private async runHost() {
    this.sit();
    let last: Spot | null = null;
    for (;;) {
      await this.wait(Phaser.Math.Between(10000, 18000));
      this.standUp();
      await this.wait(600);

      const visits = Phaser.Math.Between(1, 2);
      for (let i = 0; i < visits; i++) {
        let spot: Spot;
        if (Math.random() < 0.3) {
          // go say hi to the cat, wherever she is
          const side = this.catSprite.x > 576 ? -1 : 1;
          spot = {
            x: Phaser.Math.Clamp(Math.round(this.catSprite.x + side * 80), 84, 1050),
            y: Phaser.Math.Clamp(Math.round(this.catSprite.y - 4), 360, 730),
            face: side < 0 ? 'right' : 'left',
            musing: 'cat',
          };
        } else {
          const options = SPOTS.filter((s) => s !== last);
          spot = options[Phaser.Math.Between(0, options.length - 1)];
          last = spot;
        }
        await this.hostWalkTo(spot.x, spot.y);
        this.hostWalker.face(spot.face);
        this.hostSpot = spot.musing;
        if (spot.musing === 'cat') this.host.stop().setFlipX(false).setFrame(HF.happy_0); // all smiles for Yuumi
        if (Math.random() < 0.7) this.think();
        await this.wait(Phaser.Math.Between(3500, 6500));
      }

      await this.hostWalkTo(BESIDE_CHAIR.x, BESIDE_CHAIR.y);
      this.hostWalker.face('up');
      await this.wait(400);
      this.sit();
    }
  }

  private think() {
    const lines = [...MUSINGS[this.hostSpot], ...MUSINGS.any];
    this.bubble.show(lines[Phaser.Math.Between(0, lines.length - 1)]);
    this.place(this.bubble, this.host);
  }

  private scheduleThought() {
    this.time.delayedCall(Phaser.Math.Between(9000, 20000), () => {
      // one thought at a time, and never over a conversation
      if (!paused() && !this.bubble.visible && !this.mitchyBubble.visible && !this.inDialogue) this.think();
      this.scheduleThought();
    });
  }

  // ── Mitchy ──────────────────────────────────────────────────────────────────

  private addMitchy() {
    this.mitchy = this.add.sprite(COMFY_SPOTS[0].x, COMFY_SPOTS[0].y, 'mitchy', 0).setScale(3);
    this.mitchyWalker = new Walker(this.mitchy, 'mitchy', 0.105, 18);
    this.mitchyWalker.face('down');
  }

  private mitchyWalkTo(x: number, y: number) {
    return this.mitchyWalker.walk(this.path(this.mitchy, { x, y: y + 54 }));
  }

  /** Hold here while the visitor is talking to him. */
  private async untilFree() {
    while (this.talkingTo === 'mitchy') await this.wait(200);
  }

  private async runMitchy() {
    await this.wait(Phaser.Math.Between(2000, 5000));
    for (;;) {
      await this.untilFree();
      const roll = Math.random();
      if (roll < 0.3) {
        // check in on bun at her desk
        await this.mitchyWalkTo(BY_BUN.x, BY_BUN.y);
        await this.untilFree();
        this.mitchyWalker.face('right');
        this.mitchySpot = 'bun';
        if (this.hostSeated) this.mitchy.stop().setFlipX(false).setFrame(MF.happy_0);
        if (Math.random() < 0.7) this.mitchyThink();
        await this.wait(Phaser.Math.Between(4000, 7000));
      } else if (roll < 0.6) {
        // a few rounds on his handheld somewhere comfy
        const spot = COMFY_SPOTS[Phaser.Math.Between(0, COMFY_SPOTS.length - 1)];
        await this.mitchyWalkTo(spot.x, spot.y);
        await this.untilFree();
        this.mitchyWalker.face('down');
        this.mitchy.play('mitchy-play');
        this.mitchySpot = Math.random() < 0.5 ? 'play' : 'pokemon';
        await this.wait(Phaser.Math.Between(7000, 12000));
        if (this.talkingTo !== 'mitchy') this.mitchyWalker.face('down');
      } else if (roll < 0.85) {
        // wander, thinking about the gym or Pokémon
        const x = Phaser.Math.Between(310, 880);
        const y = Phaser.Math.Between(398, 730);
        await this.mitchyWalkTo(x, y);
        await this.untilFree();
        this.mitchyWalker.face('down');
        this.mitchySpot = Math.random() < 0.5 ? 'gym' : 'pokemon';
        await this.wait(Phaser.Math.Between(3000, 6000));
      } else {
        const dirs: Direction[] = ['down', 'left', 'right', 'up'];
        this.mitchyWalker.face(dirs[Phaser.Math.Between(0, 3)]);
        await this.wait(Phaser.Math.Between(2500, 5000));
      }
    }
  }

  private mitchyThink() {
    const lines = MITCHY_MUSINGS[this.mitchySpot];
    this.mitchyBubble.show(lines[Phaser.Math.Between(0, lines.length - 1)]);
    this.place(this.mitchyBubble, this.mitchy);
  }

  private scheduleMitchyThought() {
    this.time.delayedCall(Phaser.Math.Between(11000, 22000), () => {
      if (!paused() && !this.mitchyBubble.visible && !this.bubble.visible && !this.inDialogue)
        this.mitchyThink();
      this.scheduleMitchyThought();
    });
  }

  private onAction() {
    if (this.computerPanel.isOpen) return;
    if (this.inDialogue) {
      if (!this.computerPanel.isOpen && this.activeDialogue.length) this.advanceDialogue();
      return;
    }
    if (this.inBed) return this.wake();
    const near = this.nearest(this.targets());
    if (near) {
      this.cancelWalk();
      this.interact(near);
    }
  }

  /**
   * B: back out. Closes the computer, or ends a chat — Hannah or Mitchy see
   * the visitor off with a goodbye line first.
   */
  private onCancel() {
    if (this.computerPanel.isOpen) {
      this.computerPanel.hide();
      return;
    }
    if (!this.inDialogue) return this.cancelWalk();
    if (!this.activeDialogue.length) return;
    const who = this.talkingTo;
    if (who && !this.sayingBye) {
      this.sayingBye = true;
      const lines = FAREWELLS[who];
      const line = lines[Phaser.Math.Between(0, lines.length - 1)];
      (who === 'hannah' ? this.host : this.mitchy)
        .stop()
        .setFlipX(false)
        .setFrame(who === 'hannah' ? HF.happy_0 : MF.happy_0);
      this.activeDialogue = [line];
      this.dialogueIndex = 0;
      this.onLine = null; // keep the goodbye smile
      this.dialogue.show(line, this.activeSpeaker);
      return;
    }
    this.closeDialogue();
  }

  private closeDialogue() {
    this.dialogue.hide();
    this.inDialogue = false;
    this.sayingBye = false;
    const end = this.onDialogueEnd;
    this.onLine = this.onDialogueEnd = null;
    end?.();
  }

  private openComputerPanel(reward: boolean) {
    this.inDialogue = true;
    this.activeDialogue = [];
    const seated = this.hostSeated;
    if (seated) this.host.x += 12;
    const showPanel = (projects: Project[]) => {
      if (!this.scene.isActive()) return;
      this.time.delayedCall(paused() ? 0 : 300, () => {
        this.computerPanel.show(projects, () => {
          this.inDialogue = false;
          if (seated && this.hostSeated) this.sit();
          if (reward && this.scene.isActive()) this.deliver();
        });
      });
    };

    if (this.projects) {
      showPanel(this.projects);
    } else {
      loadProjects()
        .then((projects) => {
          this.projects = projects;
          showPanel(projects);
        })
        .catch(() => {
          showPanel([]);
        });
    }
  }

  /** Talk to Hannah or Mitchy: they stop, turn to the visitor and react line by line. */
  private greet(who: 'hannah' | 'mitchy') {
    const sprite = who === 'hannah' ? this.host : this.mitchy;
    const walker = who === 'hannah' ? this.hostWalker : this.mitchyWalker;
    const lines = this.met[who] ? GREETINGS[who].again : GREETINGS[who].first;
    this.met[who] = true;
    if (who === 'hannah' && this.hostSeated) this.host.setY(TURNED);
    this.talkingTo = who;
    (who === 'hannah' ? this.bubble : this.mitchyBubble).hide();

    // turn toward the visitor
    const dx = this.player.x - sprite.x,
      dy = this.player.y - sprite.y;
    walker.face(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

    const react = (i: number) => {
      sprite.setFlipX(false);
      if (who === 'hannah') sprite.stop().setFrame(HF.happy_0);
      else if (i === 0)
        sprite.play('mitchy-wave'); // shy wave hello
      else if (i === lines.length - 1)
        sprite.stop().setFrame(MF.flustered_0); // ...awkward
      else sprite.stop().setFrame(MF.happy_0);
    };
    this.startDialogue([...lines], SPEAKERS[who], react, () => {
      this.talkingTo = null;
      if (who === 'hannah' && this.hostSeated) this.sit();
      else walker.play('idle');
    });
  }

  private startDialogue(
    lines: string[],
    speaker: Speaker = SPEAKERS.hannah,
    onLine: ((i: number) => void) | null = null,
    onEnd: (() => void) | null = null,
  ) {
    this.inDialogue = true;
    this.activeDialogue = lines;
    this.dialogueIndex = 0;
    this.activeSpeaker = speaker;
    this.onLine = onLine;
    this.onDialogueEnd = onEnd;
    onLine?.(0);
    this.dialogue.show(lines[0], speaker);
  }

  private advanceDialogue() {
    if (this.dialogue.isTyping()) {
      this.dialogue.skipTyping();
      return;
    }
    this.dialogueIndex++;
    if (this.dialogueIndex >= this.activeDialogue.length) {
      this.closeDialogue();
    } else {
      this.onLine?.(this.dialogueIndex);
      this.dialogue.show(this.activeDialogue[this.dialogueIndex], this.activeSpeaker);
    }
  }
}
