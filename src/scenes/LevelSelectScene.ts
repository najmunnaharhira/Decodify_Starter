import Phaser from 'phaser';
import { reducedMotion, sceneEnter, sceneExit } from '@/core/motion';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { WORLDS, type World } from '@/levels/worlds';
import { save } from '@/systems/SaveManager';
import { gameState } from '@/systems/GameState';
import type { LevelDef } from '@/types';

const STAGE_COLORS = [0x73e9b6, 0xffbd7d, 0x58dcff, 0xf5a1ff];

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

/**
 * Level select. Shows every level in the world, greys out locked ones, and
 * starts the chosen level. Progression is read from the save file.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(): void {
    this.cards = [];
    this.selected = 0;
    sceneEnter(this);
    const theme = resolveTheme('network');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 64, 'Choose a Level', {
        fontFamily: GAME.FONT,
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b2430',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME.WIDTH / 2, 106, 'Beat a level to unlock the next one', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#e6f0ff',
      })
      .setOrigin(0.5);

    let worldIndex = 0;
    for (const world of WORLDS) {
      this.add
        .text(GAME.WIDTH / 2, 168 + worldIndex * 210, world.name, {
          fontFamily: GAME.MONO,
          fontSize: '14px',
          color: '#ffe9a8',
        })
        .setOrigin(0.5);

      world.levels.forEach((level, localIndex) => {
        this.createCard(world, level, localIndex, 168 + worldIndex * 210 + 108);
      });
      worldIndex += 1;
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 34,
        '← →  select        ENTER  play        1-9  quick play        U  unlock all        ESC  back',
        { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    const judge = this.add.text(GAME.WIDTH / 2, 427, 'UNLOCK ALL · JUDGE MODE', { fontFamily: GAME.MONO, fontSize: '15px', color: '#7ef2d0', backgroundColor: '#122a3e', padding: { x: 14, y: 10 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    const unlock = () => { save.unlockAll(WORLDS.flatMap(w => w.levels.map(l => l.id))); this.scene.restart(); };
    judge.on('pointerdown', unlock);
    this.select(0);

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-U', unlock);
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-9])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private createCard(world: World, level: LevelDef, localIndex: number, y: number): void {
    const unlocked = save.isUnlocked(level.id);
    const height = 168;
    const gap = 14;
    const width = Math.min(230, (GAME.WIDTH - 48 - (world.levels.length - 1) * gap) / world.levels.length);
    const total = world.levels.length * width + (world.levels.length - 1) * gap;
    const x = GAME.WIDTH / 2 - total / 2 + width / 2 + localIndex * (width + gap);

    const accent = STAGE_COLORS[this.cards.length % STAGE_COLORS.length];
    const frame = this.add.rectangle(0, 0, width, height, 0x16202e, 0.92).setOrigin(0.5);
    const ribbon = this.add.rectangle(0, -height/2+3, width-6, 5, accent, unlocked ? 1 : 0.55);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const number = this.add
      .text(0, -height / 2 + 8, level.id, {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5, 0);

    const name = this.add
      .text(0, -22, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '22px',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: width - 30 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 34, best ? `best  ${best.coins} coins  ·  ${best.score} pts` : 'not played yet', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 26, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        fontStyle: 'bold',
        color: unlocked ? '#7ef2d0' : '#c98a8a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, ribbon, number, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
    if (!reducedMotion()) {
      container.setAlpha(0.15).setY(y + 12);
      this.tweens.add({ targets: container, alpha: 1, y, duration: 260, delay: localIndex * 45, ease: 'Cubic.easeOut' });
    }
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : STAGE_COLORS[i % STAGE_COLORS.length], active ? 0.95 : 0.46);
      card.frame.setFillStyle(active ? 0x1f2d40 : 0x16202e, 0.94);
      if (!reducedMotion()) this.tweens.add({ targets: card.frame, scaleX: active ? 1.025 : 1, scaleY: active ? 1.025 : 1, duration: 140 });
    });
  }

  private move(delta: number): void {
    this.select(this.selected + delta);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      if (!reducedMotion()) this.cameras.main.shake(120, 0.004);
      return;
    }

    gameState.startRun(card.level.id);
    sceneExit(this, SCENES.GAME, { levelId: card.level.id });
  }
}
