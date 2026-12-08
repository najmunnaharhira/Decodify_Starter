import type Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { reducedMotion } from '@/core/motion';
import type { Theme } from '@/types';

/** Painted, layered atmosphere; shapes are visual-only and use no physics. */
export function addAtmosphere(scene: Phaser.Scene, theme: Theme, width: number): void {
  const cyber = theme.sky === 0x10172e || theme.sky === 0x1b102c;
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.background);
  const top = cyber ? (theme.sky === 0x1b102c ? 0x291449 : 0x102655) : theme.sky === 0x7dc4e8 ? 0x429fe8 : 0x3e3679;
  const bottom = cyber ? theme.hillNear : theme.sky === 0x7dc4e8 ? 0xf4edc1 : 0xf6a4a3;
  for (let y = -100; y < GAME.HEIGHT + 100; y += 12) {
    const t = Math.max(0, Math.min(1, (y + 100) / (GAME.HEIGHT + 200)));
    const channel = (shift: number) => Math.round(((top >> shift) & 255) * (1-t) + ((bottom >> shift) & 255) * t);
    sky.fillStyle((channel(16)<<16)|(channel(8)<<8)|channel(0));
    sky.fillRect(-160, y, GAME.WIDTH + 320, 12);
  }
  const glow = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hills - 4);
  const gx = cyber ? 730 : 790;
  const gy = 120;
  for (let i=10;i>0;i--) {
    glow.fillStyle(cyber ? theme.accent : 0xfff4cb, 0.036);
    glow.fillCircle(gx,gy,i*15);
  }
  const haze = scene.add.graphics().setScrollFactor(0.08).setDepth(DEPTH.hills - 3);
  for (let x=-150;x<width*0.08+GAME.WIDTH+240;x+=260) {
    haze.fillStyle(cyber ? theme.cloud : 0xf5f3db, 0.12);
    haze.fillEllipse(x, 270, 360, 60);
    haze.fillEllipse(x+120, 355, 390, 40);
  }
  if (!reducedMotion()) scene.tweens.add({targets:haze,x:65,alpha:0.55,duration:9000,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
  if (cyber) {
    const distant = scene.add.graphics().setScrollFactor(0.09).setDepth(DEPTH.hills - 1);
    for (let x=-80;x<width*0.09+GAME.WIDTH+180;x+=46) {
      const h=110+Math.abs((x*31)%185);
      distant.fillStyle(theme.hillFar,0.66);
      distant.fillRect(x,GAME.HEIGHT-h,36,h);
      distant.fillStyle(theme.accent,0.13);
      distant.fillRect(x+5,GAME.HEIGHT-h+10,2,h-12);
    }
    if (!reducedMotion()) for(let i=0;i<12;i++) {
      const x=(i*191+39)%GAME.WIDTH;
      const y=45+(i*73)%390;
      const streak=scene.add.rectangle(x,y,1,18+i%3*6,theme.accent,0.2).setDepth(DEPTH.hills+3).setScrollFactor(0);
      scene.tweens.add({targets:streak,y:y+105,alpha:0.04,duration:1000+i*85,repeat:-1,delay:i*120});
    }
  }
}
