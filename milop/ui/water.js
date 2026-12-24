// The two living things of the interface, drawn on the graphics card: the background, and the drop, which is Milop.
// The drop is liquid: it laps slowly when nothing happens, and heaves, throws off smaller drops and takes them back
// with the voice of whoever speaks. The background stands still, and so costs nothing, unless someone speaks.
import { THEMES } from './themes.js';

const NOISE = `
vec4 pm(vec4 x){return mod((x*34.+1.)*x,289.);}
float sn(vec3 v){const vec2 C=vec2(1./6.,1./3.);vec3 i=floor(v+dot(v,C.yyy)),x0=v-i+dot(i,C.xxx),g=step(x0.yzx,x0.xyz),l=1.-g,i1=min(g,l.zxy),i2=max(g,l.zxy),x1=x0-i1+C.x,x2=x0-i2+C.y,x3=x0-.5;i=mod(i,289.);
vec4 p=pm(pm(pm(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.)),j=p-49.*floor(p/49.),x_=floor(j/7.),y_=floor(j-7.*x_),x=(x_*2.+.5)/7.-1.,y=(y_*2.+.5)/7.-1.,h=1.-abs(x)-abs(y),b0=vec4(x.xy,y.xy),b1=vec4(x.zw,y.zw),s0=floor(b0)*2.+1.,s1=floor(b1)*2.+1.,sh=-step(h,vec4(0.)),a0=b0.xzyw+s0.xzyw*sh.xxyy,a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);vec4 n=1.79284291400159-.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=n.x;p1*=n.y;p2*=n.z;p3*=n.w;
vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m*=m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}`;

const BACK = `#extension GL_OES_standard_derivatives : enable
precision highp float;uniform vec2 r,c;uniform float t,w;uniform vec3 k[6];${NOISE}
vec3 ramp(float x){vec3 o=mix(k[0],k[1],smoothstep(0.,.35,x));o=mix(o,k[2],smoothstep(.35,.52,x));o=mix(o,k[3],smoothstep(.52,.68,x));o=mix(o,k[4],smoothstep(.68,.84,x));return mix(o,k[5],smoothstep(.84,1.,x));}
float silk(vec2 p){vec2 q=p*1.05;float a=sn(vec3(q+3.7,t)),b=sn(vec3(q+vec2(9.1,5.3),t)),m=sn(vec3(p*.5+vec2(a,b)*.62+1.9,t*.6));return m*.8+.17*sin((p.x*.9+p.y*1.3+m*2.4)*1.7);}
float land(vec2 p){return sn(vec3(p*.75+4.2,t*.5))*.7+sn(vec3(p*1.7+1.,t*.7))*.22;}
void main(){vec2 u=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/r,s=r/max(r.x,r.y*1.2),p=u*s*1.75;vec2 d=(u-c)*r/min(r.x,r.y);float dark=exp(-dot(d,d)*3.2),x=0.;vec3 o;
if(w<.5){float v=silk(p),l=(silk(p+.02)-v)*1.9;o=ramp(clamp(v*.52+.43+(u.y-.5)*.36-.27*dark,0.,1.))+l*.22;}
else if(w<1.5){float v=land(p*1.1),h=v*11.,f=abs(fract(h)-.5),e=fwidth(h);o=ramp(clamp(.2+v*.28+(u.y-.5)*.12,0.,1.));o+=k[4]*smoothstep(e*1.3,0.,abs(f-.5+.0))*(.2+.24*step(4.,mod(floor(h+.5),5.)))*(1.-dark*.8);}
else if(w<2.5){float v=sn(vec3(p*vec2(.6,1.)+vec2(0.,sn(vec3(p*.9,t))*.35),t))*.5+sn(vec3(p*1.5+3.,t))*.16;o=ramp(clamp(.62+v*.5-u.y*.22+.22*dark,0.,1.));}
else if(w<3.5){o=k[0]+(k[1]-k[0])*u.y*1.5;for(int i=0;i<3;i++){float n=float(i),y=u.y-(.62-n*.13)-.17*sn(vec3(p.x*.9+n*2.1,n*3.,t*.8)),z=p.x*2.6+n*4.+sn(vec3(p.x*1.4,n,t))*1.2,v=.55+.45*sn(vec3(z,n*5.,t*1.6)),b=(y<0.?exp(y*(3.1+n*1.3)):exp(-y*26.))*v*(1.-dark*.55);vec3 e=mix(k[2+i],k[3],smoothstep(-.02,-.5,y));o+=e*b*(.62-n*.07);}}
else if(w<4.5){float m=0.;for(int i=0;i<7;i++){float n=float(i);vec2 a=vec2(fract(n*.381+.13)*1.75*s.x,(1.12-fract(n*.273+t*.09*(1.+mod(n,3.)*.4)+.2)*1.3)*1.75*s.y);a.x+=sin(t*2.+n*2.3)*.07;float z=.13+.13*fract(n*.717+.3);vec2 e=p-a;m+=z*z/(dot(e,e)+.004);}
m+=smoothstep(.86,1.1,u.y)*2.;float g=smoothstep(.75,1.25,m);o=ramp(clamp(.16+.12*u.y+.3*min(1.,m*.55),0.,1.));o=mix(o,ramp(clamp(.5+.34*(1.-exp(-(m-.8)*.55)),0.,1.)),g);o=mix(o,k[1],dark*.55);}
else{float v=sn(vec3(p*.9,t))*.5+sn(vec3(p*2.3,t))*.2;o=ramp(clamp(.86+v*.1+.12*dark,0.,1.));}
gl_FragColor=vec4(o+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.,1.);}`;

