const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.SITE_URL||require('url').pathToFileURL(require('path').resolve(__dirname,'../docs/index.html')).href;
(async()=>{
 const engine=process.argv[2]||'chromium';
 const launch=()=>({firefox,webkit,chromium}[engine]||chromium).launch({headless:true,...(['chrome','msedge'].includes(engine)?{channel:engine,args:['--disable-gpu','--disable-breakpad','--no-first-run']}: {})});
 let browser=await launch();
 try{
 const errors=[];
 for (const [width,height] of [[1440,960],[390,844],[320,568],[768,1024],[1024,768],[1920,1080],[844,390],[1280,800],[360,740]]){
 if(!browser)browser=await launch();
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<=860,reducedMotion:width===390?'reduce':'no-preference'});
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())});
 await page.goto(url,{waitUntil:'load'});page.setDefaultTimeout(12000);
 if(process.env.CAPTURE&&[1440,390,320,768].includes(width))await page.screenshot({path:'sample-'+width+'.png'});
 assert.deepEqual(errors,[]);
 const text=selector=>page.locator(selector).innerText();
 const click=selector=>page.locator(selector).click();
 const select=(selector,value)=>page.locator(selector).selectOption(value);
 assert.match(await text('#policyView'),/11,904/);assert.match(await text('#policyView'),/52.42/);
 assert.match(await text('#effect'),/10.87/);assert.match(await text('#flow'),/1,412/);
 await click('#touch');assert.equal(await page.locator('#time').inputValue(),'500');
 if(width<=860){await click('#menu');assert.equal(await page.locator('#menu').getAttribute('aria-expanded'),'true')}
 await click('nav a[href="#replay"]');assert.match(page.url(),/#replay$/);
 if(process.env.CAPTURE&&[1440,390].includes(width))await page.screenshot({path:'replay-'+width+'.png'});
 await click('[data-stage="4"]');assert.match(await text('#why'),/428/);
 await select('#scope','all');assert.match(await text('#effect'),/0.382/);
 await select('#constructor','Qwen');assert.match(await text('#effect'),/0.043/);
 await select('#fallback','1');assert.match(await text('#effect'),/0.065/);
 await select('#replayDomain','3');assert.match(await text('#flow'),/492/);
 await select('#failedModel','2');assert.match(await text('#failed'),/undefined/);
 await select('#recDomain','3');await select('#unit','prompt');assert.match(await text('#pair'),/123/);
 await select('#budget','2');await select('#domain','3');await select('#model','1');await select('#prompt','4');await select('#gate','1');assert.match(await text('#policyView'),/100 decisions/);
 const dl=page.waitForEvent('download');await click('#csv');assert.equal((await dl).suggestedFilename(),'policy-selection.csv');
 await click('#reset');assert.match(await text('#policyView'),/11,904/);
 const errs=await page.evaluate(()=>{
 let bad=[];
 for(const t of document.querySelectorAll('details'))t.open=true;
 if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page overflow');
 for(let n of document.querySelectorAll('button,select,section,figure,.controls,.bar,.intro,.simtop,h1,h2,.panel,.steps,.stats,.legend,.effect,.flow,.actions,a,summary,label,p,details')){
 if(n.clientWidth>0 && n.scrollWidth>n.clientWidth+2)bad.push(n.id||n.className||n.tagName);
 }
 for(let a of document.querySelectorAll('a[href^="#"]'))if(!document.getElementById(a.hash.slice(1)))bad.push(a.href);
 return [...new Set(bad)]});
 console.log(engine,width,errs);
 if(errs.length)errors.push(...errs.map(x=>[width,x]));
 if(width===1440){
 const all=await page.evaluate(()=>{
 let visits=0;
 for(let a of ['Codex','Qwen'])for(let b of ['0','1'])for(let d=0;d<5;d++){
  el('constructor').value=a;el('fallback').value=b;el('replayDomain').value=d;replay();visits++;
  if(/NaN|undefined|Infinity/.test(el('flow').textContent))throw Error('Replay '+[a,b,d])
 }
 for(let a=0;a<5;a++)for(let b=0;b<2;b++){el('recDomain').value=a;el('unit').selectedIndex=b;pairing();visits++}
 for(let a=0;a<5;a++)for(let b=0;b<4;b++){el('failedDomain').value=a;el('failedModel').value=b;failure();visits++}
 for(let d=0;d<4;d++)for(let m=0;m<3;m++)for(let b=0;b<9;b++)for(let g=0;g<2;g++)for(let p=0;p<5;p++){
 ['domain','model','budget','gate','prompt'].forEach((k,i)=>el(k).selectedIndex=[d,m,b,g,p][i]);policy();visits++;
 if(/NaN|undefined|Infinity/.test(el('policyView').textContent))throw Error('Policy '+[d,m,b,g,p])
 }
 return visits;
 });console.log('Views tested',all);
 }
 // Isolate Windows Edge profiles between viewport sizes.
 if(engine==='msedge'){await browser.close();browser=null}
 else await page.close();
 }
 assert.deepEqual(errors,[]);
 }finally{if(browser)await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
