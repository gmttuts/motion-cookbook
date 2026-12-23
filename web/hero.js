/* Home page hero: one library, many motions. The same films keep rebuilding themselves into a new space:
   a wall, a tunnel, a dome, a spiral. One WebGL2 draw call; every film is a layer of one texture array.
   window.MC_HERO (tools/web.mjs) = { wide, small }: the sheets made by tools/hero.mjs.
   No WebGL2: the sheet itself is the backdrop. Reduced motion or data saver: the wall, still, no video. */
(() => {
  const root = document.getElementById("hero"); if (!root || !window.MC_HERO) return;
  const P = innerWidth < 761, M = window.MC_HERO[P ? "small" : "wide"], N = P ? 150 : 216, T = Math.PI * 2;
  const reduced = MC.reduced, saver = !!navigator.connection?.saveData;
  const pp = root.querySelector(".hx-pp");
  let on = !reduced.matches && !saver, seen = true;
  const flat = () => { root.classList.add("flat"); root.style.setProperty("--sheet", `url("${M.sheet}")`); pp.hidden = true; };

  /* ---------- drawing ---------- */
  const cv = root.querySelector("canvas"), gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) { flat(); return; }
  const TW = M.w, TH = M.h, a = new Float32Array(N * 12);
  const VS = `#version 300 es
in vec2 c;in vec3 iP;in vec3 iR;in vec3 iU;in vec2 iS;uniform vec3 V;out vec2 uv;out float L;out float D;
void main(){vec3 q=iP+iR*c.x*iS.x*.5+iU*c.y*iS.x*.3125;uv=vec2(c.x*.5+.5,.5-c.y*.5);L=iS.y;D=-q.z;float n=20.,f=9000.;
gl_Position=vec4(q.x*V.z/V.x*2.,q.y*V.z/V.y*2.,(D*(f+n)-2.*f*n)/(f-n),D);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 uv;in float L;in float D;uniform sampler2DArray S;uniform vec3 B;uniform vec2 F;out vec4 o;
void main(){vec2 u=uv;float k=1.;if(!gl_FrontFacing){u.x=1.-u.x;k=.8;}
vec3 t=texture(S,vec3(u,floor(L+.5))).rgb*k;vec2 h=vec2(.8,.5),q=abs(uv*vec2(1.6,1.)-h)-h+.045;
float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.045,a=clamp(.5-d/max(fwidth(d),1e-4),0.,1.)*smoothstep(60.,240.,D);
if(a<.02)discard;o=vec4(mix(t,B,smoothstep(F.x,F.y,D)),a);}`;
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { flat(); return; }
  gl.useProgram(p);
  const at = (n) => gl.getAttribLocation(p, n), un = (n) => gl.getUniformLocation(p, n), uV = un("V"), uB = un("B"), uF = un("F");
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(at("c")); gl.vertexAttribPointer(at("c"), 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, a.byteLength, gl.DYNAMIC_DRAW);
  [["iP", 3], ["iR", 3], ["iU", 3], ["iS", 2]].forEach(([n, size], i) => { const l = at(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 48, i * 12); gl.vertexAttribDivisor(l, 1); });
  const TA = gl.TEXTURE_2D_ARRAY;
  gl.bindTexture(TA, gl.createTexture());
  gl.texStorage3D(TA, Math.floor(Math.log2(TW)) + 1, gl.RGBA8, TW, TH, M.n);
  gl.texParameteri(TA, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(TA, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(TA, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension("EXT_texture_filter_anisotropic"); if (an) gl.texParameterf(TA, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  const tc = document.createElement("canvas"); tc.width = TW; tc.height = TH; const tx = tc.getContext("2d");
  let dirty = false;
  const put = (k, src, sx, sy, sw, sh) => { tx.drawImage(src, sx, sy, sw, sh, 0, 0, TW, TH); gl.texSubImage3D(TA, 0, 0, 0, k, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, tc); dirty = true; };
  let W = 1, H = 1, sharp = 2; const focal = P ? 540 : 900;
  const size = () => { const d = Math.min(sharp, devicePixelRatio || 1); W = root.clientWidth; H = root.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); gl.viewport(0, 0, cv.width, cv.height); };
  // The backdrop is the page's own colour, read every frame, so the films fade with the light/dark change.
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); probe.canvas.width = probe.canvas.height = 1;
  let bgS = "", bg = [1, 1, 1];
  const backdrop = () => { const s = getComputedStyle(root).backgroundColor; if (s !== bgS) { bgS = s; const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(s); if (m) bg = [m[1] / 255, m[2] / 255, m[3] / 255]; else { probe.fillStyle = s; probe.fillRect(0, 0, 1, 1); bg = [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => x / 255); } } return bg; };
  let fog = [1300, 3600], ready = false;
  const draw = () => {
    if (!ready || gl.isContextLost()) return;
    const b = backdrop(); gl.clearColor(b[0], b[1], b[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (dirty) { gl.generateMipmap(TA); dirty = false; }
    gl.uniform3f(uV, W, H, focal); gl.uniform3f(uB, b[0], b[1], b[2]); gl.uniform2f(uF, fog[0], fog[1]);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
  };

  /* ---------- the spaces: tile i at time t -> [x, y, z, normal, up, width], px, y up, camera at 0 looking down -z ---------- */
  const wrap = (v, n) => ((v % n) + n) % n, D = Math.PI / 180;
  // rotateX(24deg) rotateY(-16deg) rotateZ(11deg), as CSS would do it
  const tilt = (x, y, z) => { let c = Math.cos(11 * D), s = Math.sin(11 * D); [x, y] = [x * c - y * s, x * s + y * c]; c = Math.cos(-16 * D); s = Math.sin(-16 * D); [x, z] = [x * c + z * s, -x * s + z * c]; c = Math.cos(24 * D); s = Math.sin(24 * D); [y, z] = [y * c - z * s, y * s + z * c]; return [x, -y, z]; };
  const wn = tilt(0, 0, 1), wu = tilt(0, -1, 0);
  const SPACES = [
    { fog: [2300, 5600], f: (i, t) => { // wall: columns sliding past each other
      const c = P ? 8 : 12, R = Math.ceil(N / c), w = 500, k = i % c, x = (k - (c - 1) / 2) * (w + 30), y = (wrap(Math.floor(i / c) + k * .37 + t * (k % 2 ? .13 : -.13), R) - R / 2 + .5) * (w * .625 + 30), q = tilt(x, y, 0);
      return [q[0], q[1], q[2] - 1500, wn[0], wn[1], wn[2], wu[0], wu[1], wu[2], w]; } },
    { fog: [1300, 3600], f: (i, t) => { // tunnel: rings turning against each other
      const k = P ? 9 : 12, R = 560, L = Math.ceil(N / k) * 214, b = Math.floor(i / k), g = (i % k) / k * T + t * .06 * (b % 2 ? 1 : -1), z = wrap(b * 214 + t * 170, L) - L + 260;
      return [Math.cos(g) * R, Math.sin(g) * R, z, -Math.cos(g), -Math.sin(g), 0, 0, 0, -1, T * R / k * .97]; } },
    { fog: [1300, 3600], f: (i, t) => { // dome: a curved screen, seen from the middle
      const r = 6, k = N / r, w = i % r, g = (wrap(Math.floor(i / r) + (w % 2) * .5 + t * (w % 2 ? .22 : -.22), k) / k - .5) * T, R = k * 330 / T, s = Math.sin(g), c = Math.cos(g);
      return [s * R, (w - 2.5) * 212, -c * R + R - (P ? 1150 : 1300), -s, -(w - 2.5) * .09, c, 0, 1, 0, 316]; } },
    { fog: P ? [1300, 3600] : [1500, 4300], f: (i, t) => { // spiral
      const n = P ? 7 : 9, u = wrap(i + t * 1.7, N) / N, g = u * T * n, R = P ? 640 : 1080, y = (u - .5) * (P ? 2500 : 2900);
      return [Math.sin(g) * R - y * .18, y, Math.cos(g) * R - (P ? 1500 : 1880), Math.sin(g), -.1, Math.cos(g), .18, 1, 0, T * R / (N / n) * .98]; } },
  ];
  const STAY = 6, ss = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10)), rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const RND = Array.from({ length: N }, (_, i) => [rnd(i), rnd(i + 9) - .5, rnd(i + 5) - .5]);
  let clock = 0, k = 0, since = 0, mx = 0, my = 0, still = !on;
  function place() {
    const A = SPACES[(k + 3) % 4], B = SPACES[k], m0 = still ? 1 : ss(since / 2);
    fog = [0, 1].map((j) => A.fog[j] + (B.fog[j] - A.fog[j]) * m0);
    const cy = Math.cos(mx * .3), sy = Math.sin(mx * .3), cp = Math.cos(my * -.18), sp = Math.sin(my * -.18);
    for (let i = 0; i < N; i++) {
      const v = B.f(i, clock), m = still ? 1 : ss((since - RND[i][0] * .75) / 1.35);
      if (m < 1) { const o = A.f(i, clock), w = Math.sin(m * Math.PI); for (let j = 0; j < 10; j++) v[j] = o[j] + (v[j] - o[j]) * m; v[0] += w * RND[i][2] * 420; v[1] += w * RND[i][1] * 420; v[2] -= w * 260; }
      let [x, y, z, nx, ny, nz, ux, uy, uz, w] = v, l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let rx = uy * nz - uz * ny, ry = uz * nx - ux * nz, rz = ux * ny - uy * nx; l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l;
      const j = i * 12; put3(j, x, y, z + 1100); put3(j + 3, rx, ry, rz); put3(j + 6, ny * rz - nz * ry, nz * rx - nx * rz, nx * ry - ny * rx);
      a[j + 2] -= 1100; a[j + 9] = w; a[j + 10] = (i * 7) % M.n;
    }
    function put3(j, x, y, z) { const X = x * cy + z * sy, Z = -x * sy + z * cy; a[j] = X; a[j + 1] = y * cp - Z * sp; a[j + 2] = y * sp + Z * cp; }
  }

  /* ---------- the films that move: one video, cut into cells ---------- */
  let vid = null, vt = -1, films = true;
  function video() {
    if (vid || saver || !films) return;
    vid = document.createElement("video"); vid.muted = vid.loop = vid.playsInline = true; vid.setAttribute("muted", ""); vid.setAttribute("aria-hidden", "true"); vid.tabIndex = -1; vid.className = "hx-v"; vid.src = M.video; root.append(vid);
  }
  function frame() {
    if (!vid || vid.readyState < 2 || vid.currentTime === vt) return; vt = vid.currentTime;
    M.live.forEach((layer, j) => put(layer, vid, (j % M.vcols) * M.vw, Math.floor(j / M.vcols) * M.vh, M.vw, M.vh));
  }

  /* ---------- clock ---------- */
  let raf = 0, last = 0, slow = 0, count = 0, mouse = null;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const gap = last ? now - last : 16, dt = Math.min(.05, gap / 1000); last = now;
    clock += dt; since += dt; if (since > STAY) { since = 0; k = (k + 1) % 4; }
    const e = Math.min(1, dt * 2.6); mx += ((mouse ? mouse[0] : Math.sin(clock * .31) * .2) - mx) * e; my += ((mouse ? mouse[1] : Math.cos(clock * .23) * .1) - my) * e;
    frame(); place(); draw();
    // A slow machine first gets fewer pixels, then still films, before it gets a stutter.
    if (gap < 250) { slow += gap; if (++count === 90) { if (slow / count > 24) { if (sharp > 1) { sharp = sharp > 1.5 ? 1.5 : 1; size(); } else if (films) { films = false; vid?.remove(); vid = null; } } slow = count = 0; } }
  }
  function run() {
    const go = on && seen && ready && !document.hidden;
    if (go && !raf) { last = 0; still = false; video(); raf = requestAnimationFrame(tick); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (vid) go ? vid.play().catch(() => {}) : vid.pause();
  }
  const label = () => { pp.toggleAttribute("data-paused", !on); pp.setAttribute("aria-label", MC.t(on ? "hero.pause" : "hero.play")); };
  pp.addEventListener("click", () => { on = !on; label(); run(); });
  reduced.addEventListener?.("change", (e) => { if (e.matches) { on = false; label(); run(); } });
  new IntersectionObserver((es) => { seen = es.at(-1).intersectionRatio > .1; run(); }, { threshold: [0, .1, .2] }).observe(root);
  document.addEventListener("visibilitychange", run);
  root.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = root.getBoundingClientRect(); mouse = [(e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5]; });
  root.addEventListener("pointerleave", () => (mouse = null));
  addEventListener("resize", () => { size(); if (!raf) draw(); });
  // While paused the colours still have to follow the light/dark fade.
  new MutationObserver(() => { const end = performance.now() + 900, g = () => { if (!raf) draw(); if (performance.now() < end) requestAnimationFrame(g); }; g(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  cv.addEventListener("webglcontextlost", () => { on = false; run(); flat(); });
  label(); MC.onLang(label); size();

  /* ---------- start: the sheet goes up a few films per frame, then the first space builds itself ---------- */
  const sheet = new Image(); sheet.decoding = "async"; sheet.src = M.sheet;
  sheet.decode().then(async () => {
    for (let i = 0; i < M.n; i++) { put(i, sheet, (i % M.cols) * M.w, Math.floor(i / M.cols) * M.h, M.w, M.h); if (i % 8 === 7) await new Promise((r) => setTimeout(r)); }
    ready = true; place(); draw(); root.classList.add("in"); run();
  }).catch(() => { pp.hidden = true; });
})();
