// The sky on phones (level low). Its clouds, its stars and its moon are hundreds of sums a point, and on a phone's card they weighed as much as all the houses together. Here they are painted once, when the place or the brightness changes, into one
// picture of the whole vault (seen from below, as a round map: the zenith in the middle, the horizon a ring near the edge), already finished as the screen wants it; and then a point of sky is one look at that picture. The moon is small and
// would be blurred there, so it is painted apart, larger, in a corner that the round leaves free. It is drawn after all that is solid, so only the sky that is really seen is paid.
import * as THREE from 'three';

const N = 1024, R = 1.3, M = 144, LUNA = 0.043;   // points of the picture; how far from the middle it reaches (1 is the horizon); points of the corner of the moon, and what it shows of it (the moon is 0.036)
const VS = 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }';
const FS = /* glsl */`uniform sampler2D tCielo; uniform vec3 bodyDir, llBorde; uniform float kind; varying vec3 vDir;
void main() {
	vec3 d = normalize( vDir ); vec2 u = d.xz / ( ( 1.0 + max( d.y, -0.24 ) ) * ${(2 * R).toFixed(1)} ) + 0.5;
	if ( kind < 0.5 && dot( d, bodyDir ) > ${Math.cos(LUNA * 0.98).toFixed(6)} ) { vec3 a = normalize( cross( bodyDir, vec3( 0.0, 1.0, 0.0 ) ) ); vec2 m = vec2( dot( d, a ), dot( d, cross( a, bodyDir ) ) ) / ${(2 * LUNA).toFixed(4)} + 0.5; if ( max( abs( m.x - 0.5 ), abs( m.y - 0.5 ) ) < 0.49 ) u = m * ${(M / N).toFixed(6)}; }
	vec2 e = gl_FragCoord.xy * llBorde.xy - 0.5; gl_FragColor = vec4( textureLod( tCielo, u, 0.0 ).rgb * ( 1.0 - llBorde.z * smoothstep( 0.08, 0.62, dot( e, e ) ) ), 1.0 );
}`;

export class Cielo {
  /** sky: the vault of js/gfx.js, whose shader paints the picture; tono: the uniforms of the finish of js/ligera.js, and the words that ask for it. */
  constructor(sky, tono, finish) {
    this.sky = sky; const old = sky.material, U = this.u = old.uniforms; this.sig = new Float64Array(17); this.said = null;
    this.rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.rt.texture.name = 'cielo';
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.paint = new THREE.Mesh(g, new THREE.ShaderMaterial({ name: 'pintaCielo', depthTest: false, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...U, ...tono }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
      fragmentShader: finish + old.fragmentShader.replace('varying vec3 vDir;', 'varying vec2 vP; vec3 vDir;').replace('void main() {', `void main() {
	vec2 q = gl_FragCoord.xy; float kk = 1.0; if ( max( q.x, q.y ) < ${M}.0 ) { vec3 b = normalize( bodyDir ), a = normalize( cross( b, vec3( 0.0, 1.0, 0.0 ) ) ); vec2 m = ( q / ${M}.0 - 0.5 ) * ${(2 * LUNA).toFixed(4)}; vDir = normalize( b * sqrt( 1.0 - dot( m, m ) ) + a * m.x + cross( a, b ) * m.y ); }
	else { vec2 p = vP * ${R.toFixed(1)}; float r = dot( p, p ); vDir = vec3( 2.0 * p.x, 1.0 - r, 2.0 * p.y ) / ( 1.0 + r ); }`)
        .replace('gl_FragColor = vec4(col, 1.0);', 'gl_FragColor = vec4( acaba( col ) + ( hash2( gl_FragCoord.xy ) - 0.5 ) / 255.0, 1.0 );') })); this.paint.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.paint); this.cam = new THREE.Camera();
    sky.material = new THREE.ShaderMaterial({ name: 'cielo', side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...U, ...tono, tCielo: { value: this.rt.texture } }, vertexShader: VS, fragmentShader: FS }); sky.renderOrder = 50;
  }
  /** Before a picture: painted again if the place, the hour or the brightness is another. */
  mira(r, said) {
    if (!this.sky.visible) return; const S = this.sig, u = this.u; let i = 0, x = said !== this.said; const see = (a, b, c) => { if (S[i] !== a) { S[i] = a; x = true; } if (S[i + 1] !== b) { S[i + 1] = b; x = true; } if (S[i + 2] !== c) { S[i + 2] = c; x = true; } i += 3; };
    for (const k of ['top', 'horizon', 'ground', 'bodyCol']) { const c = u[k].value; see(c.r, c.g, c.b); } const d = u.bodyDir.value; see(d.x, d.y, d.z); if (S[15] !== u.kind.value) { S[15] = u.kind.value; x = true; } if (!x) return;
    this.said = said; const was = r.getRenderTarget(), au = r.autoClear; r.setRenderTarget(this.rt); r.autoClear = true; r.render(this.stage, this.cam); r.autoClear = au; r.setRenderTarget(was);
  }
}
