import Phaser from 'phaser';
import { reducedMotion } from '@/core/motion';
import { addAtmosphere } from '@/core/atmosphere';
import { DEPTH, GAME } from '@/config/game';
import type { Theme } from '@/types';

/**
 * Cheap parallax backdrop: three layers of shapes at different scroll factors.
 * No textures, no assets. Swap in tile sprites if you want a richer look.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);
  addAtmosphere(scene, theme, widthPx);

  if (theme.sky === 0x10172e || theme.sky === 0x1b102c) {
    const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hills - 2);
    for (let i = 0; i < 70; i++) {
      sky.fillStyle(theme.accent, i % 3 === 0 ? 0.75 : 0.28);
      sky.fillRect((i * 137 + 23) % GAME.WIDTH, (i * 71 + 14) % 330, 2, 2);
    }
    if (!reducedMotion()) {
      scene.tweens.add({ targets: sky, alpha: 0.48, duration: 2200, yoyo: true, repeat: -1 });
      for (let i = 0; i < 14; i++) {
        const mote = scene.add.rectangle((i * 193 + 30) % GAME.WIDTH, 35 + (i * 67) % 400, 3, 3, theme.accent, 0.45).setScrollFactor(0).setDepth(DEPTH.clouds);
        scene.tweens.add({ targets: mote, y: mote.y - 30, alpha: 0.12, duration: 1800 + i * 100, yoyo: true, repeat: -1 });
      }
    }
    const skyline = scene.add.graphics().setScrollFactor(0.2).setDepth(DEPTH.hills + 2);
    for (let x = -40; x < widthPx * 0.2 + GAME.WIDTH + 120; x += 74) {
      const h = 80 + Math.abs((x * 13) % 170);
      skyline.fillStyle(theme.hillFar, 1); skyline.fillRect(x, GAME.HEIGHT - h, 55, h);
      skyline.fillStyle(theme.accent, 0.35); skyline.fillRect(x, GAME.HEIGHT - h, 55, 2);
      skyline.fillStyle(0x080d19, 0.4); skyline.fillRect(x + 43, GAME.HEIGHT - h + 3, 12, h);
      skyline.fillStyle(theme.accent, 0.25); skyline.fillRect(x + 22, GAME.HEIGHT - h - 15, 2, 15);
      for (let y = GAME.HEIGHT - h + 14; y < GAME.HEIGHT - 20; y += 17) {
        const palette = [theme.accent, 0x86a6ff, 0xffb96a, 0xe58cff];
        skyline.fillStyle(palette[Math.abs(Math.floor((x+y)/17))%palette.length], 0.64);
        skyline.fillRect(x + 12, y, 6, 4); skyline.fillRect(x + 34, y, 6, 4);
      }
    }
    return;
  }

  // Sun / moon, pinned to the camera.
  const sun = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 1);
  sun.fillStyle(0xffffff, 0.18);
  sun.fillCircle(GAME.WIDTH - 150, 110, 80);
  sun.fillStyle(0xfff1bb, 0.65);
  sun.fillCircle(GAME.WIDTH - 150, 110, 52);

  // Layered pixel mountain silhouettes and small ruins give the early stages depth.
  const peaks = scene.add.graphics().setScrollFactor(0.15).setDepth(DEPTH.hills - 1);
  peaks.fillStyle(theme.hillFar, 0.65);
  for (let x = -160; x < widthPx * 0.15 + GAME.WIDTH + 300; x += 210) {
    const h = 110 + Math.abs(x % 130);
    peaks.fillTriangle(x, GAME.HEIGHT - 55, x + 115, GAME.HEIGHT - 55 - h, x + 255, GAME.HEIGHT - 55);
    peaks.fillStyle(theme.cloud, 0.20);
    peaks.fillTriangle(x + 115, GAME.HEIGHT - 55 - h, x + 150, GAME.HEIGHT - 55 - h * 0.40, x + 255, GAME.HEIGHT - 55);
    peaks.fillStyle(theme.hillFar, 0.65);
  }
  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 180) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 340, 220);
  }

  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 240) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 420, 210);
  }

  const ruins = scene.add.graphics().setScrollFactor(0.53).setDepth(DEPTH.hills + 2);
  for (let x = 180; x < widthPx * 0.53 + GAME.WIDTH; x += 410) {
    ruins.fillStyle(theme.accent, 0.28);
    ruins.fillRect(x, GAME.HEIGHT - 125, 28, 70); ruins.fillRect(x + 28, GAME.HEIGHT - 98, 42, 43);
    ruins.fillStyle(theme.cloud, 0.38); ruins.fillRect(x + 9, GAME.HEIGHT - 110, 9, 15);
  }
  const cloudWidth = widthPx * 0.1 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.1).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.75);
  if (!reducedMotion()) scene.tweens.add({ targets: clouds, x: -38, duration: 10500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 260) {
    const y = 70 + ((seed = (seed * 7 + 5) % 11) / 11) * 110;
    clouds.fillEllipse(x, y, 150, 34);
    clouds.fillEllipse(x + 50, y - 12, 100, 30);
  }
}
