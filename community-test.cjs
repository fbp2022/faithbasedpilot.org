const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const width of [1440,390,1101,320]){
 const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(5000);
 const root='http://127.0.0.1:8000/';
 await p.goto(root+'fbp.html',{waitUntil:'domcontentloaded'});
 await p.getByRole('link',{name:'Explore the community'}).click();
 await p.waitForURL(root+'community.html');
 await p.evaluate(()=>document.fonts.ready);
 console.log('layout',width,await p.evaluate(()=>[document.body.scrollWidth,document.querySelector('header').offsetHeight,document.fonts.check('600 32px "Playfair Display"')]));
 if(width===1440||width===390)await p.screenshot({path:'shots/FBP-'+(width===1440?'Desktop':'Mobile')+'.png',fullPage:true});
 assert.equal(await p.locator('main a.btn').count(),2);
 for(const link of await p.locator('main a.btn').all())assert.equal(await link.getAttribute('href'),'https://discord.gg/H4fNPSzPjc');
 assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
 const toggle=p.locator('[data-nav-toggle]');
 if(width<=1100){await toggle.focus();await p.keyboard.press('Enter');assert.equal(await toggle.getAttribute('aria-expanded'),'true');}
 const nav=p.locator('#primary-nav a[aria-current]');
 assert(await nav.isVisible());assert.equal(await nav.innerText(),'Community');
 if(width<=1100){await p.keyboard.press('Escape');assert.equal(await toggle.getAttribute('aria-expanded'),'false');}
 await p.locator('main .btn').first().focus();
 await p.keyboard.press('Tab');
 assert.equal(await p.evaluate(()=>document.activeElement.hash),'#together');
 await p.keyboard.press('Enter');await p.waitForURL(root+'community.html#together');
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'atlas-scripturae.html');
 await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>document.activeElement.getAttribute('href')),'https://discord.gg/H4fNPSzPjc');
 console.log('PASS',width);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});