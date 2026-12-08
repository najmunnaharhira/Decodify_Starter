import { expect, test } from '@playwright/test';
test('quick keyboard navigation during entry fade cannot trap the menu', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('LevelSelect'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Game'));
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Hud'));
  expect(errors).toEqual([]);
});
