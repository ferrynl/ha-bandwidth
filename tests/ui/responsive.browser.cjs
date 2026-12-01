const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
(async () => {
 const root=path.resolve(__dirname,'../../ha_bandwidth');
 const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.split('/').pop();
  if(['dashboard.html','dashboard.css','dashboard.js','tabler.css'].includes(name)){
   res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');
   res.end(fs.readFileSync(path.join(root,name)));
  } else {res.writeHead(503);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser = await chromium.launch();
 try {
  for (const [width,height] of [[360,800],[412,915],[768,1024],[1366,768],[1920,1080]]) {
   const page = await browser.newPage({viewport:{width,height},hasTouch:width<800});
   await page.addInitScript(()=>sessionStorage.setItem('ha-bandwidth.setup-checked','1'));
   await page.goto('http://127.0.0.1:'+server.address().port+'/ingress/dashboard.html');
   await page.locator('.app-shell').waitFor();
   assert(await page.evaluate(()=>Array.from(document.styleSheets).some(s=>s.href?.endsWith('/tabler.css') && s.cssRules.length>100)));
   if(width<1000) {
     const mobile=page.locator('.mobile-navigation');
     assert((await mobile.boundingBox()).y < height/2);
     await page.locator('[data-mobile-kind="device"]').click();
     assert.equal(await page.locator('[data-mobile-kind="device"]').getAttribute('aria-pressed'),'true');
     await page.locator('.mobile-navigation button').last().click();
   }
   const nav = page.locator('.source-navigation button');
   assert.equal(await nav.count(),8);
   for (const button of await nav.all()) {
    assert(await button.isVisible());
    const box = await button.boundingBox();
    assert(box.height >= 44 && box.x >= 0 && box.x+box.width <= width+1);
   }
   assert(await page.locator('#settings-link').isVisible());
   assert(await page.locator('#dashboard-link').isVisible());
   await page.locator('#settings-link').click();
   assert(await page.locator('#settings-page').isVisible());
   await page.locator('.shell-toolbar select').selectOption('light');
   assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
   if(width<1000) await page.locator('[data-mobile-kind="host"]').click();
   else await page.locator('#dashboard-link').click();
   assert(await page.locator('#dashboard-page').isVisible());
   await page.reload();
   await page.locator('.app-shell').waitFor();
   assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
   await page.close();
  }
 } finally { await browser.close(); server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
