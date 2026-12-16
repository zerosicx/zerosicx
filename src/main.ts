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
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1152,
    height: 864,
  },
  pixelArt: true, // disables anti-aliasing on all textures
  antialias: false,
  roundPixels: true,
  backgroundColor: '#f8ddea',
  scene: [BootScene, WelcomeScene, BedroomScene, GardenScene],
};

register(true, (signal) => {
  mountGamepad(signal);
  mountControls(signal);
  const game = new Phaser.Game(config);
  signal.addEventListener('abort', () => {
    // destroy() skips the SHUTDOWN event, which is where scenes let go of buttons and timers.
    for (const scene of game.scene.getScenes(true)) scene.sys.shutdown();
    game.destroy(true);
  });
  if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
});
