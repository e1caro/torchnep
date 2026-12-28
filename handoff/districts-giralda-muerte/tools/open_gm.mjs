// leaks: from the start, flood the nav mesh on a grid and report what is reachable far outside the drawn streets
const { w, eng } = await import('./sim.mjs'); const [x0,z0,x1,z1,y=0]=process.argv[4].split(',').map(Number), start=w.points[process.argv[5]??'start']; const fs=await import('fs'); let out=''; 
for (let z=z0;z<=z1;z+=2){ let r=''; for(let x=x0;x<=x1;x+=1){ const c=eng.nav.closest({x,y,z},{x:0.4,y:1,z:0.4}); r+=c?'.':'#'; } out+=String(z).padStart(5)+' '+r+'\n'; } console.log(out);
