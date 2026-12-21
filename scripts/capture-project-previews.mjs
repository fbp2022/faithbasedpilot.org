import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await fs.mkdir('images/project-previews',{recursive:true});
const jobs=[
 {name:'innumerable-stars',url:'https://genealogy.faithbasedpilot.org/#abraham',scroll:0,expected:/Innumerable|Abraham|genealogy/i},
 {name:'valiant-landing',url:'https://valiantfaith.faithbasedpilot.org/',scroll:0,expected:/Valiant|prayer|faith/i},
 {name:'atlas-demo',url:'https://atlas.faithbasedpilot.org/',scroll:0,expected:/Atlas|Scripturae|Scripture/i},
];
let failures=0;
for(const job of jobs){
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'});
 try{
   const response=await page.goto(job.url,{waitUntil:'domcontentloaded',timeout:50000});
   await page.waitForTimeout(6000);
   let txt=(await page.locator('body').innerText({timeout:8000})).slice(0,4000);
   if(!job.expected.test(txt)||/checking your browser|error 403|access denied/i.test(txt))throw new Error('Page not suitable for public screenshot: '+txt.slice(0,100));
   await page.evaluate(()=>{document.querySelectorAll('input[type="text"],input[type="email"]').forEach(e=>e.blur())});
   await page.screenshot({path:'images/project-previews/'+job.name+'.webp',type:'jpeg',quality:78}); 
   // JPEG browser images are written with the correct .jpg suffix below
   await fs.rename('images/project-previews/'+job.name+'.webp','images/project-previews/'+job.name+'.jpg');
   console.log('Captured '+job.name+' — '+response?.status()+' — '+page.url());
 }catch(e){console.error('Capture failed for '+job.name+': '+e.message);failures++}
 await page.close();
}
await browser.close();
if(failures)process.exitCode=1;
