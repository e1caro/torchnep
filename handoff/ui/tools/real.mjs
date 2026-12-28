import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-webgl','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const [mode,dev]=process.argv.slice(2); const c=await b.newContext(dev==='d'?{viewport:{width:1280,height:720}}:{...devices[dev==='p'?'Pixel 7':'Pixel 7 landscape'],deviceScaleFactor:1.5}); const p=await c.newPage(); p.setDefaultTimeout(400000);
p.on('pageerror',e=>console.log('[error]',String(e).slice(0,300)));p.on('request',r=>{if(!/localhost|^data:|^blob:/.test(r.url()))console.log('EXTERNAL',r.url())});p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
const shot=n=>p.screenshot({path:`final2/${n}_${dev}.png`,timeout:400000}).then(()=>console.log('shot',n));
await p.goto('http://localhost:8801/?q=low'+(mode==='ch'?'&ch=ch03':''),{waitUntil:'commit'});
if(mode==='title'){await p.waitForSelector('#boot-label');await p.waitForTimeout(2500);await shot('boot');await p.waitForSelector('.t-col .mbtn');await p.waitForTimeout(9000);await shot('title');}
else{await p.waitForFunction("document.querySelector('#loading.on')").catch(()=>{});await shot('loading');await p.waitForFunction("document.querySelector('#tcard.on')");await p.evaluate("(()=>{const t=ui=>0;const u=window.__llavise.ui;u.eng.gfx.fade=u.eng.gfx.fadeTo=0;const o=u.tcard.classList.remove.bind(u.tcard.classList);u.tcard.classList.remove=(...a)=>{if(!window.__let)return;o(...a)};})()");await p.waitForTimeout(6000);await shot('plate');
await p.evaluate("(()=>{window.__let=1;const u=window.__llavise.ui;u.tcard.classList.remove('on');u._endLine();u.line('lagarto','¡Lagarto, lagarto! Eso lo dicen arriba pa espantar la mala suerte, niña. Aquí abajo es mi nombre.');setTimeout(()=>u._advance(true),300)})()");await p.waitForTimeout(5000);await shot('dialogo');
await p.evaluate("(()=>{const u=window.__llavise.ui;u._endLine();u.lineOff();u.inGame=true;u._choice=null;u.closeAll();u.openPause()})()");await p.waitForTimeout(4000);await shot('pausa');}
await b.close();
