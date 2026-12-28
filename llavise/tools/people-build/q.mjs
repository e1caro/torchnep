import {load,sharp} from './lib.mjs';
for(const n of ['Male_Adult_06','Female_Adult_08'])for(const lv of ['low'])for(const p of Object.values((await load(n,lv)).prims)){const m=await sharp(p.color).metadata();console.log(n,p.key,p.idx.length/3,m.width,p.color.length>>10)}
