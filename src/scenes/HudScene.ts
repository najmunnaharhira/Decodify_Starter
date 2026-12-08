import Phaser from 'phaser';
import { sound } from '@/systems/Sound';
import { reducedMotion } from '@/core/motion';
import { aiEnabled } from '@/ai/client';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Heads-up display, running as a parallel scene above the game.
 *
 * It listens to the event bus rather than reaching into GameScene. That keeps
 * the HUD replaceable: delete this file and the game still runs.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';
  private mission!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;
  private progress?: Phaser.GameObjects.Rectangle;

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);
    const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

    this.add
      .rectangle(0, 0, GAME.WIDTH, 62, 0x20204a, 0.94)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.rectangle(GAME.WIDTH/2,61,GAME.WIDTH,2,0x9e9aff,0.9).setDepth(DEPTH.hud);
    this.add.image(30, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(48, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(136, 27, '', { fontFamily: GAME.MONO, fontSize: '14px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH / 2, 16, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.mission = this.add.text(GAME.WIDTH / 2, 40, '', { fontFamily: GAME.MONO, fontSize: '12px', color: '#7ef2d0' }).setOrigin(0.5).setDepth(DEPTH.hud);
    this.progress = undefined;
    if (level?.requiredCoins) {
      this.add.rectangle(GAME.WIDTH/2, 56, 226, 3, 0x304656).setDepth(DEPTH.hud);
      this.progress = this.add.rectangle(GAME.WIDTH/2-113,56,226,3,0x7ef2d0).setOrigin(0,0.5).setScale(0,1).setDepth(DEPTH.hud+1);
    }
    const mute = this.add.text(GAME.WIDTH - 174, 27, sound.muted ? 'MUTE' : 'SOUND', { fontFamily: GAME.MONO, fontSize: '12px', color: '#b9e8ff' }).setOrigin(1, 0.5).setDepth(DEPTH.hud).setInteractive({ useHandCursor: true });
    const toggleSound = () => mute.setText(sound.toggle() ? 'MUTE' : 'SOUND');
    mute.on('pointerdown', toggleSound);
    this.input.keyboard?.on('keydown-M', toggleSound);
    this.livesText = this.add
      .text(GAME.WIDTH - 62, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    this.toast = this.add
      .text(GAME.WIDTH / 2, mobile ? 112 : GAME.HEIGHT - 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 8 },
        align: 'center',
        wordWrap: { width: 620 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('toast', ({ text }) => this.showToast(text)),
    );

    if (level?.hint) {
      this.time.delayedCall(400, () => this.showToast(mobile && level.id === '1-1' ? 'Hold an arrow to move. Tap jump twice for air boost. Stomp enemies.' : level.hint ?? ''));
    }

    if (mobile) {
      this.touch = new TouchControls(this);
      this.refreshStats();
    }

    this.events.once('shutdown', () => {
      this.toastTimer?.remove(false);
      this.toastTimer = undefined;
      this.input.keyboard?.off('keydown-M', toggleSound);
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    const required = getLevel(this.levelId)?.requiredCoins ?? 0;
    this.mission.setText(required ? `SIGNALS ${Math.min(required, gameState.levelCoins)}/${required} | ${gameState.levelCoins >= required ? 'EXIT OPEN' : 'EXIT LOCKED'} | ${aiEnabled() ? 'AI READY' : 'LOCAL GUIDE'}` : (this.touch ? 'TAP JUMP TWICE  AIR BOOST' : 'SPACE x2  AIR BOOST'));
    if (required && this.progress) {
      const fraction = Math.min(1,gameState.levelCoins/required);
      this.tweens.killTweensOf(this.progress);
      if (reducedMotion()) this.progress.setScale(fraction,1);
      else this.tweens.add({targets:this.progress,scaleX:fraction,duration:230,ease:'Cubic.easeOut'});
    }
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, 3 - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    this.toastTimer?.remove(false);
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);
    const restY = this.touch ? 112 : GAME.HEIGHT-74;
    this.toast.setY(reducedMotion() ? restY : restY+8);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      y: restY,
      duration: reducedMotion() ? 1 : 180,
      onComplete: () => {
        this.toastTimer = this.time.delayedCall(3200, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 400 });
        });
      },
    });
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
