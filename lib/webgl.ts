// Software rendering (no GPU, or a blocked driver) draws each frame on the
// CPU: about a third of a second per frame, which freezes the page. The
// poster stays instead. Browsers refuse the context when they fall back to
// software on their own; a renderer that was chosen deliberately (SwiftShader
// in headless Chromium, llvmpipe on Linux) is caught by name.
const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|software|basic render/i;

export function canWebGL(allowSoftware: boolean): boolean {
  try {
    const gl = document
      .createElement("canvas")
      .getContext("webgl2", { failIfMajorPerformanceCaveat: !allowSoftware });
    if (!gl) return false;
    if (allowSoftware) return true;
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    return !SOFTWARE_GL.test(renderer);
  } catch {
    return false;
  }
}
