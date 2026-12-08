import { TEX } from '@/core/textures';
import { floatText, shockRing } from '@/core/motion';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/** Patrol, telegraph, charge, recover. Never deliberately run off an edge. */
export class Sentinel extends Enemy {
  private dir = -1;
  private phase: 'patrol' | 'warning' | 'charge' | 'recover' = 'patrol';
  private until = 0;

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.sentinel);
    this.body.setSize(24, 26);
    this.body.setOffset(4, 6);
    this.points = 200;
    this.setTint(0x63e6f5);
    scene.groups.enemies.add(this);
  }

  protected tick(time: number, _delta: number): void {
    const scene = this.scene as GameScene;
    const grounded = this.body.blocked.down || this.body.touching.down;
    const safe = (dir: number) =>
      !((dir < 0 && this.body.blocked.left) || (dir > 0 && this.body.blocked.right)) &&
      (!grounded || scene.level.isSolidAt(this.x + dir * (this.body.halfWidth + 8), this.body.bottom + 4));
    if (this.phase === 'patrol') {
      if (!safe(this.dir)) this.dir *= -1;
      const player = scene.player;
      if (player && grounded && Math.abs(player.y - this.y) < 48 &&
          Math.abs(player.x - this.x) < 150 && Math.abs(player.x - this.x) > 24) {
        this.dir = player.x < this.x ? -1 : 1;
        if (safe(this.dir)) {
          this.phase = 'warning';
          this.until = time + 550;
          this.setTint(0xffc857);
          floatText(scene, this.x, this.y - 22, '!', '#ffdf87');
        }
      }
    } else if (this.phase === 'warning' && time >= this.until) {
      this.phase = 'charge';
      this.until = time + 650;
      this.setTint(0xff667c);
      shockRing(scene, this.x, this.y, 0xff667c);
    } else if (this.phase === 'charge' && (time >= this.until || !safe(this.dir))) {
      this.phase = 'recover';
      this.until = time + 850;
      this.setTint(0xb5a2ff);
    } else if (this.phase === 'recover' && time >= this.until) {
      this.phase = 'patrol';
      this.setTint(0x63e6f5);
    }
    const velocity = this.phase === 'charge' ? 185 : this.phase === 'patrol' ? 48 : 0;
    this.setVelocityX(safe(this.dir) ? this.dir * velocity : 0);
    this.setFlipX(this.dir > 0);
  }
}
