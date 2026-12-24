import {test,expect,type Page} from '@playwright/test';

/** One navy look everywhere; only the opening artwork follows the visitor's clock (components/sky.tsx). */
const NAVY='rgb(27, 35, 51)';
const night=(page:Page)=>page.locator('.journey-hero-night').evaluate(el=>getComputedStyle(el).opacity);

test('the opening artwork follows the computer clock, also while the tab stays open',async({page})=>{
 await page.clock.install({time:new Date(2026,0,5,18,58)});await page.goto('/');
 await expect.poll(()=>night(page)).toBe('0');
 await page.clock.fastForward('03:00');
 await expect.poll(()=>page.evaluate(()=>document.documentElement.dataset.sky)).toBe('night');
 await page.clock.runFor(1000);await expect.poll(()=>night(page)).toBe('1');
});

for(const scheme of ['light','dark'] as const)test(`pages stay navy with no switch (${scheme} system, old Day choice saved)`,async({page})=>{
 await page.addInitScript(()=>{try{localStorage.setItem('jb.theme','light')}catch{}});
 await page.emulateMedia({colorScheme:scheme,reducedMotion:'reduce'});
 for(const path of ['/about','/projects','/content']){
  await page.goto(path);await expect(page.locator('body')).toHaveCSS('background-color',NAVY);
  await expect(page.getByRole('button',{name:/^Colour mode/})).toHaveCount(0);
 }
 await page.goto('/');
 await expect(page.locator('#contact')).toHaveCSS('background-color',NAVY);
 await expect(page.locator('.journey-stills #about .home-dial').first()).toHaveCSS('background-color',NAVY);
 // Creator (YouTube & Instagram) is the one light section.
 await expect(page.locator('.journey-stills #creator')).toHaveCSS('background-color','rgb(246, 243, 238)');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
