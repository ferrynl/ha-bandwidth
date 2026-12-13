const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
(async () => {
 const root=path.resolve(__dirname,'../../ha_bandwidth');
 const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname.split('/').pop();
  if(name === 'mobile-frame'){
   res.setHeader('Content-Type','text/html');
   res.end('<body style="margin:0"><iframe title="HA ingress" src="/ingress/dashboard.html" style="border:0;width:100%;height:1800px"></iframe>');
   return;
  }
  if(name === 'traffic'){
   res.setHeader('Content-Type','application/json');
   res.end(JSON.stringify({start:'2026-12-02',end:'2026-12-02',rows:[],destinations:[],topology:[],status:{},
    buckets:[{bucket:'2026-12-02T07',rx:8000,tx:1000},{bucket:'2026-12-02T08',rx:4000,tx:3000}],
   }));
   return;
  }
  if(name === 'database-analysis'){
   res.setHeader('Content-Type','application/json');
   res.end(JSON.stringify({status:'ok',measured_at:'2026-12-13T12:00:00Z',files_bytes:{database:413237248},freelist_bytes:0,tables:[{table:'app_destinations',rows:2514274,allocated_bytes:299020288}],storage:{scheduled_backup_count:10,scheduled_backup_bytes:3000000000,scheduled_backups:[]},rollup_preview:[],optimization_preview:{router_health:{sample_rows:512,raw_payload_bytes:10000,compressed_payload_bytes:1000}}}));
   return;
  }
  if(name === 'router-health'){
   res.setHeader('Content-Type','application/json');
   res.end(JSON.stringify({configured:true,samples:[{
    timestamp:Math.floor(Date.now()/1000),reachable:true,cpu_pct:96,memory_pct:78,conntrack_pct:30,load:[1],storage_available_bytes:77528*1024,storage_used_bytes:372*1024,
    storage_total_bytes:82000*1024,database_bytes:18220,
   }]}));
   return;
  }
  if(['dashboard.html','dashboard.css','dashboard.js','tabler.css'].includes(name)){
   res.setHeader('Content-Type',name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html');
   res.end(fs.readFileSync(path.join(root,name)));
  } else {res.writeHead(503);res.end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser = await chromium.launch({executablePath: process.env.HA_BANDWIDTH_TEST_CHROMIUM});
 try {
  for (const [width,height] of [[360,800],[412,915],[768,1024],[1366,768],[1920,1080]]) {
   const page = await browser.newPage({viewport:{width,height},hasTouch:width<800});
   await page.addInitScript(()=>sessionStorage.setItem('ha-bandwidth.setup-checked','1'));
   await page.goto('http://127.0.0.1:'+server.address().port+'/ingress/dashboard.html');
   await page.locator('.app-shell').waitFor();
   assert(await page.evaluate(()=>Array.from(document.styleSheets).some(s=>s.href?.endsWith('/tabler.css') && s.cssRules.length>100)));
   await page.locator('#download-sparkline svg').waitFor();
   assert.match(await page.locator('#traffic-mix-rx').textContent(),/75%/);
   assert.equal(await page.locator('#warnings').isVisible(),false);
   assert.equal(await page.locator('body').getAttribute('data-theme'),'dark');
   if (width>=1000) {
    const top = await page.locator('main>header').boundingBox();
    const nav = await page.locator('#dashboard-nav').boundingBox();
    const content = await page.locator('#dashboard-page').boundingBox();
    assert(top.y + top.height <= nav.y && nav.y + nav.height <= content.y);
    const total = await page.locator('.traffic-total').boundingBox();
    const download = await page.locator('#download').locator('..').boundingBox();
    assert.equal(total.y, download.y);
    assert(total.width > download.width * 2);
   }
   if(width<1000) {
    const more = await page.locator('.mobile-navigation button').last().boundingBox();
    assert(more.y >= 0 && more.y + more.height < 160);
    await page.mouse.click(more.x + more.width / 2, more.y + more.height / 2);
    const menu = page.locator('#mobile-menu[open]');
    await menu.waitFor();
    assert.deepEqual(await menu.boundingBox(), {x:0,y:0,width,height});
    const health = await menu.locator('[data-kind="health"]').boundingBox();
    assert(health.y >= 0 && health.y + health.height <= height);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
   }
   const nav = page.locator('.source-navigation button:not([hidden])');
   assert.equal(await nav.count(),9);
   assert.equal(await nav.filter({hasText:'Database Center'}).count(),1);
   assert.equal(await page.locator('[data-kind="host"]').count(),1);
   for (const button of await nav.all()) {
    assert(await button.isVisible());
    const box = await button.boundingBox();
    assert(box.height >= 44 && box.x >= 0 && box.x+box.width <= width+1);
   }
   await page.locator('.source-navigation [data-kind="database"]').click();
   await page.locator('#database-results td').first().waitFor();
   assert.match(await page.locator('#database-results').textContent(),/app_destinations/);
   assert.match(await page.locator('#database-results').textContent(),/router_health/);
   assert.equal(await page.locator('#measurement-panel').isVisible(),false);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
   if(width<1000) await page.locator('.mobile-navigation button').last().click();
   await page.locator('.source-navigation [data-kind="health"]').click();
   assert.equal(await page.locator('#database-panel').isVisible(),false);
   await page.locator('#health-storage svg').waitFor();
   const title = await page.locator('#health-title').boundingBox();
   const brand = await page.locator('main>header h1').boundingBox();
   assert(Math.abs(title.x - brand.x) <= 1);
   const health = await page.locator('#health-panel').boundingBox();
   assert(health.width >= width * .9);
   assert(await page.locator('#health-storage .health-chart-area').count());
   await page.locator('#health-database svg').waitFor();
   assert.match(await page.locator('#health-primary-metrics .health-danger').textContent(),/96%/);
   assert.equal(await page.locator('#health-primary-metrics article').count(), 6);
   const moreMetrics = page.locator('details:has(#health-other-metrics) > summary');
   assert.equal(await page.locator('#health-other-metrics').isVisible(), false);
   await moreMetrics.click();
   assert(await page.locator('#health-other-metrics').isVisible());
   await moreMetrics.click();
   assert(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));
   await page.locator('[data-expand-chart="health-resources"]').click();
   await page.locator('#stability-chart-dialog[open]').waitFor();
   await page.locator('#stability-chart-close').click();
   await page.locator('#stability-chart-dialog').waitFor({state:'hidden'});
   if(width<1000) {
    await page.evaluate(() => window.scrollTo({top: document.documentElement.scrollHeight / 2, behavior:'instant'}));
    assert(await page.evaluate(() => window.scrollY > 0));
    const more = page.locator('.mobile-navigation button').last();
    const box = await more.boundingBox();
    assert(box.y >= 0 && box.y + box.height < 80);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    assert(await page.locator('#mobile-menu[open]').isVisible());
    await page.keyboard.press('Escape');
    assert.equal(await more.getAttribute('aria-expanded'), 'false');
    await more.click();
   }
   await page.locator('#dashboard-link').click();
   assert.equal(await page.evaluate(() => window.scrollY), 0);
   await page.locator('#download-sparkline svg').waitFor();
   assert.equal(await page.locator('#health-panel').isVisible(), false);
   assert.equal(await page.locator('#dashboard-link').getAttribute('aria-pressed'),'true');
   if(width<1000) await page.locator('.mobile-navigation button').last().click();
   assert(await page.locator('#settings-link').isVisible());
   assert(await page.locator('#dashboard-link').isVisible());
   await page.locator('#settings-link').click();
   assert(await page.locator('#settings-page').isVisible());
   await page.locator('.shell-toolbar .theme-select').selectOption('light');
   assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
   if(width<1000) await page.locator('[data-mobile-kind="host"]').click();
   else await page.locator('#dashboard-link').click();
   assert(await page.locator('#dashboard-page').isVisible());
   await page.reload();
   await page.locator('.app-shell').waitFor();
   assert.equal(await page.locator('body').getAttribute('data-theme'),'light');
   await page.close();
  }
  const embedded = await browser.newPage({viewport:{width:390,height:700},hasTouch:true});
  await embedded.goto('http://127.0.0.1:'+server.address().port+'/mobile-frame');
  const ingress = embedded.frameLocator('iframe');
  await ingress.locator('#download-sparkline svg').waitFor();
  const setupClose = ingress.locator('#ha-setup-dialog[open] button[type="submit"]');
  await setupClose.waitFor();
  const closeBox = await setupClose.boundingBox();
  assert(closeBox.y >= 0 && closeBox.y + closeBox.height < 160);
  await embedded.mouse.click(closeBox.x + closeBox.width / 2, closeBox.y + closeBox.height / 2);
  await ingress.locator('#ha-setup-dialog').waitFor({state:'hidden'});
  const more = await ingress.locator('.mobile-navigation button').last().boundingBox();
  assert(more.y >= 0 && more.y + more.height < 160);
  await embedded.mouse.click(more.x + more.width / 2, more.y + more.height / 2);
  const ingressMenu = ingress.locator('#mobile-menu[open]');
  await ingressMenu.waitFor();
  assert.deepEqual(await ingressMenu.boundingBox(), {x:0,y:0,width:390,height:1800});
  assert.equal(await embedded.evaluate(() => window.scrollY), 0);
  const healthLink = await ingressMenu.locator('[data-kind="health"]').boundingBox();
  assert(healthLink.y >= 0 && healthLink.y + healthLink.height <= 700);
  await embedded.mouse.click(healthLink.x + healthLink.width / 2, healthLink.y + healthLink.height / 2);
  await ingress.locator('#health-primary-metrics .health-danger').waitFor();
  assert.equal(await embedded.evaluate(() => window.scrollY), 0);
  await embedded.close();
 } finally { await browser.close(); server.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
