import {chromium} from 'playwright';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const root=process.cwd();
const server=createServer(async(req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+p);
  if(!(file===root||file.startsWith(root+path.sep)))throw new Error('Invalid path');
  const contents=await fs.readFile(file);
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(contents);
 }catch(e){res.writeHead(404);res.end('Not found')}
});
await new Promise(resolve=>server.listen(8976,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true});
let failures=[];
await fs.mkdir('site-screens',{recursive:true});
try{
 for(const size of [{width:1440,height:900,label:'desktop'},{width:390,height:844,label:'mobile'},{width:320,height:740,label:'small-phone'}]){
  for(const file of ['fbp.html','projects.html','genealogy.html','valiant-faith.html','atlas-scripturae.html','steward-os.html']){
   const page=await browser.newPage({viewport:{width:size.width,height:size.height},reducedMotion:'reduce'});
   try{
    const response=await page.goto('http://127.0.0.1:8976/'+file,{waitUntil:'domcontentloaded',timeout:25000});
    assert.equal(response.status(),200);
    await page.waitForTimeout(650);
    const h1=page.locator('h1');
    assert.equal(await h1.count(),1,file+' should have one h1');
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(overflow<=2,file+' has horizontal overflow '+overflow+' at '+size.width);
    const logo=page.locator('.site-header .brand img');
    assert((await logo.getAttribute('src'))==='images/compasslogo.png','FBP original logo is required');
    if(file==='projects.html'){
      assert(await page.getByRole('heading',{name:'Two purposes. One foundation.'}).isVisible());
      assert.equal(await page.locator('.project-card').count(),4);
    }
    if(file==='fbp.html'){
      assert(await page.locator('.fbp-launch').isVisible());
      assert.equal(await page.locator('.fbp-launch a[href="https://discord.gg/H4fNPSzPjc"]').count(),1);
      assert(await page.locator('a[href="projects.html"].fbp-homeprojects__cta').isVisible());
      assert(await page.locator('main a[href="steward-os.html"]').isVisible());
    }
    const projectMenu=page.locator('.project-menu summary');
    assert(await projectMenu.count()===1);
    if(size.width<=1100){
      const menu=page.locator('#primary-nav');const toggle=page.locator('[data-nav-toggle]');
      await toggle.focus();await page.keyboard.press('Enter');
      assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      await projectMenu.focus();await page.keyboard.press('Enter');
      assert(await page.locator('.project-menu__items a[href="projects.html"]').isVisible());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    }else{
      await projectMenu.focus();await page.keyboard.press('Enter');
      assert(await page.locator('.project-menu__items a[href="projects.html"]').isVisible());
      await page.keyboard.press('Escape');
    }
    const broken=await page.locator('main img').evaluateAll(els=>els.filter(e=>e.complete&&e.naturalWidth===0).map(e=>e.src));
    assert.deepEqual(broken.filter(src=>src.startsWith('http://127.0.0.1')),[],file+' has missing local images');
    if(size.label!=='small-phone')await page.screenshot({path:'site-screens/'+file.replace('.html','')+'-'+size.label+'.png',fullPage:true});
    console.log('PASS',file,size.label);
   }catch(e){failures.push(file+' '+size.label+': '+e.message);console.error('FAIL',file,size.label,e.message)}
   finally{await page.close()}
  }
 }
}finally{await browser.close();server.close()}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1}
