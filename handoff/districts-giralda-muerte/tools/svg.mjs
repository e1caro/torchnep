import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b=await chromium.launch(); for(const f of process.argv.slice(2)){const p=await b.newPage({viewport:{width:1500,height:1500}});await p.goto('file://'+f);const s=await p.$('svg');await s.screenshot({path:f.replace('.svg','.png')});} await b.close();
