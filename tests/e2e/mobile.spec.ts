import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
test('mobile portrait canvas, touch controls and judge mode work', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await page.waitForFunction(() => (window as any).__DECODIFY__?.scene.isActive('Title'));
  await expect(page.locator('#mobile-bottom')).toBeVisible();
  const canvas = page.locator('#game canvas');
  const bounds = await canvas.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(-2);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(392);
  await canvas.tap();
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('LevelSelect'));
  await page.evaluate(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('LevelSelect');
    const item = s.children.list.find((o: any) => o.text === 'UNLOCK ALL · JUDGE MODE');
    item.emit('pointerdown');
  });
  await page.waitForFunction(() => {
    const s = (window as any).__DECODIFY__.scene.getScene('LevelSelect');
    return s.cards.length === 4 && s.cards.every((c: any) => !c.locked);
  });
  await page.evaluate(() => (window as any).__DECODIFY__.scene.getScene('LevelSelect').cards[0].container.emit('pointerdown'));
  await page.waitForFunction(() => (window as any).__DECODIFY__.scene.isActive('Hud'));
  await expect.poll(() => page.evaluate(() => !!(window as any).__DECODIFY__.scene.getScene('Hud').touch)).toBe(true);
  expect(errors).toEqual([]);
});
