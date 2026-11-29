// Checks for hardware-accelerated WebGL2 off the main thread, so the check never
// blocks the page. Software renderers are refused: they would stutter.
try {
  const canvas = new OffscreenCanvas(1, 1);
  const gl = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) {
    postMessage(false);
  } else {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    postMessage(!/swiftshader|llvmpipe|software|basic render/i.test(renderer));
  }
} catch {
  postMessage(false);
}
