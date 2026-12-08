import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import { reducedMotion } from '@/core/motion';
import type { GameScene } from '@/scenes/GameScene';

/** Original static exit collider, with a separate animated portal visual. */
export class Goal extends Phaser.Physics.Arcade.Image {
  declare body: Phaser.Physics.Arcade.StaticBody;
  private halo: Phaser.GameObjects.Ellipse;
  private rim: Phaser.GameObjects.Ellipse;
  private status: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.goal);
    this.setOrigin(0.5, 1);
    this.y = y + GAME.TILE_SIZE / 2;
    this.setDepth(DEPTH.items);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    // The artwork is independent of the physics image: collision size is unchanged.
    this.setAlpha(0.01);
    const cy = this.y - 39;
    scene.add.rectangle(x, this.y - 39, 58, 82, 0x142237, 0.96)
      .setStrokeStyle(3, 0x537d91).setDepth(DEPTH.items - 2);
    this.halo = scene.add.ellipse(x, cy, 38, 65, 0x3de2cd, 0.28).setDepth(DEPTH.items - 1);
    this.rim = scene.add.ellipse(x, cy, 44, 70, 0x0b1220, 0)
      .setStrokeStyle(3, 0x7ef2d0, 0.92).setDepth(DEPTH.items);
    this.status = scene.add.text(x, this.y - 91, 'EXIT OPEN', {
      fontFamily: GAME.MONO, fontSize: '10px', color: '#7ef2d0', backgroundColor: '#101b2b',
      padding: { x: 4, y: 2 },
    }).setOrigin(0.5).setDepth(DEPTH.items + 1);
    const groundGlow = scene.add.ellipse(x,this.y-2,66,10,0x7ef2d0,0.13).setDepth(DEPTH.items-3);
    if (!reducedMotion()) {
      scene.tweens.add({targets:groundGlow,alpha:0.3,scaleX:1.15,duration:1100,yoyo:true,repeat:-1});
      scene.tweens.add({ targets: this.halo, scaleX: 0.65, alpha: 0.45, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  setLocked(locked: boolean): void {
    const tint = locked ? 0xff8a92 : 0x7ef2d0;
    this.halo.setFillStyle(tint, 0.28);
    this.rim.setStrokeStyle(3, tint, 0.92);
    this.status.setText(locked ? 'EXIT LOCKED' : 'EXIT OPEN').setColor(locked ? '#ffadb5' : '#7ef2d0');
  }
}
