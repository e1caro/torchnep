import {load} from './lib.mjs';import {tess} from './tess.mjs';
const a=await load('Female_Adult_05'),p=a.prims.head;for(let i=0;i<p.pos.length/3;i++){const [x,y,z]=p.pos.subarray(i*3,i*3+3);if(y>1.44&&y<1.5&&z>0&&Math.abs(p.uv[i*2+1])<.6)console.log([x,y,z,Math.atan2(x,z-.0),Math.atan2(p.nrm[i*3],p.nrm[i*3+2])].map(v=>v.toFixed(3)).join(' '))}
