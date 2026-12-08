import { chromium } from '@playwright/test';
import { mkdir, rename } from 'node:fs/promises';
import { resolve } from 'node:path';

const dir = resolve('demo-output');
await mkdir(dir, {recursive:true});
const browser = await chromium.launch({headless:true});
const context = await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir,size:{width:1280,height:800}}});
const page = await context.newPage();
const video = page.video();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const wait = ms => page.waitForTimeout(ms);
const scene = key => page.waitForFunction(k => window.__DECODIFY__?.scene.isActive(k), key, {timeout:8000});
async function caption(title, detail) {
  await page.evaluate(({title,detail}) => {
    let el = document.getElementById('demo-caption');
    if (!el) {
      el = document.createElement('aside');
      el.id = 'demo-caption';
      Object.assign(el.style,{position:'fixed',bottom:'0',left:'0',right:'0',zIndex:'999',background:'#081525f5',color:'#e3f8ff',padding:'12px 28px',font:'16px system-ui',pointerEvents:'none',borderTop:'2px solid #49cfe1',boxSizing:'border-box'});
      document.body.appendChild(el);
    }
    el.replaceChildren();
    const strong=document.createElement('strong');strong.textContent=title;strong.style.color='#78eadd';
    el.append(strong,document.createElement('br'),document.createTextNode(detail));
  }, {title,detail});
}
async function stage(n) {
  await page.goto('http://localhost:4317/');
  await scene('Title');
  await page.keyboard.press('Enter');
  await scene('LevelSelect');
  await page.keyboard.press('u');
  await page.waitForFunction(() => {
    const s=window.__DECODIFY__.scene.getScene('LevelSelect');
    return s.cards?.length===4 && s.cards.every(c=>!c.locked);
  });
  await page.keyboard.press(String(n));
  await scene('Game');
  await scene('Hud');
}
async function move(ms, jump=false) {
  await page.keyboard.down('ArrowRight');
  if (jump) { await page.keyboard.down('Space'); await wait(240); await page.keyboard.up('Space'); await wait(180); await page.keyboard.press('Space'); }
  await wait(ms);
  await page.keyboard.up('ArrowRight');
}
try {
  await page.goto('http://localhost:4317/');
  await scene('Title');
  await caption('CODE CATALYSTS | Decodify - The Glitch Protocol','Automated capture of the actual browser game. Goal: transform a basic buggy platformer into a polished adventure.');
  await wait(6500);
  await page.keyboard.press('Enter');
  await scene('LevelSelect');
  await page.keyboard.press('u');
  await wait(850);
  await caption('Four stages | Judge mode','Two original stages plus two new environments. Judge mode unlocks stages for evaluation.');
  await wait(5500);
  await page.keyboard.press('1');
  await scene('Game');
  await caption('First Steps | Responsive platforming','Keyboard and touch share movement controls. Jump twice for an air boost; collect signals.');
  await move(500); await wait(300); await move(550,true); await wait(2200);
  await stage(2);
  await caption('The Toolkit | Mechanics','Springs, moving platforms, air boost, visual feedback and authored mission guidance.');
  await move(450); await wait(1500); await move(600,true); await wait(2500);
  await stage(3);
  await caption('Corrupted Network | NPC guidance','PATCH provides immediate authored guidance. This public-safe recording uses offline mode, not a live model response.');
  await move(260); await wait(5500);
  await caption('Signal gates | Strategic play','Collect five signals to unlock the exit. Sentinels telegraph charges. Camera and particle effects are cosmetic.');
  await move(600,true); await wait(1200); await move(800,true); await wait(3500);
  await stage(4);
  await caption('Quantum Core | Final challenge','Eight signals unlock the exit. Advanced hazards and adaptive Sentinel behavior raise the challenge.');
  await move(400); await wait(1600); await move(700,true); await wait(3500);
  await caption('Implementation & value','Phaser 3 + TypeScript + Vite. JSON levels, modular enemies, saved progression, optional Gemini gateway and offline fallback.');
  await wait(6500);
  await caption('Code Catalysts | Source and playable demo','github.com/najmunnaharhira/Decodify_Starter | Public build uses offline fallback; live AI must be demonstrated separately.');
  await wait(5000);
  if(errors.length) throw new Error(errors.join('\n'));
} finally {
  await context.close();
  await browser.close();
  if(video) await rename(await video.path(),resolve(dir,'decodify-gameplay.webm'));
}
