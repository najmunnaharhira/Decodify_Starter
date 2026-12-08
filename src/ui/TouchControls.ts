import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { input } from '@/systems/InputManager';

/**
 * On-screen controls for touch devices.
 *
 * They talk to the same InputManager as the keyboard, so the player code does
 * not know or care which one is in use. Add buttons here for new actions.
 */
export class TouchControls {
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor(private scene: Phaser.Scene) {
    this.makeButton(70, GAME.HEIGHT - 62, 48, '◀', 'left');
    this.makeButton(178, GAME.HEIGHT - 62, 48, '▶', 'right');
    this.makeButton(GAME.WIDTH - 74, GAME.HEIGHT - 64, 54, '↑', 'jump');
  }

  private makeButton(
    x: number,
    y: number,
    radius: number,
    glyph: string,
    action: 'left' | 'right' | 'jump',
  ): void {
    const accent = action === 'jump' ? 0xffc8ed : 0x9cefff;
    const idle = action === 'jump' ? 0x662b82 : 0x154879;
    const circle = this.scene.add
      .circle(x, y, radius, idle, 0.88)
      .setStrokeStyle(3, accent, 0.95)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: false });

    const label = this.scene.add
      .text(x, y, glyph, {
        fontFamily: GAME.FONT,
        fontSize: `${Math.round(radius * 0.8)}px`,
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    const press = (down: boolean) => {
      input.setTouch(action, down);
      circle.setFillStyle(down ? (action === 'jump' ? 0xad479a : 0x267f9d) : idle, 0.88);
    };

    circle.on('pointerdown', () => press(true));
    circle.on('pointerup', () => press(false));
    circle.on('pointerout', () => press(false));
    circle.on('pointerupoutside', () => press(false));

    this.objects.push(circle, label);
  }

  destroy(): void {
    input.setTouch('left', false);
    input.setTouch('right', false);
    input.setTouch('jump', false);
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
  }
}
