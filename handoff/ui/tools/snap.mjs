import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url,out,w=1200,h=900,full]=process.argv.slice(2); const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+w,height:+h}});
p.on('pageerror',e=>console.log(String(e).slice(0,300))); await p.goto(url); await p.evaluate('document.fonts.ready'); await p.waitForTimeout(700); await p.screenshot({path:out,fullPage:!!full}); await b.close();
