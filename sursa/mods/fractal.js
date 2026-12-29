/* SPDX-License-Identifier: Apache-2.0
   Fractali pe tot ecranul (WebGL, cod propriu) care se adâncesc în ritmul muzicii. Ritmul se citește din sunet doar
   dacă browserul permite (captureStream, fără a devia sunetul); altfel pulsul este simulat. Fără străfulgerări. */
const fx_FS=`precision highp float;uniform vec2 r,c,f,l;uniform float t,z,k,m,o;
vec3 pal(float x){return .5+.5*cos(6.2831*(x+o+vec3(0.,.33,.62)));}
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec3 julia(vec2 u,float d){float s=.45*pow(l.x,-d),a=-l.y*d;vec2 p=f+mul(vec2(cos(a),sin(a)),u)*s;
 float n=0.,trap=9.;for(int i=0;i<150;i++){p=mul(p,p)+c;trap=min(trap,abs(length(p)-.6));n+=1.;if(dot(p,p)>64.)break;}
 float v=n-log2(max(1.,log2(max(2.,dot(p,p)))));return pal(v*.028+t*.02)*(n>149.?.08:.25+.75*smoothstep(0.,26.,v))+pal(v*.05+.5)*.28*exp(-trap*14.)*(1.+k);}
void main(){vec2 u=(2.*gl_FragCoord.xy-r)/min(r.x,r.y);u/=1.+.09*k;vec3 q;
 if(m<2.5){float d=fract(z*.45);float w=smoothstep(.65,1.,d);q=mix(julia(u,d),julia(u,d-1.),w);}
 else if(m<3.5){float R=max(length(u),.001),a=atan(u.y,u.x);float x=log(R)*.9-z*.8;
  vec2 p=vec2(abs(fract(x)*2.-1.),abs(fract(a*6./6.2831+t*.02)*2.-1.));float g=0.,h=9.;
  for(int i=0;i<6;i++){p=abs(p)/clamp(dot(p,p),.12,1.4)-vec2(.86+.1*sin(t*.11),.72+.08*cos(t*.07));g+=exp(-6.*abs(p.x*p.y));h=min(h,abs(p.y));}
  q=pal(g*.13+x*.12)*(.12+g*.2)+pal(h+.4)*exp(-h*22.)*(.7+.8*k);q*=smoothstep(0.,.12,R);}
 else{float ph=mod(z*.55,18.);float e=9.-abs(ph-9.);float s=1.6*exp(-e),a=t*.04;vec2 p0=vec2(-.743643887,.131825904)+mul(vec2(cos(a),sin(a)),u)*s,p=vec2(0.);float n=0.;
  for(int i=0;i<220;i++){p=mul(p,p)+p0;n+=1.;if(dot(p,p)>64.)break;}float v=n-log2(max(1.,log2(max(2.,dot(p,p)))));
  q=n>219.?vec3(0.):pal(sqrt(v)*.19+t*.015)*(.35+.65*smoothstep(0.,14.,v))*(.9+.25*k);}
 gl_FragColor=vec4(q*(1.-.18*dot(u,u)*.35),1.);}`;
