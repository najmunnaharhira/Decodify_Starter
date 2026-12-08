import Phaser from 'phaser';
import { reducedMotion, sceneEnter, sceneExit } from '@/core/motion';
import { sound } from '@/systems/Sound';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { save } from '@/systems/SaveManager';

/**
 * Boot: build the generated art and restore tuning, then move on.
 * Nothing is drawn here — this scene exists so the rest of the game can assume
 * textures already exist. Animations are registered at the end of preload, so
 * custom spritesheets have loaded by then.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

/**
 * Preload: the place to load external files.
 *
 * The starter has none, so this scene is instant. It is still here because
 * every workshop participant eventually adds a sprite, and this is where it
 * goes. See docs/CHARACTERS.md for the full draw → export → load walkthrough.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Ready-made examples live in public/assets/demo-*.png. Uncomment to try
    // them before drawing your own (see docs/CHARACTERS.md).
    // this.load.spritesheet('demo-hero', 'assets/demo-hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    // this.load.image('demo-npc', 'assets/demo-npc.png');
    // this.load.spritesheet('demo-enemy', 'assets/demo-enemy.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // Your hero: an 8-frame strip, 32×32 per frame (256×32 total).
    // this.load.spritesheet('my-hero', 'assets/hero.png', {
    //   frameWidth: 32,
    //   frameHeight: 32,
    // });
    //
    // NPC or single sprite: a 32×32 PNG with a transparent background.
    // this.load.image('npc-smith', 'assets/npc-smith.png');
    //
    // Then point `PLAYER_SPEC.texture` (src/content/player.ts) or the level
    // object's `"texture"` at the new key.
  }

  create(): void {
    // Animations are registered *after* preload, so a custom hero sheet is
    // guaranteed to exist when the animation frames are resolved.
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.resetArmed = false;
    sceneEnter(this);
    const theme = resolveTheme('network');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;
    for (let i=0;i<6;i++) {
      const color=[0x4edfff,0x8c8bff,0xf5a1ff][i%3];
      const line=this.add.rectangle(25+i*17,155+i*42,18,3,color,0.65);
      if(!reducedMotion()) this.tweens.add({targets:line,alpha:0.2,duration:850+i*100,yoyo:true,repeat:-1});
    }
    const mobile = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    this.add.rectangle(centerX, 270, 710, 460, 0x20183e, 0.82).setStrokeStyle(3, 0xac9cff, 0.95);
    this.add.text(centerX, 64, 'CODE CATALYSTS  /  MISSION 01', { fontFamily: GAME.MONO, fontSize: '15px', color: '#79e5ed' }).setOrigin(0.5);
    const ring = this.add.circle(centerX, 295, 72, 0x0b273e, 0.8).setStrokeStyle(3, 0x57dbef, 0.7);
    if (!reducedMotion()) this.tweens.add({ targets: ring, scale: 1.12, alpha: 0.55, duration: 1200, yoyo: true, repeat: -1 });

    const title = this.add
      .text(centerX, 150, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '72px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#1b2430',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000055', 12);
    if (!reducedMotion()) {
      title.setAlpha(0).setY(130);
      this.tweens.add({ targets: title, alpha: 1, y: 150, duration: 430, ease: 'Cubic.easeOut' });
      const scan = this.add.rectangle(centerX, 88, 680, 2, 0x67e8f9, 0.28);
      this.tweens.add({ targets: scan, y: 470, duration: 3800, repeat: -1, ease: 'Linear' });
    }

    this.add
      .text(centerX, 214, 'THE GLITCH PROTOCOL  /  RESTORE THE SIGNAL', {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        color: '#eaf3ff',
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 300, PLAYER_SPEC.texture, 0).setScale(3);
    hero.play('player-run');
    if (!reducedMotion()) this.tweens.add({
      targets: hero,
      y: 284,
      duration: 420,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const playFrame = this.add.rectangle(centerX, 392, 340, 54, 0x66329a, 0.95).setStrokeStyle(3, 0xf8a6ff);
    if (!reducedMotion()) this.tweens.add({ targets: playFrame, alpha: 0.72, duration: 1000, yoyo: true, repeat: -1 });
    this.add
      .text(centerX, 392, mobile ? 'TAP TO PLAY' : 'ENTER / TAP TO PLAY', {
        fontFamily: GAME.FONT,
        fontSize: '24px',
        color: '#ffd166',
      })
      .setOrigin(0.5)
      .setShadow(0, 3, '#00000066', 6);

    this.add
      .text(
        centerX,
        444,
        mobile ? 'TOUCH ARROWS  MOVE  /  TAP JUMP TWICE  AIR BOOST' : 'A / D  MOVE     SPACE x2  AIR BOOST     ESC  PAUSE     M  SOUND',
        {
          fontFamily: GAME.MONO,
          fontSize: '13px',
          color: '#dbe7ff',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(centerX, GAME.HEIGHT - 28, 'CODE CATALYSTS   ·   R resets saved progress', {
        fontFamily: GAME.MONO,
        fontSize: '12px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.play());
    this.input.keyboard?.on('keydown-SPACE', () => this.play());
    this.input.once('pointerdown', () => this.play());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
    this.input.keyboard?.on('keydown-M', () => { this.footer.setText(sound.toggle() ? 'SOUND OFF' : 'SOUND ON'); });
  }

  private play(): void {
    sceneExit(this, SCENES.LEVEL_SELECT);
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer.setText('CODE CATALYSTS   ·   R resets saved progress').setColor('#c9d6e8');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
