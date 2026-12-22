/* Мини-помощник WebGL2: программы, текстуры, сетка. Если WebGL2 нет, на странице остаются обычные фото. */
const GL3 = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function open(canvas, alpha) {
    if (calm) return null;
    const gl = canvas.getContext('webgl2', { alpha, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;\n' + src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(p, s);
      }
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      const loc = {};
      return { use: () => gl.useProgram(p), u: n => n in loc ? loc[n] : loc[n] = gl.getUniformLocation(p, n) };
    };
    const texture = async (src, mip = true) => {
      const im = new Image(); im.src = src; await im.decode();
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 6) }
      return { t, a: im.naturalWidth / im.naturalHeight };
    };
    /* сетка nx на ny по квадрату 0..1 */
    const grid = (nx, ny) => {
      const v = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint32Array(nx * ny * 6); let k = 0;
      for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { v[k++] = x / nx; v[k++] = y / ny }
      k = 0;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; ix.set([a, a + 1, b, b, a + 1, b + 1], k); k += 6 }
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return () => { gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_INT, 0) };
    };
    const bind = (i, tex) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex.t) };
    return { gl, program, texture, grid, bind };
  }
  /* кадры идут, только пока элемент на экране */
  function loop(el, draw) {
    let on = false, id = 0, last = 0;
    const tick = t => { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; draw(t / 1000, dt); id = on ? requestAnimationFrame(tick) : 0 };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(tick) }, { rootMargin: '10%' }).observe(el);
  }
  /* загрузка начинается заранее, но не мешает заставке */
  const near = (el, go) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); go() } }, { rootMargin: '160% 0px' }); o.observe(el) };

  return { open, loop, near };
})();
