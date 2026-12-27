/* Small WebGL2 gaussian splat viewer. Each splat is an anisotropic 3D gaussian,
   projected to a screen-space ellipse and blended back to front. */
(function(){
const VS=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
in vec2 q;in uint id;
uniform sampler2D tex;uniform mat3 R;uniform vec3 tgt;uniform float dist,detail;uniform vec2 focal,shift;uniform vec4 worn;uniform vec2 res;
out vec4 col;out vec2 uv;
vec4 T(int k){int i=int(id)*3+k;return texelFetch(tex,ivec2(i%2048,i/2048),0);}
void main(){
 vec4 a=T(0),b=T(1),c=T(2);
 int g=int(a.w);float w=g==0?worn.x:g==1?worn.y:g==2?worn.z:worn.w;
 float seed=c.w;
 float k=clamp(w*1.45-seed*.45,0.,1.);k=k*k*(3.-2.*k);
 vec3 dir=vec3(sin(seed*91.7),cos(seed*57.3)*.7+.25,sin(seed*33.1+1.));
 vec3 p=a.xyz+dir*(1.-k)*(1.1+seed);
 vec3 v=R*(p-tgt);v.z-=dist;
 float z=-v.z;gl_Position=vec4(2.,2.,2.,1.);
 if(z<.3||k<.004)return;
 mat3 S=mat3(b.x,b.y,b.z,b.y,b.w,c.x,b.z,c.x,c.y);
 float d=detail*mix(.4,1.,k);
 S=R*S*transpose(R)*d*d;
 vec3 j0=vec3(focal.x/z,0.,focal.x*v.x/(z*z)),j1=vec3(0.,focal.y/z,focal.y*v.y/(z*z));
 vec3 s0=S*j0,s1=S*j1;
 float mn=.16;
 float A=dot(j0,s0)+mn,B=dot(j0,s1),C=dot(j1,s1)+mn;
 float m=(A+C)*.5,r=sqrt(max((A-C)*(A-C)*.25+B*B,1e-9)),l1=m+r,l2=max(m-r,mn);
 vec2 e=abs(B)<1e-6?(A>=C?vec2(1,0):vec2(0,1)):normalize(vec2(B,l1-A));
 vec2 o=q.x*min(sqrt(l1),160.)*e+q.y*min(sqrt(l2),160.)*vec2(-e.y,e.x);
 vec2 n=(focal*v.xy/z+o*2.6);
 uint u=floatBitsToUint(c.z);
 col=vec4(float(u&255u),float((u>>8)&255u),float((u>>16)&255u),float((u>>24)&127u)*2.)/255.;
 col.a=min(1.,col.a*1.03)*smoothstep(0.,.25,k);
 uv=q*2.6;gl_Position=vec4(n/res*2.+shift,0.,1.);
}`;
const FS=`#version 300 es
precision highp float;in vec4 col;in vec2 uv;out vec4 o;
void main(){float r=dot(uv,uv);if(r>6.76)discard;float a=col.a*exp(-.5*r);o=vec4(col.rgb*a,a);}`;
const cache={};
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
function load(url){const urls=[].concat(url),key=urls.join();return cache[key]||(cache[key]=Promise.all(urls.map(get)).then(ps=>{
 const j=ps[0],s=ps.map(p=>atob(p.data)).join(''),n=s.length/16,b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
 const dv=new DataView(b.buffer),W=2048,H=Math.ceil(n*3/W),f=new Float32Array(W*H*4),u=new Uint32Array(f.buffer),pos=new Float32Array(n*3),grp=new Uint8Array(n);
 let g=0,left=j.counts[0];const L=Math.log(1e-3);let h=1234567;
 for(let i=0;i<n;i++){while(left===0)left=j.counts[++g];left--;grp[i]=g;const o=i*16,t=i*12;
  for(let k=0;k<3;k++)f[t+k]=pos[i*3+k]=dv.getUint16(o+k*2,true)/65535*j.size+j.min[k];
  f[t+3]=g;
  const sx=Math.exp((255-b[o+6])/255*L),sy=Math.exp((255-b[o+7])/255*L),sz=Math.exp((255-b[o+8])/255*L);
  const x=b[o+9]/255*2-1,y=b[o+10]/255*2-1,z=b[o+11]/255*2-1,w=Math.sqrt(Math.max(0,1-x*x-y*y-z*z));
  const m=[(1-2*(y*y+z*z))*sx,2*(x*y-z*w)*sy,2*(x*z+y*w)*sz,2*(x*y+z*w)*sx,(1-2*(x*x+z*z))*sy,2*(y*z-x*w)*sz,2*(x*z-y*w)*sx,2*(y*z+x*w)*sy,(1-2*(x*x+y*y))*sz];
  const d=(p,q)=>m[p*3]*m[q*3]+m[p*3+1]*m[q*3+1]+m[p*3+2]*m[q*3+2];
  f[t+4]=d(0,0);f[t+5]=d(0,1);f[t+6]=d(0,2);f[t+7]=d(1,1);f[t+8]=d(1,2);f[t+9]=d(2,2);
  u[t+10]=(b[o+12]|b[o+13]<<8|b[o+14]<<16|(b[o+15]>>1)<<24)>>>0;
  h=(h*1103515245+12345)&0x7fffffff;f[t+11]=(h>>8&0xffff)/65535;}
 return{n,W,H,f,pos,grp};}));}
class SplatView{
 constructor(canvas,o){
  this.c=canvas;this.o=Object.assign({yaw:0,pitch:0,dist:9,target:[0,6.6,.3],fov:.42,groups:[0,1,2,3],shift:[0,0],sway:.32,maxYaw:9},o);
  this.yaw=this.o.yaw;this.pitch=this.o.pitch;this.ty=this.yaw;this.tp=this.pitch;
  this.worn=(this.o.worn||[1,1,1,1]).slice();this.tw=this.worn.slice();this.detail=this.o.intro?.06:1;this.td=1;
  this.quiet=matchMedia('(prefers-reduced-motion: reduce)');if(this.quiet.matches)this.detail=1;
  this.vis=true;this.dirty=true;this.idle=0;this.t=0;
  const gl=this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  if(!gl){this.fail();return;}
  load(this.o.url).then(d=>{if(!this.dead){this.init(d);this.o.onReady&&this.o.onReady();}}).catch(()=>this.fail());
  this.io=new IntersectionObserver(e=>{this.vis=e[0].isIntersecting;this.kick();});this.io.observe(canvas);
  this.ro=new ResizeObserver(()=>{this.dirty=true;this.kick();});this.ro.observe(canvas);
  this.q=()=>{if(this.quiet.matches){this.ty=this.o.yaw;}this.kick();};this.quiet.addEventListener('change',this.q);
 }
 fail(){this.o.onFail&&this.o.onFail();}
 init(d){
  const gl=this.gl,sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
  const p=this.p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  this.u=n=>gl.getUniformLocation(p,n);
  this.d=d;const ids=[];for(let i=0;i<d.n;i++)if(this.o.groups.includes(d.grp[i]))ids.push(i);
  this.ids=new Uint32Array(ids);this.ord=new Uint32Array(ids.length);this.key=new Uint16Array(ids.length);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,d.W,d.H,0,gl.RGBA,gl.FLOAT,d.f);
  const qb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  let a=gl.getAttribLocation(p,'q');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  this.ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);gl.bufferData(gl.ARRAY_BUFFER,this.ord.byteLength,gl.DYNAMIC_DRAW);
  a=gl.getAttribLocation(p,'id');gl.enableVertexAttribArray(a);gl.vertexAttribIPointer(a,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(a,1);
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.dirty=true;this.kick();
 }
 kick(){if(!this.raf&&this.p&&!this.dead)this.raf=requestAnimationFrame(t=>this.frame(t));}
 set(o){if(o.worn)this.tw=o.worn.slice();if(o.detail!=null)this.td=o.detail;this.kick();}
 turn(dx,dy){this.idle=performance.now()+3500;this.ty+=dx;this.tp=Math.max(-.35,Math.min(.45,this.tp+dy));this.ty=Math.max(-this.o.maxYaw,Math.min(this.o.maxYaw,this.ty));this.kick();}
 frame(now){
  this.raf=0;if(!this.vis||this.dead)return;const dt=Math.min(.05,(now-(this.last||now))/1000);this.last=now;
  const still=this.quiet.matches,ease=(a,b,r)=>still||Math.abs(a-b)<.0015?b:a+(b-a)*(1-Math.exp(-dt*r));
  let auto=0;if(!still&&this.o.sway&&now>this.idle&&!this.held){this.t+=dt;auto=1;const home=this.o.yaw+Math.sin(this.t*.55)*this.o.sway;const turns=Math.round((this.ty-home)/(2*Math.PI))*2*Math.PI;this.ty+=(home+turns-this.ty)*(1-Math.exp(-dt*1.6));this.tp+=(this.o.pitch-this.tp)*(1-Math.exp(-dt*1.6));}
  const b=[this.yaw,this.pitch,this.detail,...this.worn].join();
  this.yaw=ease(this.yaw,this.ty,9);this.pitch=ease(this.pitch,this.tp,9);this.detail=ease(this.detail,this.td,2.6);for(let i=0;i<4;i++)this.worn[i]=ease(this.worn[i],this.tw[i],3);
  const ch=b!==[this.yaw,this.pitch,this.detail,...this.worn].join();if(ch||this.dirty)this.draw();this.dirty=false;
  if(ch||auto)this.kick();else this.last=0;
 }
 draw(){
  const gl=this.gl,c=this.c,o=this.o,dpr=Math.min(devicePixelRatio||1,1.75);const W=Math.max(1,Math.round(c.clientWidth*dpr)),H=Math.max(1,Math.round(c.clientHeight*dpr));
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;}
  const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
  const R=[cy,0,sy, sp*sy,cp,-sp*cy, -cp*sy,sp,cp*cy];
  const D=this.d,n=this.ids.length,z0=R[6],z1=R[7],z2=R[8],P=D.pos,K=this.key,cnt=new Uint32Array(8193);
  for(let i=0;i<n;i++){const j=this.ids[i]*3,z=P[j]*z0+P[j+1]*z1+P[j+2]*z2;const k=Math.max(0,Math.min(8191,((z+12)*360)|0));K[i]=k;cnt[k+1]++;}
  for(let i=0;i<8192;i++)cnt[i+1]+=cnt[i];for(let i=0;i<n;i++)this.ord[cnt[K[i]]++]=this.ids[i];
  gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.ord);
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniformMatrix3fv(this.u('R'),true,R);gl.uniform3fv(this.u('tgt'),o.target);gl.uniform1f(this.u('dist'),o.dist);gl.uniform1f(this.u('detail'),this.detail);
  const span=o.fitW?Math.max(1,o.fitW/(W/H)):1,f=1/(2*Math.tan(o.fov/2))/span;
  gl.uniform2f(this.u('focal'),f*H,f*H);gl.uniform2f(this.u('res'),W,H);gl.uniform2fv(this.u('shift'),o.shift);gl.uniform4fv(this.u('worn'),this.worn);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);
 }
 destroy(){this.dead=true;cancelAnimationFrame(this.raf);this.io&&this.io.disconnect();this.ro&&this.ro.disconnect();this.quiet.removeEventListener('change',this.q);const e=this.gl&&this.gl.getExtension('WEBGL_lose_context');e&&e.loseContext();}
}
window.SplatView=SplatView;
})();
