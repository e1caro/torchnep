// triangles by kind of part: wrap World.add before the build
import * as THREE from 'three'; const R=new URL('../../../llavise/js/', import.meta.url).href; const { World } = await import(R+'world.js'); const T={}, a0=World.prototype.add;
World.prototype.add=function(p,...a){ let n=0; p?.traverse(o=>{ if(o.isMesh&&o.geometry?.attributes?.position) n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3; }); const k=p?.name||'?'; (T[k]??=[0,0]); T[k][0]+=n; T[k][1]++; return a0.call(this,p,...a); };
await import('./sim.mjs'); console.log(Object.entries(T).sort((a,b)=>b[1][0]-a[1][0]).slice(0,22).map(([k,v])=>k+' '+Math.round(v[0])+' x'+v[1]).join('\n'));
