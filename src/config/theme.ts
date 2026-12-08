import type { Theme, ThemeName } from '@/types';

/**
 * Visual themes. A level picks one with `"theme": "cave"`.
 *
 * Colours are plain numbers so you can pass them straight to Phaser.
 * Add a theme here and it is instantly usable in any level JSON.
 */
export const THEMES: Record<ThemeName, Theme> = {
  network: { sky: 0x10172e, hillFar: 0x214d79, hillNear: 0x247d99, cloud: 0x77c6f0, accent: 0x55f9e5 },
  core: { sky: 0x1b102c, hillFar: 0x503079, hillNear: 0x8b459b, cloud: 0xc287e0, accent: 0xffa1df },
  meadow: {
    sky: 0x7dc4e8,
    hillFar: 0x86d8ab,
    hillNear: 0x3da88c,
    cloud: 0xf6fbff,
    accent: 0x3f8f4a,
  },
  cave: {
    sky: 0x191a2b,
    hillFar: 0x2b2d46,
    hillNear: 0x3a3d5c,
    cloud: 0x4b4e73,
    accent: 0x8f7bd8,
  },
  dusk: {
    sky: 0x3b2b57,
    hillFar: 0x8966a5,
    hillNear: 0xa5629b,
    cloud: 0xffc8a6,
    accent: 0xe38f5c,
  },
};

export function resolveTheme(name?: string): Theme {
  if (name && name in THEMES) return THEMES[name as ThemeName];
  return THEMES.meadow;
}
