import { test, expect } from '@playwright/test';

test('homepage selects portrait artwork for phones and matching landscape art for desktop', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 0, 5, 12));
  await page.goto('/');
  const img = page.locator('.journey-hero-day img');
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(test.info().project.name === 'phone' ? /dayPortrait-/ : /dayHero-/);
  await page.clock.setFixedTime(new Date(2026, 0, 5, 22)); await page.reload();
  await expect.poll(() => page.locator('.journey-hero-night').evaluate(el => getComputedStyle(el).opacity)).toBe('1');
  await expect.poll(() => page.locator('.journey-hero-night img').evaluate((el: HTMLImageElement) => el.currentSrc)).toMatch(test.info().project.name === 'phone' ? /nightPortrait-/ : /nightHero-/);
  if (test.info().project.name === 'desktop') {
    for (const theme of ['day', 'night']) {
      await expect.poll(() => page.locator(`.journey-hero-${theme} img`).evaluate((el: HTMLImageElement) => [el.naturalWidth, el.naturalHeight])).toEqual([1920, 1080]);
    }
  }
});
