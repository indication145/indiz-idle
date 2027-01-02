/* ตัวเล่นภาพแยกชิ้นส่วน (ต้นแบบ) */
(()=>{'use strict';
const VS='attribute vec2 p,u;attribute vec3 m;attribute vec3 e;varying vec2 v;varying vec3 k;varying vec3 x;uniform vec2 s;void main(){v=u;k=m;x=e;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,0.,1.);}';
const FS=`precision highp float;varying vec2 v;varying vec3 k;varying vec3 x;uniform sampler2D t;uniform float g;
void main(){
 if(k.z>1.5){float r=length(v);float a=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(vec3(1.,.55,.16)*a*x.x+vec3(1.,.9,.6)*pow(max(0.,1.-r*2.6),2.)*x.x,a*x.x*.25);return;}
 vec4 c=texture2D(t,v);if(k.z>.5)c*=texture2D(t,k.xy).a;
 c*=x.x;if(x.y>0.){float h=smoothstep(.28,.62,c.r-c.b)*smoothstep(.5,.85,c.r)*smoothstep(.08,.3,c.g+c.r-1.);c.rgb=min(c.rgb+h*x.y*g*vec3(.34,.2,.05)*c.a,c.a);}
 gl_FragColor=c;}`;
const sn=Math.sin,cs=Math.cos,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
class Puppet{
 constructor(cv,img,atlas,rig){this.cv=cv;this.rig=rig;this.P=atlas.parts;this.A=atlas.size;const gl=this.gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  const pr=gl.createProgram();for(const[k,c]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(k);gl.shaderSource(h,c);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(pr,h)}gl.linkProgram(pr);gl.useProgram(pr);this.pr=pr;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());let o=0;for(const[n,k]of[['p',2],['u',2],['m',3],['e',3]]){const a=gl.getAttribLocation(pr,n);if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,k,gl.FLOAT,false,40,o)}o+=k*4}
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.ug=gl.getUniformLocation(pr,'g');gl.uniform2f(gl.getUniformLocation(pr,'s'),rig.size[0],rig.size[1]);
  this.T=0;this.s={gx:[0,0],gy:[0,0],ang:[0,0],lag:[0,0],ly:[0,0],hop:[0,0],mo:[0,0],bw:[0,0],cl:[0,0]};this.want=[0,0];this.touch=-9;this.tap=-9;this.b=new Float32Array(900000)}
 spring(n,to,k,d,dt){const s=this.s[n];for(let i=0;i<4;i++){const h=dt/4;s[1]+=((to-s[0])*k-s[1]*d)*h;s[0]+=s[1]*h}return s[0]}
 look(x,y){this.want=[cl(x,-1,1),cl(y,-1,1)];this.touch=this.T}
 poke(){this.tap=this.T}
 blink(t){const n=Math.floor(t/3.7),x=t-n*3.7-(n*7%5)*.35-.6,f=x=>x<0||x>.3?0:x<.09?x/.09:x<.15?1:1-(x-.15)/.15;return Math.max(f(x),n%3==1?f(x-.38):0)}
 step(dt){this.T+=dt;const t=this.T,R=this.rig,idle=t-this.touch>1.6;
  // มองไปรอบๆ เองเมื่อไม่มีนิ้ว
  const n=t/3.1,wx=.62*sn(n*1.0)+.34*sn(n*2.3+1.3),wy=.4*sn(n*1.37+.6)+.2*sn(n*2.9);
  const tp=t-this.tap,act=tp<1.7;
  const gx=this.spring('gx',idle?wx:this.want[0],30,9,dt),gy=this.spring('gy',idle?wy:this.want[1],30,9,dt);
  const br=sn(t*1.75),hop=this.spring('hop',tp<.13?-1:0,170,15,dt);
  const ang=this.spring('ang',(.026*sn(t*.9+.4)+.032*gx)+(act?-.035:0),40,9,dt);
  const lag=this.spring('lag',ang*260+gx*9,70,7,dt),ly=this.spring('ly',br*1.6+hop*10+gy*4,70,7,dt);
  const mo=this.spring('mo',act&&tp>.1?1:0,190,24,dt),bw=this.spring('bw',act?-4:gy*-.8,120,18,dt);
  Object.assign(this,{gx,gy,br,hop,ang,hlx:ang*260+gx*9-lag,hly:br*1.6+hop*10+gy*4-ly,mo,bw,bk:act&&tp>.1&&tp<1.4?0:this.blink(t)})}
 // ตัว: หายใจ + ถ่ายน้ำหนัก
 body(x,y){const R=this.rig,c=R.chest,up=cl((1216-y)/900),t=this.T,w=ss(.0,1,up);let X=x+(sn(t*.9)*5.5+this.gx*2.6)*w,Y=y+this.hop*9*w;
  const q=Math.exp(-(((y-c[1])/190)**2));X+=(x-c[0])*.0085*this.br*q;Y-=(2.6*this.br)*ss(1010,640,y);return[X,Y]}
 bone(x,y,px,py,a){const c=cs(a),s=sn(a),dx=x-px,dy=y-py;return[px+dx*c-dy*s,py+dx*s+dy*c]}
 head(x,y,z){const R=this.rig,h=R.head,o=this.body(h.pivot[0],h.pivot[1]),dx=x-h.at[0],dy=y-h.at[1],r=cl(1-(dx*dx)/(h.r*h.r)-(dy*dy)/(h.r*h.r*1.5),0,1),d=z*Math.sqrt(r);
  // หันหน้า: จุดที่นูนกว่าเลื่อนมากกว่า ขอบด้านที่หันไปแคบลง
  let X=x+this.gx*(3.2+d*6.5)-this.gx*dx*Math.abs(dx)/h.r/h.r*2.2,Y=y+this.gy*(1.6+d*4.6);
  [X,Y]=this.bone(X,Y,h.pivot[0],h.pivot[1],this.ang);return[X+o[0]-h.pivot[0],Y+o[1]-h.pivot[1]]}
 cloth(x,y,c){ // c: root, len, amp, sp, ph, dir
  const dx=x-c.at[0],dy=y-c.at[1],L=Math.hypot(dx,dy),d=cl(L/c.len,0,1.4),w=Math.pow(d,1.45),q=this.T*c.sp-d*(c.k??2.6)+(c.ph||0),a=c.amp*w*(sn(q)+.3*sn(q*1.73+1)),nx=c.dir?c.dir[0]:-dy/(L||1),ny=c.dir?c.dir[1]:dx/(L||1);return[nx*a+(c.lag||0)*w*-this.hlx,ny*a+(c.lag||0)*w*-this.hly]}
 at(k,x,y){const R=this.rig,t=this.T;
  const g=R.parts[k]||{};let d=[0,0];if(g.cloth)for(const c of g.cloth){if(c.box&&(x<c.box[0]||x>c.box[1]))continue;const e=this.cloth(x,y,c);d[0]+=e[0];d[1]+=e[1]}
  if(k==='cape'){d[0]+=sn(y*.045+t*5.2)*4.5*ss(960,1130,y)}if(g.cloth&&g.on!=='head'){d[1]*=ss(1216,1140,y);d[0]*=ss(0,50,x)*ss(832,782,x)}
  if(g.on==='head'){const p=this.head(x,y,g.z??1);return[p[0]+d[0],p[1]+d[1]]}
  if(g.on==='neck'){const a=this.head(x,y,0),b=this.body(x,y),w=ss(446,392,y);return[b[0]+(a[0]-b[0])*w,b[1]+(a[1]-b[1])*w]}
  if(g.bone){const b=g.bone,o=this.body(b.at[0],b.at[1]),a=b.amp*sn(t*b.sp+b.ph)+(b.br||0)*this.br+(b.hop||0)*this.hop+(b.gx||0)*this.gx,p=this.bone(x+d[0],y+d[1],b.at[0],b.at[1],a);
   if(b.fore){const f=b.fore,w=ss(f.at[1]-46,f.at[1]+46,y),aa=w*f.amp*sn(t*b.sp+b.ph-.8),e=this.bone(f.at[0],f.at[1],b.at[0],b.at[1],a);const z=this.bone(p[0],p[1],e[0],e[1],aa);p[0]=z[0];p[1]=z[1]}
   return[p[0]+o[0]-b.at[0]+0,p[1]+o[1]-b.at[1]]}
  const p=this.body(x,y);return[p[0]+d[0],p[1]+d[1]]}
 quad(f){const b=this.b;let n=this.n;for(const i of[0,1,2,2,1,3]){const v=f[i];for(let j=0;j<10;j++)b[n++]=v[j]}this.n=n}
 mesh(k,o={}){const P=this.P[k],A=this.A,g=this.rig.parts[k]||{},[ax,ay,aw,ah,x0,y0,w,h]=P,st=g.grid||28,nx=Math.max(1,Math.round(w/st)),ny=Math.max(1,Math.round(h/st)),al=o.a??1;if(al<=.003)return;
  const V=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny;let x=x0+w*u,y=y0+h*v,m=[0,0,0];if(o.pre){const q=o.pre(x,y);if(o.clip){const C=this.P[o.clip];m=[(C[0]+(q[0]-C[4])/C[6]*C[2])/A[0],(C[1]+(q[1]-C[5])/C[7]*C[3])/A[1],1]}x=q[0];y=q[1];if(o.post)[x,y]=o.post(x,y)}
   const p=this.at(g.as||k,x,y);V.push([p[0],p[1],(ax+aw*u)/A[0],(ay+ah*v)/A[1],m[0],m[1],m[2],al,g.glow||0,0])}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;this.quad([V[a],V[a+1],V[a+nx+1],V[a+nx+2]])}}
 draw(){const gl=this.gl,R=this.rig;this.n=0;gl.viewport(0,0,this.cv.width,this.cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(this.ug,.5+.5*sn(this.T*2.3)+.18*sn(this.T*7.1));
  this.embers(0);for(const k of R.order){if(k==='@eyes')this.eyes();else if(k==='@mouth'){const m=cl(this.mo,0,1.1),P=this.P.mouth,cy=P[5]+P[7]*.42;this.mesh('mouth',{a:cl(m*5),pre:(x,y)=>[x,cy+(y-cy)*(.55+.45*m)]})}else this.mesh(k)}this.embers(1);
  gl.bufferData(gl.ARRAY_BUFFER,this.b.subarray(0,this.n),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,this.n/10)}
 eyes(){const b=this.bk;for(const e of this.rig.eyes){const s=e.s,cl_=(x,y)=>[x,e.y+(y-e.y)*(1-.93*b)],ix=this.gx*e.ix,iy=this.gy*e.iy,op=1-ss(.72,.95,b);
   this.mesh('sc'+s,{a:op,pre:(x,y)=>[x,y],post:cl_});this.mesh('ir'+s,{a:op,clip:'sc'+s,pre:(x,y)=>[x+ix,y+iy],post:cl_});this.mesh('la'+s,{a:op,pre:cl_});this.mesh('ln'+s,{a:ss(.6,.9,b)});
   this.mesh('br'+s,{pre:(x,y)=>[x,y+this.bw+b*1.6]})}}
 embers(f){const t=this.T;for(let i=0;i<26;i++){if(i%3===0!==!!f)continue;const r=k=>{const v=sn(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)},L=3.4+r(1)*3,q=t/L+r(2),c=q-Math.floor(q),n=Math.floor(q),j=sn(n*12.9+i*78.2)*43758.5453,jj=j-Math.floor(j);
   const side=i%2?[560,820]:[10,250],x=side[0]+(side[1]-side[0])*jj+sn(t*1.3+i)*16*c+(i%2?26:-26)*c,y=1190-c*(520+r(3)*420),a=ss(0,.12,c)*ss(1,.55,c)*(.6+.4*sn(t*9+i*3)),z=(5+r(4)*8)*(f?1.25:1);
   const v=(a_,b_)=>[x+a_*z,y+b_*z,a_,b_,0,0,2,a,0,0];this.quad([v(-1,-1),v(1,-1),v(-1,1),v(1,1)])}}
}
window.Puppet=Puppet;
window.RIG_SURIYAN_RED={size:[832,1216],chest:[345,640],head:{pivot:[438,432],at:[385,310],r:185},
 order:['cape','sword','tailL1','tailL2','torso','neck','tailR','armL','armR','tuft','face','@eyes','@mouth','band','hair'],
 eyes:[{s:'L',y:356,ix:3.2,iy:2.0},{s:'R',y:350,ix:4.2,iy:2.2}],
 parts:{
  cape:{grid:26,glow:1,cloth:[{box:[-9,330],at:[215,715],len:420,amp:20,sp:1.9,k:3.4,dir:[.35,1]},{box:[330,900],at:[690,690],len:480,amp:18,sp:1.8,k:3.2,ph:1.5,dir:[1,.25]}]},
  sword:{bone:{at:[610,470],amp:.006,sp:.9,ph:-.6,br:.004,gx:-.006,hop:.02}},
  tailL1:{grid:18,cloth:[{at:[300,447],len:230,amp:18,sp:2.3,k:3.2,lag:.5}]},tailL2:{grid:18,cloth:[{at:[190,600],len:260,amp:24,sp:2.1,k:3.1,ph:.7,lag:.4}]},
  tailR:{on:'head',z:0,grid:12,cloth:[{at:[506,335],len:110,amp:5,sp:2.4,k:2,lag:.7,dir:[1,0]}]},
  torso:{grid:24,glow:1},neck:{on:'neck',grid:10},
  armL:{grid:26,glow:1,bone:{at:[222,600],amp:.015,sp:.9,ph:-.9,br:.007,hop:.05,fore:{at:[215,830],amp:.022}}},
  armR:{grid:26,glow:1,bone:{at:[590,590],amp:.014,sp:.9,ph:-1.3,br:-.007,hop:-.05,fore:{at:[640,840],amp:-.019}}},
  tuft:{on:'head',z:-.3,grid:14,cloth:[{at:[462,385],len:60,amp:1.5,sp:2.6,lag:.3}]},face:{on:'head',z:1,grid:16},band:{on:'head',z:1.15,grid:18},
  hair:{on:'head',z:1.25,grid:13,cloth:[{at:[400,265],len:175,amp:6,sp:2.0,k:2.2,lag:.75}]},
  scL:{on:'head',z:1,grid:8},irL:{on:'head',z:1,grid:8},laL:{on:'head',z:1,grid:8},lnL:{on:'head',z:1,grid:8},brL:{on:'head',z:1.1,grid:8},scR:{on:'head',z:1,grid:8},irR:{on:'head',z:1,grid:8},laR:{on:'head',z:1,grid:8},lnR:{on:'head',z:1,grid:8},brR:{on:'head',z:1.1,grid:8},mouth:{on:'head',z:1.02,grid:12}
 }};
})();
