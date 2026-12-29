// What the graphics card carries to memory and back between one pass and the next. A phone paints by tiles in a small memory of its own, and each big picture that it has to put away and fetch again costs it more than painting it.
// The scene is drawn with several samples a point; once they are made into one, they are of no use, and neither is its depth when nobody asks for it. And a pass that only covers the picture has no edges to be smoothed: it needs neither samples nor depth.
// What is seen is the same. ?pases=0: as the libraries do it.
export function ahorra(r, C, scene) {
  if (/[?&]pases=0/.test(location.search)) return; const I = C.inputBuffer, O = C.outputBuffer, deep = C.depthRenderTarget != null || !!I.depthTexture, gl = r.getContext(), P = r.properties;
  if (O.samples || !deep) { O.samples = 0; if (!deep) { I.resolveDepthBuffer = O.resolveDepthBuffer = false; O.depthBuffer = false; } I.dispose(); O.dispose(); } if (!gl.invalidateFramebuffer) return;
  const draw = scene.render, gone = I.stencilBuffer ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT; scene.render = function (...a) {
    draw.apply(this, a); if (this.renderToScreen || r.getRenderTarget() !== I) return; const ms = I.samples > 0 && P.get(I).__webglMultisampledFramebuffer;
    if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gone]); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); } else if (!deep) gl.invalidateFramebuffer(gl.DRAW_FRAMEBUFFER, [gone]);
  };
}
