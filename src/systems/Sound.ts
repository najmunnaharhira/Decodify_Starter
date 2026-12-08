type Effect = 'jump' | 'boost' | 'coin' | 'hit' | 'spring' | 'win' | 'lock';
const NOTES: Record<Effect, [number, number, number]> = {
  jump: [340,630,0.12], boost: [520,950,0.18], coin: [780,1240,0.14],
  hit: [170,65,0.22], spring: [180,870,0.25], win: [440,880,0.45], lock: [150,120,0.12],
};
class GameSound {
  private ctx?: AudioContext;
  muted = false;
  constructor() {
    if (typeof window === 'undefined') return;
    try { this.muted = localStorage.getItem('decodify.mute') === '1'; } catch {}
    const unlock = () => { void this.unlock(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }
  private async unlock(): Promise<void> {
    try {
      if (!this.ctx && typeof AudioContext !== 'undefined') this.ctx = new AudioContext();
      if (this.ctx?.state === 'suspended') await this.ctx.resume();
    } catch {}
  }
  toggle(): boolean {
    this.muted = !this.muted;
    try { localStorage.setItem('decodify.mute', this.muted ? '1' : '0'); } catch {}
    return this.muted;
  }
  ambient(note: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.muted || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = note;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.022, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t + 0.5);
    } catch { /* Optional audio. */ }
  }
  play(effect: Effect): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.muted) return;
    try {
      const [start,end,duration] = NOTES[effect];
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = effect === 'hit' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(start,t);
      osc.frequency.exponentialRampToValueAtTime(end,t+duration);
      gain.gain.setValueAtTime(0.0001,t);
      gain.gain.exponentialRampToValueAtTime(0.11,t+0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+duration);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(t); osc.stop(t+duration+0.01);
    } catch {}
  }
}
export const sound = new GameSound();