// A real shape, not a picture of one: rays walk towards a surface that waves push about, with small drops that
// melt into it. m says what it is made of: x metal, y soap film, z light of its own.
const DROP = `precision highp float;uniform vec2 r;uniform float t,f,v,a,q;uniform vec3 k[5],g,m;
float waves(vec3 p){float s=sin(dot(p,vec3(1.9,1.1,.6))+t*1.3)+sin(dot(p,vec3(-1.2,2.1,.9))-t*1.1)+sin(dot(p,vec3(.7,-1.3,2.2))+t*.9)+.5*sin(dot(p,vec3(-2.7,-.9,1.6))+t*1.7);return s*.42+v*.55*(sin(dot(p,vec3(3.1,-1.7,1.1))+t*4.1)+sin(dot(p,vec3(-2.,-2.9,1.4))-t*3.5));}
float sm(float x,float y,float h){float e=max(h-abs(x-y),0.)/h;return min(x,y)-e*e*h*.25;}
float D(vec3 p){float o=length(p*vec3(1.,1.+.05*sin(t*.8)+v*.06*sin(t*6.),1.))-(.93+v*.07)-waves(p)*(.055+v*.15);
for(int i=0;i<4;i++){float n=float(i),e=t*(.55+n*.13)+n*1.9,h=.62+(.34+v*.62)*(.5+.5*sin(t*(.9+n*.21)+n*2.4))*(.35+.65*max(a,v));vec3 c=vec3(cos(e)*cos(n*1.3+t*.3),sin(n*1.3+t*.3)*.95,sin(e))*h;o=sm(o,length(p-c)-(.2-n*.022)*(.8+.35*v),.34);}return o;}
vec3 ramp(float x){vec3 o=mix(k[0],k[1],smoothstep(.0,.3,x));o=mix(o,k[2],smoothstep(.28,.56,x));o=mix(o,k[3],smoothstep(.54,.82,x));return mix(o,k[4],smoothstep(.8,1.05,x));}
vec3 room(vec3 d){float y=d.y*.5+.5;vec3 o=ramp(1.02-y*.86);o+=vec3(1.)*smoothstep(.86,.97,dot(d,normalize(vec3(-.55,.72,.45))))*.95;o+=vec3(1.)*smoothstep(.93,.99,dot(d,normalize(vec3(.7,.25,.6))))*.35;o+=g*smoothstep(.8,1.,dot(d,normalize(vec3(.35,-.85,.35))))*.55;return o;}
void main(){vec2 p=(gl_FragCoord.xy/r-.5)*4.7;float d=length(p),px=4.7/r.x;vec4 o=vec4(0.);
float glow=exp(-max(d-.95,0.)*(2.5-v))*(.5+v*.5)*smoothstep(2.35,1.5,d);o=vec4(g*glow*.6,glow*.34)*q;
for(int i=0;i<3;i++){float n=float(i),ang=atan(p.y,p.x),still=1.42+n*.38,run=1.08+fract(f*.32+n/3.)*1.2,e=mix(still,run,a)+(.012+.05*v)*sin(ang*(3.+n)+t*2.+n*2.),w=mix(.3-n*.085,.6*(1.-(run-1.08)/1.2),a);w*=smoothstep(px*2.2,0.,abs(d-e)-px*.35)*smoothstep(2.35,2.1,d);o+=vec4(mix(g,vec3(1.),.5)*w,w)*(1.-o.a);}
if(d<1.95){vec3 e=vec3(p,2.2),y=vec3(0.,0.,-1.);float z=0.,s=1.,near=9.;for(int i=0;i<44;i++){s=D(e+y*z);near=min(near,s);if(s<.003||z>4.4)break;z+=s*.72;}
if(s<.012){vec3 h=e+y*z;vec2 x=vec2(.004,0.);vec3 n=normalize(vec3(D(h+x.xyy)-D(h-x.xyy),D(h+x.yxy)-D(h-x.yxy),D(h+x.yyx)-D(h-x.yyx)));
float fr=pow(1.-max(0.,n.z),3.),in1=waves(h*.8+n*.35+vec3(3.,t*.2,1.));vec3 th=refract(y,n,.72);
vec3 body=ramp(clamp(.66-dot(th.xy,vec2(.42,-.8))*1.05+in1*.36-.2*n.z+.2*fr,0.,1.05));body=mix(body,k[0],smoothstep(.6,1.,dot(n,normalize(vec3(.3,-.45,.84))))*.34);
vec3 mir=room(reflect(y,n)),c=mix(body,mir,clamp(.16+fr*.75,0.,1.));c+=vec3(1.)*pow(max(0.,dot(reflect(y,n),normalize(vec3(-.5,.66,.56)))),38.)*.95;c+=g*fr*.42;
vec3 metal=mir*mix(.72,1.25,smoothstep(-.6,.9,n.y));float bands=smoothstep(.1,.5,abs(fract(reflect(y,n).y*1.4+n.x*.3+t*.05)-.5));metal*=mix(.42,1.12,bands);c=mix(c,metal+vec3(1.)*pow(max(0.,dot(reflect(y,n),normalize(vec3(-.5,.66,.56)))),60.),m.x);
vec3 film=.5+.5*cos(6.28*(vec3(0.,.33,.67)+dot(n,vec3(.5,.62,-.4))*1.05+in1*.22+t*.04));c=mix(c,mix(c,mix(film,vec3(1.),.42),.3+.55*fr+.12),m.y);
c+=ramp(.3)*m.z*(.04+.55*smoothstep(.1,.95,in1+.3))*(1.-fr);
o=mix(o,vec4(c,1.),smoothstep(.012,.003,s));}
else if(near<px*1.2){float e=1.-near/(px*1.2);o=mix(o,vec4(mix(k[3],g,.5),1.),e*.6);}}
gl_FragColor=vec4(min(o.rgb,vec3(1.)),min(o.a,1.));}`;

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// Both are drawn on one canvas that is not seen, and copied to their own: with a canvas on the graphics card for each,
// some phones mix them up and leave part of the background black.
let gl = null, table = null;
function program(cv, src) {
  const p = gl.createProgram(), pen = cv.getContext('2d');
  for (const [k, s] of [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, src]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(x)); gl.attachShader(p, x); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!pen || !gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  const at = {}, u = n => at[n] || (at[n] = gl.getUniformLocation(p, n));
  return { gl, u, use() { gl.useProgram(p); }, draw() {
    const w = cv.width, h = cv.height; gl.viewport(0, 0, w, h); gl.uniform2f(u('r'), w, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
    pen.globalCompositeOperation = 'copy'; pen.drawImage(table, 0, table.height - h, w, h, 0, 0, w, h);
  } };
}
function start() {
  gl = table.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return;
  gl.getExtension('OES_standard_derivatives');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}
// The canvas holds what is drawn in this frame, and no more: it is copied whole.
function room(...l) {
  const w = Math.max(...l.map(c => c.width)), h = Math.max(...l.map(c => c.height));
  if (table.width !== w || table.height !== h) { table.width = w; table.height = h; }
}

const calm = matchMedia('(prefers-reduced-motion:reduce)');
let W, B, water, ball, look = '', state = 'ready', level = 0, shown = 0, act = 0, tw = 3.1, tb = 0, run = 0, last = 0, centre = [.5, .36], dirty = true;

function size() {
  const w = innerWidth, h = innerHeight, k = THEMES[look] && THEMES[look].fine ? Math.min(2, devicePixelRatio || 1) : Math.min(1, 520 / Math.max(w, h)); // the soft ones are drawn small and stretched
  water.width = Math.max(2, Math.round(w * k)); water.height = Math.max(2, Math.round(h * k)); dirty = true;
}
export function begin(waterCanvas, ballCanvas) {
  water = waterCanvas; ball = ballCanvas; table = document.createElement('canvas'); const make = () => { start(); W = gl && program(water, BACK); B = gl && program(ball, DROP); if (look) paint(look); };
  make(); if (!W) water.remove(); if (!B) { ball.remove(); document.documentElement.classList.add('flat'); }
  table.addEventListener('webglcontextlost', e => e.preventDefault()); table.addEventListener('webglcontextrestored', () => { make(); dirty = true; });
  size(); addEventListener('resize', size); document.addEventListener('visibilitychange', () => { dirty = true; });
  requestAnimationFrame(tick);
}
export function paint(name) {
  look = THEMES[name] ? name : 'laguna'; const s = THEMES[look];
  if (W) { W.use(); W.gl.uniform3fv(W.u('k'), s.back.flatMap(rgb)); W.gl.uniform1f(W.u('w'), s.scene); }
  if (B) { B.use(); B.gl.uniform3fv(B.u('k'), s.drop.flatMap(rgb)); B.gl.uniform3fv(B.u('g'), rgb(s.glow)); B.gl.uniform3fv(B.u('m'), s.stuff); B.gl.uniform1f(B.u('q'), s.shine); }
  size(); // some backgrounds have fine lines and need more points
}
// What Milop is doing: ready, listening, thinking or speaking; and how loud, from 0 to 1.
export const mood = (s, l) => { state = s; if (l != null) level = l; };
export const wellAt = (x, y) => { if (Math.abs(centre[0] - x) + Math.abs(centre[1] - y) > .02) { centre = [x, y]; dirty = true; } };

function tick(now) {
  requestAnimationFrame(tick);
  const busy = state !== 'ready', still = calm.matches, gap = now - last;
  if (document.hidden || (!busy && act < .01 && (gap < 40 || !document.hasFocus()) && !dirty) || (still && !dirty && !busy)) return;
  if (gap < 15) return;
  const dt = Math.min(.1, gap / 1000); last = now;
  act += ((state === 'listening' || state === 'speaking' ? 1 : 0) - act) * Math.min(1, dt * 5);
  const want = state === 'thinking' ? .12 + .1 * Math.sin(now / 260) : busy ? Math.max(level, .06) : 0;
  shown += (want - shown) * Math.min(1, dt * (want > shown ? 18 : 6)); level *= Math.pow(.02, dt);
  if (!still) { tb += dt * (state === 'thinking' ? 2.1 : busy ? 1 + shown * 1.1 : .42); run += dt * (.7 + shown * 1.6); }
  const back = W && (dirty || (busy && !still)), drop = B && ball.width > 1;
  if (back || drop) room(...(back ? [water] : []), ...(drop ? [ball] : []));
  if (drop) { B.use(); B.gl.uniform1f(B.u('t'), tb); B.gl.uniform1f(B.u('f'), run); B.gl.uniform1f(B.u('v'), shown); B.gl.uniform1f(B.u('a'), still ? 0 : act); B.draw(); }
  if (back) { if (busy && !still) tw += dt * .055; W.use(); W.gl.uniform1f(W.u('t'), tw); W.gl.uniform2f(W.u('c'), centre[0], centre[1]); W.draw(); }
  dirty = false;
}
export function ballSize(px) { const s = Math.round(px * Math.min(1.5, devicePixelRatio || 1)); if (ball && ball.width !== s) { ball.width = ball.height = s; dirty = true; } }
