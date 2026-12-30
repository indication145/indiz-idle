// ภาพใหญ่ในหน้าข้อมูลฮีโร่ขยับเบาๆ แบบมีชีวิต: บิดภาพนิ่งภาพเดียวด้วย WebGL ใช้ได้ทุกตัวทุกร่าง ไม่ต้องทำภาพเพิ่ม
// หน้าไม่บิดเบี้ยว เท้านิ่ง อกหายใจ หัวเอียงนิดๆ ส่วนที่อยู่ไกลกลางตัว (ผม ชายผ้า ปีก) พลิ้วมากกว่า จุดอ้างอิงคือ FACE ใน ui.js
// เวลาเดินจากนาฬิกาเดียว หน้าถูกวาดใหม่ภาพจึงไม่เริ่มขยับใหม่ เปิดจากไฟล์ (WebGL อ่านภาพไม่ได้) ใช้การหายใจด้วย CSS แทน
(() => {
  'use strict';
  const MOVE = { sway: .018, breath: .015, tilt: .038, cloth: .034 }; // ความแรง คิดเป็นส่วนของความกว้างภาพ (tilt = เรเดียน)
  // ข้อต่อรายภาพ (ชื่อไฟล์ภาพ) หน่วยเป็นพิกเซลของภาพกว้าง 560 ภาพที่ไม่มีในนี้ขยับแบบทั่วไป
  // eyes: [กลางตา x, ขอบล่างของขนตาบน y, ครึ่งความกว้าง, ระยะถึงขอบตาล่าง]  arms: [หัวไหล่หรือศอก x,y, เส้นแขนจาก x,y ถึง x,y, รัศมีที่ขยับเต็ม, รัศมีที่หยุดขยับ, องศา, จังหวะ]
  const RIG = {
    art_tharawadi_red: { eyes: [[267, 151.5, 9, 5.5], [294, 149.5, 10, 5.5]], arms: [[222, 288, 0, 0, 185, 338, 36, 62, 1.6, 0], [345, 235, 350, 240, 425, 252, 15, 42, 5, 1.4]] },
  };
  // กะพริบตาทุกราว 4 วินาที บางครั้งสองทีติด: 0 = ลืม 1 = หลับ
  const lid = x => x < 0 || x > .26 ? 0 : x < .08 ? x / .08 : x < .13 ? 1 : 1 - (x - .13) / .13, blink = t => { const n = Math.floor(t / 4.1), x = t - n * 4.1 - (n * 7 % 5) * .3; return Math.max(lid(x - 1), n % 3 === 1 ? lid(x - 1.36) : 0); };
  // ในตัวเชดเดอร์: near = อยู่ในแนวแขนแค่ไหน ช่วงนั้นขยับทั้งแท่งตามมือ อาวุธตรงจึงไม่งอตามคลื่นผ้า
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D s;uniform vec3 f;uniform float t,k,a,b;uniform vec4 E[2],P[2],Q[2],R[2];
vec2 move(vec2 p){
  vec2 v=vec2(p.x,p.y/a),c=vec2(f.x,f.y*a);float r=f.z,up=1.-v.y;vec2 d=vec2(0.);
  d.x+=${MOVE.sway}*sin(t*1.25)*up*sqrt(up);
  d.y-=${MOVE.breath}*(.5+.5*sin(t*1.9))*(1.-smoothstep(c.y+r*1.3,c.y+r*3.6,p.y));
  vec2 n=p-c-vec2(0.,r);float w=${MOVE.tilt}*sin(t*1.25-.7)*(1.-smoothstep(r*1.1,r*3.2,length(p-c)));
  d+=w*vec2(-n.y,n.x);
  float o=smoothstep(r*.9,r*.9+.34,abs(p.x-c.x))*smoothstep(0.,.5,length(p-c)),q=t*1.7-p.y*2.6+abs(p.x-c.x)*2.;
  d+=${MOVE.cloth}*o*vec2(sin(q)+.35*sin(q*1.7+1.),.45*cos(q*.8));
  vec2 e=smoothstep(vec2(0.),vec2(.12),v)*smoothstep(vec2(0.),vec2(.12),1.-v);
  return d*e.x*e.y*k;
}
float near(vec2 p,vec2 m,vec4 q){vec2 l=q.xy-m;return 1.-smoothstep(q.z,q.w,length(p-m-l*clamp(dot(p-m,l)/dot(l,l),0.,1.)));}
void main(){
  vec2 p=vec2(v.x,v.y*a),d=move(p);
  for(int i=0;i<2;i++)if(Q[i].z>0.)d=mix(d,move(Q[i].xy),near(p,P[i].zw,Q[i]));
  p-=d;
  for(int i=0;i<2;i++)if(Q[i].z>0.){
    float j=R[i].x*sin(t*1.45+R[i].y)*k*near(p,P[i].zw,Q[i])*smoothstep(0.,.11,length(p-P[i].xy));
    vec2 h=p-P[i].xy;p=P[i].xy+vec2(h.x*cos(j)+h.y*sin(j),h.y*cos(j)-h.x*sin(j));
  }
  for(int i=0;i<2;i++)if(E[i].z>0.){
    float D=E[i].w,x=(p.x-E[i].x)/E[i].z,z=b*D*max(0.,1.-x*x*x*x),y=p.y-E[i].y,T=-1.2*D,L=-.55*D;
    if(abs(x)<1.&&y>T&&y<z)p.y=E[i].y+(y>L+z?y-z:T+(y-T)*(L-T)/(L+z-T));
  }
  vec2 c2=vec2(p.x,p.y/a);
  gl_FragColor=c2.x<0.||c2.y<0.||c2.x>1.||c2.y>1.?vec4(0.):texture2D(s,c2,-.5);
}`;
  let cv = null, gl = null, u = null, src = '', img = null, face = null, raf = 0, last = 0, born = 0, bad = false;
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), still = () => calm.matches || window.View && View.level < 1; // เอฟเฟกต์ระดับต่ำ = ภาพนิ่ง
  function start() {
    cv = document.createElement('canvas'); cv.className = 'live'; cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl2', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) throw new Error('no webgl2');
    cv.addEventListener('webglcontextlost', () => { off(); cv = gl = null; src = ''; });
    const pr = gl.createProgram(); for (const [k, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, c); gl.compileShader(h); gl.attachShader(pr, h); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('shader'); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    u = {}; for (const k of ['f', 't', 'k', 'a', 'b', 'E', 'P', 'Q', 'R']) u[k] = gl.getUniformLocation(pr, k);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  // ส่งข้อต่อของภาพนี้ให้การ์ดจอ (ไม่มี = ศูนย์ทั้งหมด)
  function rig() {
    const o = RIG[img.src.split('/').pop().split('.')[0]] || {}, n = 560, E = [], P = [], Q = [], R = [];
    for (let i = 0; i < 2; i++) { const e = (o.eyes || [])[i] || [0, 0, 0, 0], m = (o.arms || [])[i] || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; E.push(...e.map(v => v / n)); P.push(...m.slice(0, 4).map(v => v / n)); Q.push(...m.slice(4, 8).map(v => v / n)); R.push(m[8] * Math.PI / 180, m[9], 0, 0); }
    gl.uniform4fv(u.E, E); gl.uniform4fv(u.P, P); gl.uniform4fv(u.Q, Q); gl.uniform4fv(u.R, R);
  }
  // กลับไปโชว์ภาพนิ่งตัวจริง
  function off() { cancelAnimationFrame(raf); raf = 0; if (cv) cv.remove(); if (img) img.style.visibility = ''; }
  function draw(now) {
    const W = img.naturalWidth, H = img.naturalHeight, h = Math.max(1, Math.round(Math.min(cv.clientHeight, cv.clientWidth * H / W) * Math.min(devicePixelRatio || 1, 2))), w = Math.max(1, Math.round(h * W / H));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.uniform3f(u.f, face[0], face[1], .2 / face[2]); gl.uniform1f(u.a, H / W); gl.uniform1f(u.t, now / 1000 % 3600); gl.uniform1f(u.b, blink(now / 1000 % 3600)); gl.uniform1f(u.k, Math.min(1, (now - born) / 1200)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) {
    raf = 0; if (!cv || !cv.isConnected || still()) return off();
    raf = requestAnimationFrame(tick); if (now - last < 30) return; last = now; draw(now); // ราว 30 ภาพต่อวินาที พอสำหรับการขยับช้าๆ
  }
  function show() {
    const now = performance.now();
    try {
      if (!cv) start();
      if (src !== img.src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); src = img.src; born = now; rig(); } // ภาพใหม่ค่อยๆ เริ่มขยับจากท่านิ่ง
    } catch (e) { bad = true; off(); cv = gl = null; return breathe(); }
    cv.classList.toggle('full', img.classList.contains('full')); img.after(cv); draw(now); img.style.visibility = 'hidden'; if (!raf) raf = requestAnimationFrame(tick);
  }
  const breathe = () => { img.classList.add('breathe'); img.style.animationDelay = `-${Math.round(performance.now() % 3300)}ms`; };
  // เรียกทุกครั้งที่หน้าฮีโร่ถูกวาดใหม่: box = .stand, at = [x, y, ซูม] ของหน้าตาม FACE
  function on(box, at) {
    const el = box && box.querySelector(':scope>img'); if (img && img !== el) off(); if (!el) return void (img = null); img = el; face = [at[0], at[1], at[2] || 1];
    if (still() || Live.only && !Live.only.test(el.src)) return off(); if (bad) return breathe();
    el.onload = () => { if (el === img && !still()) bad ? breathe() : show(); }; if (el.complete && el.naturalWidth) show(); // onload ดักภาพสำรองด้วย
  }
  window.Live = { on, MOVE, RIG, blink, only: /_tharawadi(_|\.)/ }; // only = ภาพที่ให้ขยับตอนนี้ (ลองแอมฟิไทรต์ก่อน ผู้ใช้กำหนด 2026-12-30) ตั้งเป็น null = ทุกตัว
})();
