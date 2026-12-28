import { createRequire } from 'module'; const { chromium, devices } = createRequire(import.meta.url)('playwright');
// node multi.mjs s:dev[:query] ... ; dev d (1280x720) p (Pixel 7) l (Pixel 7 landscape)
const b=await chromium.launch({args:['--use-angle=swiftshader']});
for(const a of process.argv.slice(2)){const [s,d,q='']=a.split(':');const c=await b.newContext(d==='d'?{viewport:{width:1280,height:720}}:{...devices[d==='p'?'Pixel 7':'Pixel 7 landscape'],deviceScaleFactor:1.5});const p=await c.newPage();
p.on('pageerror',e=>console.log(a,'[error]',String(e).slice(0,300)));p.on('requestfailed',r=>console.log('fail',r.url()));p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});
const own={plate:"ui.hud(true);ui.title('La Calle de la Muerte','Sevilla de Abajo · la víspera',60,'ch04')",plate1:"ui.title('La calor','Barrio de Santa Cruz · las cuatro menos veinte de la madrugá',60,'ch01')",load:"ui.loading(true,'Maese Pérez','ch06')",allch:"ui._chapters(Array.from({length:12},(_,i)=>({id:'ch'+String(i+1).padStart(2,'0'),n:i+1,title:['La calor','Nadie','El Jueves','La Calle de la Muerte','Los Baños','Maese Pérez','Triana','El Santo Oficio','La Giralda','Sierpes','La Cadena','Dios abrirá'][i],unlocked:i<7})))"}[s];
await p.goto('http://localhost:8801/tests/ui.html?s='+(own?'hud':s)+(d==='d'?'':'&touch=1')+(q?'&'+q:''));await p.waitForFunction('window.eng',null,{timeout:60000});if(s!=='boot')await p.evaluate("ui.bootDone();document.getElementById('boot').style.transition='none'");if(own)await p.evaluate('{'+own+';0}');await p.waitForTimeout(2600);
await p.screenshot({path:`h/${s}_${d}.png`});await c.close();}
await b.close();
