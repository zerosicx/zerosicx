import Phaser from 'phaser';
import { paused } from '../controls';
import { clear, distance, minor, walkPath, type Floor, type Hotspot, type Point } from '../data/room';
import { sound } from '../music';
import { onPadButton, padDirections } from './Gamepad';
import { Walker, type Direction } from './Walker';

const FEET = 54;

interface Hooks {
  /** Something holds the visitor still, such as a speech box. A click or A then means "carry on". */
  busy: () => boolean;
  /** Walk somewhere a click pointed at. Scenes get the visitor up first if they need to. */
  go: (goal: Point) => void;
  arrive: (target: Hotspot) => void;
  action: () => void;
  cancel: () => void;
  /** Runs every frame with the held direction. Return true to swallow the move. */
  steer?: (dx: number, dy: number) => boolean;
}

/** The person playing: keyboard, pad and click-to-walk over a floor, with the camera following. */
export class Visitor {
  readonly sprite: Phaser.GameObjects.Sprite;
  target?: Hotspot;
  idleAt: number;
  private walker: Walker;
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private approaching = false;
  private steering = false;
  private trip = 0;
  private lastStep = 0;

  constructor(
    private scene: Phaser.Scene,
    start: Point,
    facing: Direction,
    private floor: Floor,
    private hooks: Hooks,
  ) {
    this.sprite = scene.add.sprite(start.x, start.y - FEET, 'visitor', 0).setScale(3);
    this.walker = new Walker(this.sprite, 'visitor', 0.305, 21);
    this.walker.face(facing);
    this.idleAt = scene.time.now;
    this.keys = scene.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D', false) as typeof this.keys;

    const camera = scene.cameras.main.setBounds(0, 0, 1152, 864);
    const resize = () => camera.setZoom(window.innerWidth < 768 ? 1.7 : 1);
    resize();
    camera.startFollow(this.sprite, true, 1, 1, 0, 110);
    window.addEventListener('resize', resize);
    scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (hooks.busy()) hooks.action();
      else hooks.go(camera.getWorldPoint(pointer.x, pointer.y));
    });
    const offA = onPadButton('A', hooks.action);
    const offB = onPadButton('B', hooks.cancel);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offA();
      offB();
      window.removeEventListener('resize', resize);
      this.trip++;
    });
  }

  feet() {
    return { x: this.sprite.x, y: this.sprite.y + FEET };
  }

  standAt(x: number, y: number) {
    this.sprite.setPosition(x, y - FEET);
  }

  face(dir: Direction) {
    this.walker.face(dir);
  }

  /** The closest thing in reach, preferring whatever the visitor is facing. */
  near(targets: Hotspot[]) {
    const feet = this.feet();
    const look = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.walker.dir];
    const score = (spot: Hotspot) => {
      const [x, y, w, h] = spot.box;
      const ahead = (x + w / 2 - feet.x) * look[0] + (y + h / 2 - feet.y) * look[1];
      return distance(spot, feet) + (ahead > 0 ? 0 : 60) + (minor.includes(spot.id) ? 45 : 0);
    };
    return targets
      .filter((spot) => distance(spot, feet) < this.floor.reach)
      .sort((a, b) => score(a) - score(b))[0];
  }

  go(goal: Point, target?: Hotspot) {
    this.idleAt = this.scene.time.now;
    const trip = ++this.trip;
    this.target = target;
    this.approaching = true;
    const path = walkPath(this.sprite, FEET, goal, this.floor);
    const last = path.at(-1);
    if (paused() && last) this.sprite.setPosition(last.x, last.y);
    void this.walker.walk(paused() ? [] : path).then(() => {
      if (trip !== this.trip) return;
      this.approaching = false;
      this.target = undefined;
      if (target) {
        this.walker.face(target.face);
        this.hooks.arrive(target);
      }
    });
  }

  stop() {
    this.trip++;
    this.target = undefined;
    this.approaching = false;
    void this.walker.walk([]);
  }

  update(time: number, dt: number) {
    this.move(dt);
    if ((this.walker.moving || this.steering) && time - this.lastStep > 225) {
      this.lastStep = time;
      sound('step');
    }
  }

  private move(dt: number) {
    const k = this.keys;
    const dx =
      Number(k.RIGHT.isDown || k.D.isDown || padDirections.right) -
      Number(k.LEFT.isDown || k.A.isDown || padDirections.left);
    const dy =
      Number(k.DOWN.isDown || k.S.isDown || padDirections.down) -
      Number(k.UP.isDown || k.W.isDown || padDirections.up);
    const held = !!(dx || dy);
    if (held) this.idleAt = this.scene.time.now;
    if (this.hooks.steer?.(dx, dy)) {
      this.steering = false;
      return;
    }
    if (!held) {
      if (this.approaching) {
        if (paused()) this.walker.finish();
        else this.walker.update(dt);
      } else if (this.steering) this.walker.play('idle');
      this.steering = false;
      return;
    }
    if (this.approaching) this.stop();
    const step = Math.min(12, dt * 0.29) / Math.hypot(dx, dy);
    const p = this.feet();
    if (clear(p.x + dx * step, p.y, this.floor)) this.sprite.x += dx * step;
    if (clear(this.sprite.x, p.y + dy * step, this.floor)) this.sprite.y += dy * step;
    this.walker.dir = dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.walker.play(paused() ? 'idle' : 'walk');
    this.steering = true;
  }
}
