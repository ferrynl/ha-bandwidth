const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
 const browser = await chromium.launch();
 try {
  for (const [width,height] of [[360,800],[412,915],[768,1024],[1366,768],[1920,1080]]) {
   const page = await browser.newPage({viewport:{width,height},hasTouch:width<800});
   await page.goto(pathToFileURL(path.resolve(__dirname,'../../ha_bandwidth/dashboard.html')).href);
   const nav = page.locator('#dashboard-page > nav button');
   assert.equal(await nav.count(),8);
   for (const button of await nav.all()) {
    assert(await button.isVisible());
    const box = await button.boundingBox();
    assert(box.height >= 44 && box.x >= 0 && box.x+box.width <= width+1);
   }
   assert(await page.locator('#settings-link').isVisible());
   assert(await page.locator('#dashboard-link').isVisible());
   await page.close();
  }
 } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
