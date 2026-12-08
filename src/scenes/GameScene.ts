import Phaser from 'phaser';
import { floatText, reducedMotion, shockRing } from '@/core/motion';
import { requestGuide } from '@/ai/guide';
import { aiEnabled } from '@/ai/client';
import { sound } from '@/systems/Sound';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Coin } from '@/entities/Coin';
import type { Enemy } from '@/entities/Enemy';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import { getLevel, nextLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * The level scene: builds the world, owns the player, and resolves every
 * interaction (collect, stomp, hurt, bounce, finish).
 *
 * Deliberately flat — you can read it top to bottom. Systems live in
 * `src/systems` so this file stays about *rules*, not plumbing.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private guideRequested = new WeakMap<Npc, { pending: boolean; count: number; coins: number; lives: number; at: number }>();
  private sceneRun = 0;
  private nextGateHintAt = 0;
  private nextTrailAt = 0;
  private wasGrounded = false;
  private tuning?: TuningPanel;
  /** Last-seen platform positions, so we can compute their per-frame motion. */
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.platformPrev.clear();
    this.guideRequested = new WeakMap();
    this.sceneRun += 1;
    this.nextGateHintAt = 0;
    this.nextTrailAt = 0;
    this.wasGrounded = false;
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    this.level.goal?.setLocked(Boolean(def.requiredCoins));

    const spawn = this.level.tileToWorld(def.playerStart.x, def.playerStart.y);
    this.player = createPlayer(this, spawn.x, spawn.y);

    this.setupCamera();
    this.setupCollisions();

    // HUD is a parallel scene so it never scrolls or fades with the camera.
    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
    });

    this.bindKeys();
    const motif = def.theme === 'core' ? [110, 164.81, 130.81, 196, 110, 0, 130.81, 0] : [130.81, 196, 164.81, 220, 130.81, 0, 196, 0];
    let beat = 0;
    this.time.addEvent({ delay: 560, loop: true, callback: () => {
      const note = motif[beat++ % motif.length];
      if (note && !this.finished && !this.dying) sound.ambient(note);
    } });

    this.events.once('shutdown', () => {
      this.sceneRun += 1;
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    // Live-tunable gravity.
    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    const grounded = this.player.body.blocked.down || this.player.body.touching.down;
    if (grounded && !this.wasGrounded && !reducedMotion()) {
      for (let i=0;i<4;i++) {
        const dust = this.add.circle(this.player.x+(i-1.5)*4,this.player.body.bottom-2,2,0xc5e5e5,0.45).setDepth(DEPTH.effects);
        this.tweens.add({targets:dust,x:dust.x+(i-1.5)*13,y:dust.y-7,alpha:0,scale:1.7,duration:270,onComplete:()=>dust.destroy()});
      }
    }
    this.wasGrounded = grounded;
    this.player.update(time, delta);
    this.carryRiders();
    if (!reducedMotion() && time >= this.nextTrailAt && Math.abs(this.player.body.velocity.x) > 170) {
      this.nextTrailAt = time + 85;
      const ghost = this.add.image(this.player.x, this.player.y, this.player.texture.key, this.player.frame.name).setFlipX(this.player.flipX).setTint(0x65dce9).setAlpha(0.22).setDepth(DEPTH.player - 1);
      this.tweens.add({ targets: ghost, alpha: 0, duration: 180, onComplete: () => ghost.destroy() });
    }

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /* ------------------------------------------------------------- setup */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.setZoom(1.18);
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    if (!reducedMotion()) cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      const npc = object as Npc;
      npc.talk(this.time.now);
      this.refreshGuide(npc);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished && !this.dying) this.scene.restart({ levelId: this.levelDef.id });
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private refreshGuide(npc: Npc): void {
    if (this.finished || this.dying || !this.levelDef.requiredCoins || !aiEnabled()) return;
    const previous = this.guideRequested.get(npc);
    if (previous && (previous.pending || previous.count >= 3 || this.time.now - previous.at < 5000 || (Math.abs(gameState.levelCoins - previous.coins) < 3 && gameState.lives === previous.lives))) return;
    const request = { pending: true, count: (previous?.count ?? 0) + 1, coins: gameState.levelCoins, lives: gameState.lives, at: this.time.now };
    this.guideRequested.set(npc, request);
    const run = this.sceneRun;
    void requestGuide({ npc: npc.npcName, level: this.levelDef.name,
      hint: this.levelDef.hint ?? '', lives: gameState.lives,
      coins: gameState.levelCoins, requiredCoins: this.levelDef.requiredCoins,
    }).then(lines => {
      request.pending = false;
      if (run !== this.sceneRun || !npc.active || this.finished || this.dying) return;
      if (lines) {
        npc.setLines(lines);
        bus.emit('toast', { text: 'AI guide online: speak to ' + npc.npcName + ' again.' });
      } else {
        bus.emit('toast', { text: 'Guide offline: local mission advice remains available.' });
      }
    });
  }

  private handleCoin(coin: Coin): void {
    if (this.finished || this.dying || !coin.collect()) return;
    gameState.addCoin();
    sound.play('coin');
    floatText(this, coin.x, coin.y - 8, '+10');
    const required = this.levelDef.requiredCoins ?? 0;
    if (required > 0 && gameState.levelCoins === required) {
      this.level.goal?.setLocked(false);
      if (this.level.goal) shockRing(this, this.level.goal.x, this.level.goal.y - 39, 0x7ef2d0);
    }
    if (required > 0 && gameState.levelCoins <= required) {
      bus.emit('toast', { text: gameState.levelCoins === required ? 'SIGNAL RESTORED — exit unlocked!' : `SIGNALS ${gameState.levelCoins}/${required}` });
    }
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive || this.dying || this.finished || gameState.lives <= 0) return;

    const player = this.player;
    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      sound.play('boost');
      player.bounce();
      gameState.addScore(enemy.points);
      floatText(this, enemy.x, enemy.y - 12, '+' + enemy.points, '#9af9ee');
      this.burst(enemy.x, enemy.y, 0x9a6cff, 8);
      if (!reducedMotion()) this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    sound.play('hit');
    this.burst(player.x, player.y, 0xff6b6b, 5);
    if (!gameState.loseLife()) { this.dying = true; this.player.kill(); this.gameOver(); }
  }

  private handleSpring(spring: Spring): void {
    if (this.finished || this.dying) return;
    const player = this.player;
    // Only launch when not already travelling upward: avoids re-triggering.
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    sound.play('spring');
    player.springBounce();
    this.burst(spring.x, spring.y - 8, 0xff8ba5, 6);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    sound.play('hit');
    const alive = gameState.loseLife();
    if (!reducedMotion()) this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (alive) this.scene.restart({ levelId: this.levelDef.id });
      else this.gameOver();
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying || gameState.lives <= 0) return;
    const required = this.levelDef.requiredCoins ?? 0;
    if (gameState.levelCoins < required) {
      if (this.time.now >= this.nextGateHintAt) {
        this.nextGateHintAt = this.time.now + 2200;
        sound.play('lock');
        bus.emit('toast', { text: `Exit locked: collect ${required - gameState.levelCoins} more signals.` });
      }
      return;
    }
    this.finished = true;
    sound.play('win');

    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    this.burst(this.player.x, this.player.y - 24, 0x7ef2d0, 18);
    shockRing(this, this.player.x, this.player.y, 0x7ef2d0);

    this.time.delayedCall(550, () => this.finishRun('complete'));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    const result: RunResult = {
      outcome,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  /**
   * Carry whoever stands on a moving platform by its per-frame motion.
   *
   * We cannot use `platform.body.deltaX()` here: Arcade resets its delta after
   * the physics step, so by the time the scene's `update` runs it is always 0.
   * Instead we remember where each platform was last frame and move the rider
   * by the difference.
   */
  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    if (reducedMotion()) return;
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