const fx_NUME=['✨ Automat','🌀 Spirale Julia','❄ Dendrite','🔮 Caleidoscop infinit','🌌 Abisul Mandelbrot'];
let fx_AC=null,fx_inchide=null;
/* audio() întoarce elementul care cântă acum (sau null); o.next trece la piesa următoare */
function fx_open(audio,o){o=o||{};if(fx_inchide)fx_inchide();
 const cv=el('canvas'),nota=el('span'),ov=el('div',{className:'fx-ov'});
 ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#000';cv.style.cssText='width:100%;height:100%;display:block';
 const gl=cv.getContext('webgl',{antialias:false,powerPreference:'high-performance'});
 let mod=+store.get('ubq_fx_mod',0);if(!(mod>=0&&mod<5))mod=0;
 const bm=B(fx_NUME[mod],()=>{mod=(mod+1)%5;store.set('ubq_fx_mod',mod);bm.textContent=fx_NUME[mod]}),bx=B('✕ Închide',()=>inchide());
 const bar=el('div',{className:'bar'},bx,bm,o.next?B('⏭ Următoarea',o.next):'',nota);bar.style.cssText='position:absolute;left:8px;bottom:8px;right:8px;margin:0;color:#fff;text-shadow:0 0 4px #000;transition:opacity .6s';
 ov.append(cv,bar);
 let prog=null;if(gl){const sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return x};prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fx_FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))prog=null}
 if(!prog){nota.textContent='Televizorul sau browserul acesta nu poate desena fractalii.'}
 let U={};if(prog){gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);for(const n of['r','c','f','l','t','z','k','m','o'])U[n]=gl.getUniformLocation(prog,n)}
 /* punctul fix al mulțimii Julia: în jurul lui imaginea se repetă când te apropii */
 const fix=(cx,cy,n)=>{const x=.25-cx,y=-cy,R=Math.hypot(x,y),sx=Math.sqrt((R+x)/2),sy=Math.sign(y||1)*Math.sqrt((R-x)/2),fx=.5-sx,fy=-sy,g=n*Math.atan2(fy,fx);return{c:[cx,cy],f:[fx,fy],l:[Math.pow(2*Math.hypot(fx,fy),n),Math.atan2(Math.sin(g),Math.cos(g))]}},J=[fix(-.8,.156,6),fix(0,1,3)];
 let an=null,sursa=null,elem=null,bins=null,medie=0,kick=0,z=0,hue=0,t0=performance.now(),last=t0,raf=0,scala=.7,lent=0;
 try{const C=window.AudioContext||window.webkitAudioContext;if(C){fx_AC=fx_AC||new C();fx_AC.resume()}}catch(e){}
 const leaga=x=>{if(x===elem&&sursa&&x.currentSrc===sursa.u)return;if(sursa){sursa.n.disconnect();sursa=null}elem=x;an=null;
  if(!x||!x.captureStream||!fx_AC||x.paused||x.readyState<3)return;
  try{const s=x.captureStream();if(!s.getAudioTracks().length)return;an=fx_AC.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.5;bins=new Uint8Array(an.frequencyBinCount);const n=fx_AC.createMediaStreamSource(s);n.connect(an);sursa={n,u:x.currentSrc}}catch(e){an=null}};
 const desen=acum=>{raf=requestAnimationFrame(desen);const dt=Math.min(.1,(acum-last)/1000),t=(acum-t0)/1000;last=acum;
  const x=audio();leaga(x);let e=0,real=false;
  if(an){an.getByteFrequencyData(bins);for(let i=1;i<9;i++)e+=bins[i]/255;e/=8;real=e>0}
  if(real){medie+=(e-medie)*Math.min(1,dt*2.5);const h=Math.max(0,e-medie*1.04)*6;kick=Math.max(Math.min(1,h),kick-dt*3.2)}
  else{e=.35;const b=t*(112/60)%1;kick=(x&&x.paused)?0:Math.exp(-b*6)*.75}
  const txt=real?'Zoom pe ritmul piesei':'Puls simulat (sunetul nu poate fi analizat aici)';if(prog&&nota.textContent!==txt)nota.textContent=txt;
  z+=dt*(.16+e*.35+kick*1.5);hue+=dt*(.01+kick*.05);
  if(!prog)return;
  if(dt>.045){if(++lent>20&&scala>.3){scala-=.1;lent=0}}else lent=0;
  const w=Math.max(1,cv.clientWidth*scala|0),h=Math.max(1,cv.clientHeight*scala|0);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
  const m=mod||1+(t/28|0)%4,j=J[m===2?1:0];
  gl.uniform2f(U.r,w,h);gl.uniform2fv(U.c,j.c);gl.uniform2fv(U.f,j.f);gl.uniform2fv(U.l,j.l);gl.uniform1f(U.t,t);gl.uniform1f(U.z,z);gl.uniform1f(U.k,kick);gl.uniform1f(U.m,m);gl.uniform1f(U.o,hue);gl.drawArrays(gl.TRIANGLES,0,3)};
 let ascunde=0;const arata=()=>{bar.style.opacity=1;clearTimeout(ascunde);ascunde=setTimeout(()=>{if(!bar.contains(document.activeElement))bar.style.opacity=0},4000)};
 const tasta=e=>{arata();if(e.key==='Escape'||e.keyCode===10009||e.keyCode===461){e.preventDefault();e.stopPropagation();inchide()}};
 const fs=()=>{if(!document.fullscreenElement&&intrat)inchide()};let intrat=false;
 const inchide=()=>{fx_inchide=null;cancelAnimationFrame(raf);clearTimeout(ascunde);document.removeEventListener('keydown',tasta,true);document.removeEventListener('fullscreenchange',fs);
  if(sursa)sursa.n.disconnect();if(document.fullscreenElement===ov)document.exitFullscreen();ov.remove();const l=gl&&gl.getExtension('WEBGL_lose_context');l&&l.loseContext()};
 fx_inchide=inchide;ov.onpointermove=ov.onclick=arata;document.addEventListener('keydown',tasta,true);
 (document.fullscreenElement||document.body).append(ov);
 if(ov.requestFullscreen&&!document.fullscreenElement){const p=ov.requestFullscreen();if(p&&p.then)p.then(()=>{intrat=true;document.addEventListener('fullscreenchange',fs)}).catch(()=>{})}
 bx.focus();arata();raf=requestAnimationFrame(desen);return inchide}
