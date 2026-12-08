import type Phaser from 'phaser';
import { DEPTH } from '@/config/game';

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const transitioning = new WeakSet<Phaser.Scene>();

/** Fade without allowing double navigation from repeated keys or taps. */
export function sceneExit(scene: Phaser.Scene, key: string, data?: object): void {
  if (transitioning.has(scene)) return;
  if (reducedMotion()) { scene.scene.start(key, data); return; }
  transitioning.add(scene);
  scene.events.once('shutdown', () => transitioning.delete(scene));
  const camera = scene.cameras.main;
  camera.once('camerafadeoutcomplete', () => scene.scene.start(key, data));
  camera.fadeOut(170, 7, 15, 27);
}

export function sceneEnter(scene: Phaser.Scene): void {
  if (!reducedMotion()) scene.cameras.main.fadeIn(240, 7, 15, 27);
}

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color = '#fff4ad'): void {
  if (reducedMotion()) return;
  const label = scene.add.text(x, y, text, {
    fontFamily: 'monospace', fontSize: '13px', fontStyle: 'bold', color, stroke: '#0b1424', strokeThickness: 3,
  }).setOrigin(0.5).setDepth(DEPTH.effects + 1);
  scene.tweens.add({ targets: label, y: y - 32, alpha: 0, duration: 580, ease: 'Cubic.easeOut', onComplete: () => label.destroy() });
}

export function shockRing(scene: Phaser.Scene, x: number, y: number, tint: number): void {
  if (reducedMotion()) return;
  const ring = scene.add.circle(x, y, 8, tint, 0).setStrokeStyle(2, tint, 0.85).setDepth(DEPTH.effects);
  scene.tweens.add({ targets: ring, scale: 4, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
}
