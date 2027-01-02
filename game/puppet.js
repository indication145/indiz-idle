// ภาพใหญ่หน้าข้อมูลฮีโร่แบบแยกชิ้นส่วน (แนว Live2D): แต่ละชิ้นขยับจากจุดหมุนของตัวเอง ดาบกับเกราะไม่งอ พลิ้วได้เฉพาะผม ผ้า ไฟ
// ข้อมูลของแต่ละภาพอยู่ใน pup.js ภาพที่ไม่มีใช้ live.js แบบเดิม ภาพล้วน ไม่แตะตัวเลขในเกม ทดสอบ: node --test tests/puppet.test.js
(() => {
  'use strict';
  const { sin, cos, exp, sqrt, hypot, abs, max, min, floor, round } = Math, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, rnd = v => (v = sin(v) * 43758.5453, v - floor(v));
  const F = 10; // ช่องต่อจุด: ตำแหน่ง 2, ภาพ 2, หน้ากาก 3 (x y ชนิด), ความเข้ม, แสง, ว่าง
  const VS = 'attribute vec2 p,u;attribute vec3 m,e;varying vec2 v;varying vec3 k,x;uniform vec2 s;void main(){v=u;k=m;x=e;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
  // k.z: 0 = ปกติ, 1 = ตัดขอบด้วยตาขาว, 2 = ละอองไฟ (x.y 1 = สีเขียว ตั้งที่ hue)   x.y = ชิ้นที่เรืองตามจังหวะ 1 = ลาวาหรือไฟ 2 = มรกตหรือรอยแสงเขียว
  const FS = `precision highp float;varying vec2 v;varying vec3 k,x;uniform sampler2D t;uniform float g;
void main(){
  if(k.z>1.5){float r=length(v);vec3 c=mix(vec3(1.,.55,.16),vec3(.2,1.,.42),x.y)*pow(max(0.,1.-r),2.2)+mix(vec3(1.,.9,.6),vec3(.8,1.,.7),x.y)*pow(max(0.,1.-r*2.6),2.);gl_FragColor=vec4(c*x.x,pow(max(0.,1.-r),2.2)*x.x*.25);return;}
  vec4 c=texture2D(t,v);if(k.z>.5)c*=texture2D(t,k.xy).a;c*=x.x;
  if(x.y>1.5){float h=smoothstep(.22,.5,c.g-c.r)*smoothstep(.5,.9,c.g);c.rgb=min(c.rgb+h*g*vec3(.2,.3,.2)*c.a,c.a);}else if(x.y>0.){float h=smoothstep(.28,.62,c.r-c.b)*smoothstep(.5,.85,c.r)*smoothstep(.08,.3,c.g+c.r-1.);c.rgb=min(c.rgb+h*x.y*g*vec3(.34,.2,.05)*c.a,c.a);}
  gl_FragColor=c;
}`;
  // ---------- การขยับล้วน ไม่ยุ่งกับหน้าจอ
  class Puppet {
    constructor(o) { this.o = o; this.T = 0; this.s = {}; this.want = [0, 0]; this.seen = this.tap = -99; this.V = new Float32Array(6000 * F); this.X = new Uint16Array(30000); this.step(0); }
    // สปริง: ไล่ตามค่าเป้าแบบมีน้ำหนัก
    to(n, v, k, d, dt) { const s = this.s[n] || (this.s[n] = [0, 0]); for (let i = 0; i < 4; i++) { const h = dt / 4; s[1] += ((v - s[0]) * k - s[1] * d) * h; s[0] += s[1] * h; } return s[0]; }
    look(x, y) { this.want = [cl(x, -1, 1), cl(y, -1, 1)]; this.seen = this.T; }
    poke() { this.tap = this.T; }
    blink(t) { const n = floor(t / 3.7), x = t - n * 3.7 - (n * 7 % 5) * .35 - .6, f = v => v < 0 || v > .3 ? 0 : v < .09 ? v / .09 : v < .15 ? 1 : 1 - (v - .15) / .15; return max(f(x), n % 3 === 1 ? f(x - .38) : 0); }
    step(dt) {
      const t = this.T += dt = min(dt, .1), idle = t - this.seen > 1.6, n = t / 3.1, p = t - this.tap, act = p < 1.7; // ไม่มีนิ้วนำ = มองไปรอบๆ เอง, act = เพิ่งโดนแตะ
      this.gx = this.to('gx', idle ? .62 * sin(n) + .34 * sin(n * 2.3 + 1.3) : this.want[0], 30, 9, dt); this.gy = this.to('gy', idle ? .4 * sin(n * 1.37 + .6) + .2 * sin(n * 2.9) : this.want[1], 30, 9, dt);
      this.br = sin(t * 1.75); this.hop = this.to('hop', p < .13 ? -1 : 0, 170, 15, dt); this.ang = this.to('ang', .026 * sin(t * .9 + .4) + .032 * this.gx - (act ? .035 : 0), 40, 9, dt);
      const x = this.ang * 260 + this.gx * 9, y = this.br * 1.6 + this.hop * 10 + this.gy * 4; this.hx = x - this.to('lx', x, 70, 7, dt); this.hy = y - this.to('ly', y, 70, 7, dt); // หัวไปก่อน ผมกับผ้าตามมาทีหลัง
      this.grin = cl(this.to('grin', act && p > .1 ? 1 : 0, 190, 24, dt), 0, 1.1); this.brow = this.to('brow', act ? -4 : this.gy * -.8, 120, 18, dt); this.lid = act && p > .1 && p < 1.4 ? 0 : this.blink(t);
    }
    // ลำตัว: หายใจและถ่ายน้ำหนัก ขอบล่างของภาพนิ่งเสมอ
    body(x, y) { const H = this.o.size[1], c = this.o.chest, w = ss(0, 1, cl((H - y) / (H * .74))), q = exp(-(((y - c[1]) / 190) ** 2)); return [x + (sin(this.T * .9) * 5.5 + this.gx * 2.6) * w + (x - c[0]) * .0085 * this.br * q, y + this.hop * 9 * w - 2.6 * this.br * ss(H * .83, H * .53, y)]; }
    turn(x, y, px, py, a) { const c = cos(a), s = sin(a), dx = x - px, dy = y - py; return [px + dx * c - dy * s, py + dx * s + dy * c]; }
    // หัว: z = นูนแค่ไหน จุดที่นูนกว่าเลื่อนมากกว่าเวลาหันหน้า
    head(x, y, z) {
      const h = this.o.head, s = h.k || 1, [px, py] = h.pivot, o = this.body(px, py); if (z === undefined) { const p = this.turn(x + this.gx * 3.2 * s, y + this.gy * 1.6 * s, px, py, this.ang); return [p[0] + o[0] - px, p[1] + o[1] - py]; } // ไม่บอก z = แผ่นแบน (รัศมี ผมยาว)
      const dx = x - h.at[0], dy = y - h.at[1], R = h.r * h.r, d = z * sqrt(cl(1 - dx * dx / R - dy * dy / R / 1.5));
      const p = this.turn(x + this.gx * (3.2 + d * 6.5 - dx * abs(dx) / R * 2.2) * s, y + this.gy * (1.6 + d * 4.6) * s, px, py, this.ang); return [p[0] + o[0] - px, p[1] + o[1] - py];
    }
    // ผม ผ้า: โคนนิ่ง ยิ่งไกลโคน (at) ยิ่งแกว่งมาก lag = ตามหัวช้าแค่ไหน
    cloth(x, y, c) { const dx = x - c.at[0], dy = y - c.at[1], L = hypot(dx, dy), d = cl(L / c.len, 0, 1.4), w = d ** 1.45, q = this.T * c.sp - d * (c.k || 2.6) + (c.ph || 0), a = c.amp * w * (sin(q) + .3 * sin(q * 1.73 + 1)), g = (c.lag || 0) * w; return [(c.dir ? c.dir[0] : -dy / (L || 1)) * a - g * this.hx, (c.dir ? c.dir[1] : dx / (L || 1)) * a - g * this.hy]; }
    // edge: 1 = ชิ้นที่ชิดขอบซ้ายขวาของภาพ ตรงขอบไม่ขยับตามตัว จะได้ไม่เห็นรอยตัด
    at(k, x, y) { const p = this.move(k, x, y), g = this.o.parts[k]; if (g && g.edge) { const W = this.o.size[0], w = ss(0, 50, x) * ss(W, W - 50, x); p[0] = x + (p[0] - x) * w; } return p; }
    move(k, x, y) {
      const g = this.o.parts[k] || {}, [W, H] = this.o.size, t = this.T; let dx = 0, dy = 0;
      if (g.cloth) for (const c of g.cloth) if (!c.box || x >= c.box[0] && x <= c.box[1]) { const e = this.cloth(x, y, c); dx += e[0]; dy += e[1]; }
      if (g.fire) dx += sin(y * .045 + t * 5.2) * 4.5 * ss(g.fire[0], g.fire[1], y) * (g.fire[2] ? ss(g.fire[3], g.fire[4], abs(x - g.fire[2])) : 1); // ตัวที่ 3-5 = ไฟเฉพาะสองข้างที่ห่างจากแกนกลาง
      if (g.cloth && g.on !== 'head') { dx *= ss(0, 50, x) * ss(W, W - 50, x); dy *= ss(H, H - 76, y); } // ชิดขอบภาพไม่ขยับ จะได้ไม่เห็นรอยตัด
      if (g.on === 'head') { const p = this.head(x, y, g.z); return [p[0] + dx, p[1] + dy]; }
      if (g.neck) { const a = this.head(x, y, 0), b = this.body(x, y), w = ss(g.neck[0], g.neck[1], y); return [b[0] + (a[0] - b[0]) * w + dx, b[1] + (a[1] - b[1]) * w + dy]; }
      const b = g.bone; if (!b) { const p = this.body(x, y); return [p[0] + dx, p[1] + dy]; }
      // กระดูก: หมุนทั้งชิ้นรอบข้อ ไม่งอ fore = ข้อศอก
      const o = this.body(b.at[0], b.at[1]), a = b.amp * sin(t * b.sp + b.ph) + (b.br || 0) * this.br + (b.hop || 0) * this.hop + (b.gx || 0) * this.gx; let p = this.turn(x + dx, y + dy, b.at[0], b.at[1], a);
      if (b.fore) { const f = b.fore, e = this.turn(f.at[0], f.at[1], b.at[0], b.at[1], a); p = this.turn(p[0], p[1], e[0], e[1], ss(f.at[1] - 46, f.at[1] + 46, y) * f.amp * sin(t * b.sp + b.ph - .8)); }
      return [p[0] + o[0] - b.at[0], p[1] + o[1] - b.at[1] + (b.up || 0) * sin(t * b.sp * 1.3 + b.ph)]; // up = ลอยขึ้นลง
    }
    put(x, y, u, v, a, b, c, al, gl) { const V = this.V, n = this.n++ * F; V[n] = x; V[n + 1] = y; V[n + 2] = u; V[n + 3] = v; V[n + 4] = a; V[n + 5] = b; V[n + 6] = c; V[n + 7] = al; V[n + 8] = gl; V[n + 9] = 0; }
    grid(s, nx, ny) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = s + j * (nx + 1) + i, b = a + nx + 1; for (const q of [a, a + 1, b, b, a + 1, b + 1]) this.X[this.m++] = q; } }
    // ชิ้นหนึ่งเป็นตาข่าย: pre = ขยับในตัวชิ้นก่อน (เลื่อนม่านตา อ้าปาก) clip = เห็นเฉพาะในชิ้นนั้น post = หลังตัดขอบ (หรี่ตา)
    mesh(k, al = 1, pre, clip, post) {
      if (al <= .003) return; const [ax, ay, aw, ah, x0, y0, w, h] = this.o.atlas[k], [A, B] = this.o.sheet, g = this.o.parts[k] || {}, st = g.grid || 8, nx = max(1, round(w / st)), ny = max(1, round(h / st)), s = this.n, C = clip && this.o.atlas[clip];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let x = x0 + w * i / nx, y = y0 + h * j / ny, a = 0, b = 0; if (pre) [x, y] = pre(x, y); if (C) { a = (C[0] + (x - C[4]) / C[6] * C[2]) / A; b = (C[1] + (y - C[5]) / C[7] * C[3]) / B; } if (post) [x, y] = post(x, y);
        const p = this.at(k, x, y); this.put(p[0], p[1], (ax + aw * i / nx) / A, (ay + ah * j / ny) / B, a, b, C ? 1 : 0, al, g.glow || 0); }
      this.grid(s, nx, ny);
    }
    eyes() {
      const b = this.lid, on = 1 - ss(.72, .95, b); for (const e of this.o.eyes) { const shut = (x, y) => [x, e.y + (y - e.y) * (1 - .93 * b)], x = this.gx * e.ix, y = this.gy * e.iy;
        this.mesh('sc' + e.s, on, null, null, shut); this.mesh('ir' + e.s, on, (a, c) => [a + x, c + y], 'sc' + e.s, shut); this.mesh('la' + e.s, on, shut); this.mesh('ln' + e.s, ss(.6, .9, b)); if (this.o.atlas['br' + e.s]) this.mesh('br' + e.s, 1, (a, c) => [a, c + this.brow + b * 1.6]); }
    }
    mouth() { const m = this.grin, P = this.o.atlas.mouth, c = P[5] + P[7] * .42; this.mesh('mouth', cl(m * 5), (x, y) => [x, c + (y - c) * (.55 + .45 * m)]); }
    // ละอองไฟลอยขึ้นสองข้าง บางเม็ดอยู่หน้าตัวละคร
    embers(front) {
      const H = this.o.size[1], t = this.T; (this.o.embers || []).forEach(([a, b], k) => { for (let i = 0; i < 13; i++) {
        const q = i * 2 + k; if (q % 3 === 0 !== front) continue; const r = n => rnd(q * 127.1 + n * 311.7), z = t / (3.4 + r(1) * 3) + r(2), c = z - floor(z), x = a + (b - a) * rnd(floor(z) * 12.9 + q * 78.2) + sin(t * 1.3 + q) * 16 * c + (k ? 26 : -26) * c, y = H - 26 - c * (520 + r(3) * 420), al = ss(0, .12, c) * ss(1, .55, c) * (.6 + .4 * sin(t * 9 + q * 3)), l = (5 + r(4) * 8) * (front ? 1.25 : 1), s = this.n;
        for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.put(x + u * l, y + v * l, u, v, 0, 0, 2, al, this.o.hue || 0); this.grid(s, 1, 1); } });
    }
    // แสงวาบบนของวิเศษ [ชิ้น, x, y, รัศมี]
    flare() { const [k, x, y, r] = this.o.flare, p = this.at(k, x, y), t = this.T, al = .42 + .2 * sin(t * 1.9) + .08 * sin(t * 5.3), s = this.n; for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.put(p[0] + u * r, p[1] + v * r, u, v, 0, 0, 2, al, this.o.hue || 0); this.grid(s, 1, 1); }
    build() { this.n = this.m = 0; this.embers(false); for (const k of this.o.order) k === '@eyes' ? this.eyes() : k === '@mouth' ? this.mouth() : k === '@flare' ? this.flare() : this.mesh(k); this.embers(true); }
  }
  // ---------- วาดลงหน้าฮีโร่ ใช้ผืนเดียว หน้าถูกวาดใหม่แล้วขยับต่อ ไม่เริ่มใหม่
  const LIST = window.PUP || {}, pics = {}; let cv = null, gl = null, ug = null, us = null, sheet = '', cur = null, name = '', img = null, box = null, raf = 0, last = 0, bad = false;
  const nameOf = el => (el.currentSrc || el.src || '').split('/').pop().split(/[?#]/)[0].replace(/\.\w+$/, '');
  function start() {
    cv = document.createElement('canvas'); cv.className = 'live'; cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false }); if (!gl) throw new Error('no webgl2');
    cv.addEventListener('webglcontextlost', () => { off(); cv = gl = null; sheet = ''; });
    const pr = gl.createProgram(); for (const [k, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(pr, h); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader'); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); let o = 0; for (const [n, k] of [['p', 2], ['u', 2], ['m', 3], ['e', 3]]) { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, F * 4, o * 4); o += k; }
    ug = gl.getUniformLocation(pr, 'g'); us = gl.getUniformLocation(pr, 's'); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  function draw() {
    const [W, H] = cur.o.size, h = max(1, round(min(cv.clientHeight, cv.clientWidth * H / W) * min(devicePixelRatio || 1, 2))), w = max(1, round(h * W / H)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(us, W, H); gl.uniform1f(ug, .5 + .5 * sin(cur.T * 2.3) + .18 * sin(cur.T * 7.1)); cur.build();
    gl.bufferData(gl.ARRAY_BUFFER, cur.V.subarray(0, cur.n * F), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cur.X.subarray(0, cur.m), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, cur.m, gl.UNSIGNED_SHORT, 0);
  }
  function tick(now) { raf = 0; if (!cv || !cv.isConnected) return off(); raf = requestAnimationFrame(tick); if (now - last < (window.View && View.level < 2 ? 30 : 14)) return; cur.step((now - last) / 1000); last = now; draw(); } // เอฟเฟกต์ระดับกลางวาดครึ่งเดียว
  function off() { cancelAnimationFrame(raf); raf = 0; if (cv) cv.remove(); if (img) img.style.visibility = ''; img = null; }
  function show() {
    try {
      if (!cv) start(); if (sheet !== name) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pics[name]); gl.generateMipmap(gl.TEXTURE_2D); sheet = name; cur = new Puppet(LIST[name]); last = performance.now(); }
      cv.classList.toggle('full', img.classList.contains('full')); img.after(cv); draw(); img.style.visibility = 'hidden'; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } return true;
    } catch (e) { bad = true; off(); cv = gl = null; return false; } // เปิดจากไฟล์หรือไม่มี WebGL = กลับไปใช้ live.js
  }
  // live.js เรียกทุกครั้งที่หน้าฮีโร่ถูกวาดใหม่: คืน true = ดูแลภาพนี้แล้ว false = ไม่มีชุดชิ้นส่วนหรือกำลังโหลด (โหลดเสร็จเรียก ready)
  function on(el, stand, ready) {
    const n = el ? nameOf(el) : ''; off(); if (bad || !(n in LIST)) return false; name = n; box = stand; const p = pics[n];
    if (p && p.ok) { img = el; return show(); }
    if (!p) { const i = pics[n] = new Image(); i.onload = () => { i.ok = 1; i.ready(); }; i.onerror = () => { delete pics[n]; }; i.ready = ready; i.src = `assets/heroes/puppets/${n}.webp`; } else p.ready = ready; return false;
  }
  const live = e => img && cv && cv.isConnected && box && e.target.closest && e.target.closest('.stand') === box;
  const see = e => { if (!live(e)) return; const r = cv.getBoundingClientRect(), [W, H] = cur.o.size, k = min(r.width / W, r.height / H), h = cur.o.head; cur.look((e.clientX - r.left - r.width / 2 - (h.at[0] - W / 2) * k) / (W * k * .45), (e.clientY - r.bottom + (H - h.at[1]) * k) / (H * k * .35)); };
  for (const k of ['pointermove', 'pointerdown']) document.addEventListener(k, see, { passive: true });
  document.addEventListener('click', e => { if (live(e) && !e.target.closest('button,a')) cur.poke(); });
  window.Puppet = { on, off, Puppet, get cur() { return img ? cur : null; } };
})();
