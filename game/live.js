// ภาพใหญ่ในหน้าข้อมูลฮีโร่ขยับเบาๆ แบบมีชีวิต: บิดภาพนิ่งภาพเดียวด้วย WebGL ใช้ได้ทุกตัวทุกร่าง ไม่ต้องทำภาพเพิ่ม
// หน้าไม่บิดเบี้ยว เท้านิ่ง อกหายใจ หัวเอียงนิดๆ ส่วนที่อยู่ไกลกลางตัว (ผม ชายผ้า ปีก) พลิ้วมากกว่า จุดอ้างอิงคือ FACE ใน ui.js
// เวลาเดินจากนาฬิกาเดียว หน้าถูกวาดใหม่ภาพจึงไม่เริ่มขยับใหม่ เปิดจากไฟล์ (WebGL อ่านภาพไม่ได้) ใช้การหายใจด้วย CSS แทน
(() => {
  'use strict';
  const MOVE = { sway: .024, breath: .018, tilt: .05, cloth: .046, turn: .24, lean: .05, hop: .03 }; // ความแรง คิดเป็นส่วนของความกว้างภาพ (tilt lean = เรเดียน turn = ส่วนของขนาดหน้า)
  const Z = 1.16; // ผืนวาดใหญ่กว่าภาพเท่านี้ (ยึดกลางล่าง) ผมกับอาวุธจึงขยับเลยขอบภาพได้ ไม่ถูกบีบ ต้องตรงกับ .stand>.live ใน style.css
  const RIG = window.RIG || {}; // จุดตาและแขนของแต่ละภาพ (rig.js) ภาพที่ไม่มีขยับแบบทั่วไป
  // กะพริบตาทุกราว 4 วินาที บางครั้งสองทีติด: 0 = ลืม 1 = หลับ
  const lid = x => x < 0 || x > .26 ? 0 : x < .08 ? x / .08 : x < .13 ? 1 : 1 - (x - .13) / .13, blink = t => { const n = Math.floor(t / 4.1), x = t - n * 4.1 - (n * 7 % 5) * .3; return Math.max(lid(x - 1), n % 3 === 1 ? lid(x - 1.36) : 0); };
  // หลับตา: เปลือกตาสีผิว (S) เลื่อนลงมาปิดถึงขอบตาล่าง มีเส้นขนตา (K) ที่ขอบ สองสีนี้อ่านจากภาพเองใน tint() ไม่ต้องมีภาพหลับตา
  // ในตัวเชดเดอร์: near = อยู่ในแนวแขนแค่ไหน ช่วงนั้นขยับทั้งแท่งตามมือ อาวุธตรงจึงไม่งอตามคลื่นผ้า
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec3 f;uniform float t,k,a,b,m,J;uniform vec2 L;uniform vec3 W;uniform vec3 S[2],T[2],K[2];uniform vec4 E[2],P[2],Q[2],R[2],O[2];
vec2 move(vec2 p){
  vec2 v=vec2(p.x,p.y/a),c=vec2(f.x,f.y*a);float r=f.z,up=max(0.,1.-v.y);vec2 d=vec2(0.);
  d.x+=${MOVE.sway}*sin(t*1.25)*up*sqrt(up);
  d.y-=${MOVE.breath}*(.5+.5*sin(t*1.9))*(1.-smoothstep(c.y+r*1.3,c.y+r*3.6,p.y));
  vec2 n=p-c-vec2(0.,r);float w=(${MOVE.tilt}*sin(t*1.25-.7)+${MOVE.lean}*L.x)*(1.-smoothstep(r*1.1,r*3.2,length(p-c)));
  d+=w*vec2(-n.y,n.x);
  d+=L*vec2(${MOVE.turn},${MOVE.turn}*.6)*min(r,.2)*(1.-smoothstep(0.,2.4,length(p-c)/r));
  d.x+=L.x*.014*up;d.y-=J*${MOVE.hop}*up;
  float o=smoothstep(r*.9,r*.9+.34,abs(p.x-c.x))*smoothstep(0.,.5,length(p-c)),q=t*1.7-p.y*2.6+abs(p.x-c.x)*2.;
  d+=${MOVE.cloth}*o*vec2(sin(q)+.35*sin(q*1.7+1.),.45*cos(q*.8));
  d+=o*vec2(-L.x*.022,J*.035);
  vec4 e=vec4(smoothstep(vec2(0.),vec2(.12),v),smoothstep(vec2(0.),vec2(.12),1.-v));e.xyz=mix(vec3(1.),e.xyz,vec3(W.x,W.z,W.y)); // W = ขอบซ้าย ขวา บน ที่ตัวละครถูกตัด (1 = ตรึง)
  return d*e.x*e.y*e.z*e.w*k;
}
float orb(vec2 p,vec4 o){return o.z>0.?1.-smoothstep(o.z,o.z*1.35,length(p-o.xy)):0.;}
float near(vec2 p,vec2 m,vec4 q){vec2 l=q.xy-m;return 1.-smoothstep(q.z,q.w,length(p-m-l*clamp(dot(p-m,l)/dot(l,l),0.,1.)));}
vec2 flow(vec2 p){vec2 d=move(p);for(int i=0;i<2;i++)if(Q[i].z>0.)d=mix(d,move(P[i].xy),max(orb(p,O[i]),near(p,P[i].zw,Q[i])));return d;}
void main(){
  vec2 p=vec2((v.x-.5)*${Z}+.5,(1.-(1.-v.y)*${Z})*a),d=flow(p);d=flow(p-d); // คิดซ้ำจากจุดต้นทาง ขอบของแข็งจึงไม่เห็นซ้อน
  p-=d;
  for(int i=0;i<2;i++)if(Q[i].z>0.){
    float w=orb(p,O[i]),j=R[i].x*sin(t*1.45+R[i].y)*k*max(w,near(p,P[i].zw,Q[i])*smoothstep(0.,.11,length(p-P[i].xy)));
    vec2 h=p-P[i].xy;p=P[i].xy+vec2(h.x*cos(j)+h.y*sin(j),h.y*cos(j)-h.x*sin(j));
  }
  float y0=(1.-(1.-v.y)*${Z})*a;p.y=min(y0+(p.y-y0)*smoothstep(0.,.1,a-y0),a*.994); // ขอบล่างอยู่กับที่ ไม่เห็นช่องว่างใต้ตัว
  vec2 i2=p;
  for(int i=0;i<2;i++)if(E[i].z>0.)i2-=L*k*vec2(.26*E[i].z,.13*E[i].w)*(1.-smoothstep(.35,1.05,length((p-E[i].xy-vec2(0.,E[i].w*.5))/vec2(E[i].z,E[i].w*.62))));
  vec2 c2=vec2(i2.x,i2.y/a);
  vec4 g=texture2D(s,c2,-.5);
  if(b>0.)for(int i=0;i<2;i++)if(E[i].z>0.){
    float D=E[i].w,x=(p.x-E[i].x)/E[i].z/1.16,q=x*x,y=p.y-E[i].y-m*(p.x-E[i].x),w=.0016,o=D-.42*D*q,h=-.3*D-.0036+.55*D*q,l=mix(h,o,b),e=1.-smoothstep(.86,1.,abs(x));
    float n=(.0012+.042*D)*(1.-.55*q)*min(1.,b*3.);
    g.rgb=mix(g.rgb,mix(T[i],S[i],clamp((y-h)/(o-h),0.,1.))*g.a,e*smoothstep(h-w,h+w,y)*(1.-smoothstep(l+.08*D,l+.08*D+w,y))*min(1.,b*4.));
    g.rgb=mix(g.rgb,K[i]*g.a,e*(1.-smoothstep(n,n+w,abs(y-l))));
  }
  vec2 z=mix(vec2(.015),vec2(.06),W.xy);g*=smoothstep(0.,z.x,c2.x)*smoothstep(0.,z.y,1.-c2.x)*step(0.,c2.y); // ขอบที่ถูกตัดจางหายไปในฉาก
  gl_FragColor=g;
}`;
  let cv = null, gl = null, u = null, src = '', img = null, face = null, raf = 0, last = 0, born = 0, bad = false;
  // มองตามนิ้วหรือเมาส์ 2.5 วินาที ไม่มีใครแตะก็หันมองเองช้าๆ  แตะที่ภาพ = สะดุ้งเด้งเบาๆ แล้วกะพริบตา
  const GAZE = [[0, 0], [.55, -.1], [0, .1], [-.55, 0], [0, 0], [.25, .4]]; let look = [0, 0], vel = [0, 0], want = null, wantAt = -1e9, poke = -1e9, down = null;
  const clamp = v => Math.max(-1, Math.min(1, v)), aim = e => { const q = cv && cv.isConnected && cv.getBoundingClientRect(); if (!q || !q.width || !face) return; const h = Math.min(q.height, q.width * img.naturalHeight / img.naturalWidth) / Z, w = h * img.naturalWidth / img.naturalHeight; want = [clamp((e.clientX - q.left - (q.width - w) / 2 - face[0] * w) / (w * .5)), clamp((e.clientY - q.bottom + h - face[1] * h) / (h * .45))]; wantAt = performance.now(); };
  const onPic = e => cv && cv.isConnected && e.target.closest && e.target.closest('.stand') === cv.parentNode && !e.target.closest('button');
  function gaze(now, dt) {
    const g = want && now - wantAt < 2500 ? want : GAZE[Math.floor(now / 2600) % GAZE.length]; for (let n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; n--;) for (const i of [0, 1]) { vel[i] += ((g[i] - look[i]) * 42 - vel[i] * 10) * h; look[i] += vel[i] * h; }
  }
  const back = on => { const h = cv && cv.parentNode && cv.parentNode.querySelector && cv.parentNode.querySelector('.hbg'); if (h) h.style.transform = on ? `translate(${(-look[0] * 1.6).toFixed(2)}%,${(-look[1]).toFixed(2)}%) scale(1.05)` : ''; }; // ฉากหลังเลื่อนสวนนิดๆ ให้มีมิติ
  const hop = x => x < 0 || x > 2 ? 0 : Math.exp(-x * 3.4) * Math.sin(x * 11);
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), still = () => calm.matches || window.View && View.level < 1; // เอฟเฟกต์ระดับต่ำ = ภาพนิ่ง
  function start() {
    cv = document.createElement('canvas'); cv.className = 'live'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl2');
    cv.addEventListener('webglcontextlost', () => { off(); cv = gl = null; src = ''; });
    const pr = gl.createProgram(); for (const [k, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader'); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const k of ['f', 't', 'k', 'a', 'b', 'm', 'L', 'J', 'W', 'E', 'S', 'T', 'K', 'P', 'Q', 'R', 'O']) u[k] = gl.getUniformLocation(pr, k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  // สีผิวใต้ตา (ค่ากลาง) และสีขนตา (จุดเข้มสุด) ของตาแต่ละข้าง
  function tint(eyes) {
    const c = document.createElement('canvas'), H = Math.round(560 * img.naturalHeight / img.naturalWidth); c.width = 560; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 560, H);
    const read = (x, y, w, h) => { const d = g.getImageData(Math.round(x), Math.round(y), Math.max(2, Math.round(w)), Math.max(2, Math.round(h))).data, o = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 250) o.push([d[i], d[i + 1], d[i + 2]]); return o.sort((a, b) => a[0] * .3 + a[1] * .6 + a[2] * .1 - b[0] * .3 - b[1] * .6 - b[2] * .1); };
    const at = (l, k) => (l[Math.floor(l.length * k)] || [90, 60, 60]).map(v => v / 255), far = (a, b) => Math.hypot(...a.map((v, i) => v / 255 - b[i])), skin = eyes.map(([x, y, w, d]) => read(x - w * .7, y + d * 1.2 + 1, w * 1.4, d * .35 + 2)), all = at(skin.flat().sort((a, b) => a[1] - b[1]), .5);
    const [e, f] = eyes, mid = f ? read((e[0] + e[2] + f[0] - f[2]) / 2 - 5, (e[1] + f[1]) / 2, 10, (e[3] + f[3]) / 2) : []; // ดั้งจมูก: ไม่ติดสีแก้มแดง
    const low = skin.map(l => { const o = at(l, .5); const n = Math.hypot(...o.map((v, i) => v - all[i])) > .22 ? all : o, k = mid.filter(c => far(c, n) < .24 && Math.abs((c[0] - c[2]) / 255 - n[0] + n[2]) < .17 && (c[0] - c[2] > 10 || n[0] < n[2])); return k.length > mid.length * .4 ? at(k, .5) : n; }), top = eyes.map(([x, y, w, d], i) => { const o = at(read(x - w * .5, y - d * .3 - 5, w, 3), .6); return Math.hypot(...o.map((v, j) => v - low[i][j])) < (d > 50 ? .25 : .13) ? o : low[i]; });
    return [low, top, eyes.map(([x, y, w, d]) => at(read(x - w, y - d * .25 - 1, w * 2, d * .75 + 2), .05))]; // ข้างที่ผมบังใช้สีผิวรวมของสองข้าง
  }
  // ขอบซ้าย ขวา บน ที่ตัวละครเต็มจนถูกตัด (เกิน 12% ของขอบ) ต้องตรึงไว้ ไม่งั้นเห็นรอยตัดขยับ
  function cuts() {
    const c = document.createElement('canvas'); c.width = 56; c.height = 82; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 56, 82); const d = g.getImageData(0, 0, 56, 82).data, full = (n, at) => { let k = 0; for (let i = 0; i < n; i++) if (d[at(i) * 4 + 3] > 128) k++; return k / n > .12 ? 1 : 0; };
    return [full(82, i => i * 56), full(82, i => i * 56 + 55), full(56, i => i)];
  }
  // ส่งข้อต่อของภาพนี้ให้การ์ดจอ (ไม่มี = ศูนย์ทั้งหมด)
  function rig() {
    const o = RIG[img.src.split('/').pop().split('.')[0]] || {}, n = 560, E = [], P = [], Q = [], R = [], O = [];
    for (let i = 0; i < 2; i++) { const e = (o.eyes || [])[i] || [0, 0, 0, 0], m = (o.arms || [])[i] || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; E.push(...e.map(v => v / n)); P.push(...m.slice(0, 4).map(v => v / n)); Q.push(...m.slice(4, 8).map(v => v / n)); R.push(m[8] * Math.PI / 180, m[9], 0, 0); O.push(...((o.orbs || []).find(b => b[0] === i) || [0, 0, 0, 0]).slice(1).map(v => v / n), 0); }
    gl.uniform3fv(u.W, cuts());
    const [e, g] = o.eyes || []; gl.uniform1f(u.m, e && g ? (g[1] - e[1]) / (g[0] - e[0]) : 0); // ความเอียงของหน้า
    if (e) { const [S, T, K] = tint(o.eyes), v = l => [...l.flat(), 0, 0, 0].slice(0, 6); gl.uniform3fv(u.S, v(S)); gl.uniform3fv(u.T, v(T)); gl.uniform3fv(u.K, v(K)); }
    gl.uniform4fv(u.E, E); gl.uniform4fv(u.P, P); gl.uniform4fv(u.Q, Q); gl.uniform4fv(u.R, R); gl.uniform4fv(u.O, O);
  }
  // กลับไปโชว์ภาพนิ่งตัวจริง
  function off() { cancelAnimationFrame(raf); raf = 0; back(false); if (cv) cv.remove(); if (img) img.style.visibility = ''; }
  function draw(now) {
    const W = img.naturalWidth, H = img.naturalHeight, h = Math.max(1, Math.round(Math.min(cv.clientHeight, cv.clientWidth * H / W) * Z * Math.min(devicePixelRatio || 1, 2))), w = Math.max(1, Math.round(h * W / H));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform3f(u.f, face[0], face[1], .2 / face[2]); gl.uniform1f(u.a, H / W); gl.uniform1f(u.t, now / 1000 % 3600); const x = (now - poke) / 1000; gl.uniform2f(u.L, look[0], look[1]); gl.uniform1f(u.J, hop(x)); gl.uniform1f(u.b, Math.max(blink(now / 1000 % 3600), lid(x - .02))); gl.uniform1f(u.k, Math.min(1, (now - born) / 1200)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    raf = 0; if (!cv || !cv.isConnected || still()) return off();
    raf = requestAnimationFrame(tick); if (now - last < 30) return; gaze(now, Math.min(.1, (now - last) / 1000)); last = now; draw(now); back(true); // ราว 30 ภาพต่อวินาที พอสำหรับการขยับช้าๆ
  }
  function show() {
    const now = performance.now();
    try {
      if (!cv) start();
      if (src !== img.src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); src = img.src; born = now; rig(); } // ภาพใหม่ค่อยๆ เริ่มขยับจากท่านิ่ง
    } catch (e) { bad = true; off(); cv = gl = null; return breathe(); }
    cv.classList.toggle('full', img.classList.contains('full')); img.after(cv); draw(now); back(true); img.style.visibility = 'hidden'; if (!raf) raf = requestAnimationFrame(tick);
  }
  const breathe = () => { img.classList.add('breathe'); img.style.animationDelay = `-${Math.round(performance.now() % 3300)}ms`; };
  // เรียกทุกครั้งที่หน้าฮีโร่ถูกวาดใหม่: box = .stand, at = [x, y, ซูม] ของหน้าตาม FACE
  function on(box, at) {
    const el = box && box.querySelector(':scope>img'); if (img && img !== el) off(); if (!el) return void (img = null); img = el; face = [at[0], at[1], at[2] || 1];
    if (still() || Live.only && !Live.only.test(el.src)) return off(); if (bad) return breathe();
    el.onload = () => { if (el === img && !still()) bad ? breathe() : show(); }; if (el.complete && el.naturalWidth) show(); // onload ดักภาพสำรองด้วย
  }
  addEventListener('pointermove', e => { if (onPic(e)) aim(e); }, { passive: true });
  addEventListener('pointerdown', e => { down = onPic(e) ? [e.clientX, e.clientY] : null; if (down) aim(e); }, { passive: true });
  addEventListener('pointerup', e => { if (down && onPic(e) && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 10) poke = performance.now(); down = null; }, { passive: true });
  window.Live = { on, MOVE, RIG, blink, only: null }; // only = จำกัดให้ขยับเฉพาะภาพที่ชื่อตรง (RegExp) null = ทุกภาพ
})();
