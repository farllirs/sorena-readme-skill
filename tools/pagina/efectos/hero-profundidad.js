// Hero con mapa de profundidad: blanco = cerca, negro = lejos. Desplazamiento máximo 24 px.
(() => {
  const caja = document.querySelector('[data-hero]');
  if (!caja || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img = caja.querySelector('img'), lienzo = document.createElement('canvas');
  const gl = lienzo.getContext('webgl', { premultipliedAlpha: false });
  if (!gl) return; // queda la foto normal
  const cargar = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  Promise.all([cargar(img.currentSrc || img.src), cargar(caja.dataset.profundidad)]).then(([foto, depth]) => {
    const sh = (tipo, codigo) => { const s = gl.createShader(tipo); gl.shaderSource(s, codigo); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.,1.-p.y)/2.;gl_Position=vec4(p,0,1);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D foto,depth;uniform vec2 d;
      void main(){float z=texture2D(depth,v).r;gl_FragColor=texture2D(foto,clamp(v-d*z,0.,1.));}`));
    gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    [foto, depth].forEach((im, n) => {
      gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.uniform1i(gl.getUniformLocation(p, n ? 'depth' : 'foto'), n);
    });
    const u = gl.getUniformLocation(p, 'd');
    const meta = { x: 0, y: 0 }, act = { x: 0, y: 0 }, lim = v => Math.max(-1, Math.min(1, v));
    let cuadro = 0;
    const pintar = () => {
      act.x += (meta.x - act.x) * 0.08; act.y += (meta.y - act.y) * 0.08;
      const r = caja.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(u, act.x * 24 / r.width, act.y * 24 / r.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      cuadro = Math.abs(meta.x - act.x) + Math.abs(meta.y - act.y) > 0.001 ? requestAnimationFrame(pintar) : 0;
    };
    const mover = (x, y) => { meta.x = lim(x); meta.y = lim(y); cuadro ||= requestAnimationFrame(pintar); };
    img.style.visibility = 'hidden'; caja.append(lienzo); pintar();
    addEventListener('resize', () => mover(meta.x, meta.y));
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mover(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); });
    let base = null;
    const inclinar = e => { if (e.gamma == null) return; base ||= { g: e.gamma, b: e.beta }; mover((e.gamma - base.g) / 20, (e.beta - base.b) / 20); };
    if (typeof DeviceOrientationEvent === 'undefined') return;
    if (typeof DeviceOrientationEvent.requestPermission === 'function') { // iPhone: exige un toque
      const b = document.createElement('button'); b.className = 'permiso'; b.textContent = 'Activar efecto 3D';
      b.onclick = async () => { try { if (await DeviceOrientationEvent.requestPermission() === 'granted') addEventListener('deviceorientation', inclinar); } finally { b.remove(); } };
      caja.append(b);
    } else addEventListener('deviceorientation', inclinar);
  }).catch(() => { img.style.visibility = ''; lienzo.remove(); });
})();
