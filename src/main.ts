import { register } from './navigation';
import { mountControls } from './controls';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WelcomeScene } from './scenes/WelcomeScene';
import { BedroomScene } from './scenes/BedroomScene';
import { GardenScene } from './scenes/GardenScene';
import { mountGamepad } from './systems/Gamepad';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'screen',
  // The welcome and outdoor scenes use 320×240. The bedroom switches to 1152×864.
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 320,
    height: 240,
  },
  pixelArt: true, // disables anti-aliasing on all textures
  antialias: false,
  roundPixels: true,
  backgroundColor: '#f8ddea',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, WelcomeScene, BedroomScene, GardenScene],
};

register(true, (signal) => {
  mountGamepad(signal);
  mountControls(signal);
  const game = new Phaser.Game(config);
  signal.addEventListener('abort', () => game.destroy(true));
  if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
});
