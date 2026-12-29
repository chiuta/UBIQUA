/* SPDX-License-Identifier: Apache-2.0
   Fractali pe tot ecranul (WebGL, cod propriu) care se adâncesc în ritmul muzicii. Ritmul se citește din sunet doar
   dacă browserul permite (captureStream, fără a devia sunetul); altfel pulsul este simulat. Fără străfulgerări. */
/* antetul comun; fiecare tip definește doar fr(u) și se compilează abia când e ales */
const fx_CAP=`precision highp float;uniform vec2 r,c,f,l;uniform float t,z,k,o;
vec3 pal(float x){return .5+.5*cos(6.2831*(x+o+vec3(0.,.33,.62)));}
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec2 rot(vec2 p,float a){return mul(vec2(cos(a),sin(a)),p);}
float osc(float v,float d){return d-abs(mod(v,2.*d)-d);}
`,fx_SF=`void main(){vec2 u=(2.*gl_FragCoord.xy-r)/min(r.x,r.y);u/=1.+.09*k;vec3 q=fr(u);gl_FragColor=vec4(q*(1.-.06*dot(u,u)),1.);}`;
/* culoare după viteza de scăpare */
const fx_COL=`vec3 col(float n,float m,float N){if(n>N-1.)return vec3(.01,0.,.03);float v=n+1.-log2(max(1.,log2(max(2.,m))));return pal(sqrt(max(0.,v))*.19+t*.015)*(.3+.7*smoothstep(0.,14.,v))*(.9+.25*k);}
`;
/* mulțimi Julia: în jurul punctului fix imaginea se repetă, deci apropierea nu se termină */
const fx_julia=`vec3 jl(vec2 u,float d){float s=.45*pow(l.x,-d);vec2 p=f+rot(u,-l.y*d)*s;float n=0.,trap=9.;
for(int i=0;i<150;i++){p=mul(p,p)+c;trap=min(trap,abs(length(p)-.6));n+=1.;if(dot(p,p)>64.)break;}
float v=n-log2(max(1.,log2(max(2.,dot(p,p)))));return pal(v*.028+t*.02)*(n>149.?.08:.25+.75*smoothstep(0.,26.,v))+pal(v*.05+.5)*.28*exp(-trap*14.)*(1.+k);}
vec3 fr(vec2 u){float d=fract(z*.45);return mix(jl(u,d),jl(u,d-1.),smoothstep(.65,1.,d));}`;
/* coborâri în mulțimi: pas(p,p0) este formula; centrul f se caută pe marginea mulțimii */
const fx_dive=(pas,adanc,flip)=>fx_COL+`vec3 fr(vec2 u){float s=1.6*exp(-osc(z*.55,${adanc}.));${flip?'u.y=-u.y;':''}vec2 p0=f+rot(u,sin(t*.05)*.3)*s,p=vec2(0.);float n=0.;
for(int i=0;i<200;i++){${pas}n+=1.;if(dot(p,p)>64.)break;}return col(n,dot(p,p),200.);}`;
/* figuri exact autoasemenea: un punct fix și un factor de mărire */
const fx_auto=(cod,baza)=>`vec3 fr(vec2 u){float d=fract(z*.4);vec2 p=f+rot(u,.12*sin(t*.2))*l.x*pow(${baza}.,-d);vec3 q=vec3(.02,.01,.06)+.05*pal(length(u)*.3);${cod}return q*(1.+.3*k);}`;
const fx_T=[
 {n:'🌀 Spirale Julia',j:[-.8,.156],g:fx_julia},
 {n:'❄ Dendrite',j:[0,1],g:fx_julia},
 {n:'🐇 Iepurele Douady',j:[-.123,.745],g:fx_julia},
 {n:'⚡ Fulgere Julia',j:[-.4,.6],g:fx_julia},
 {n:'🌠 Galaxii Julia',j:[-.7018,-.3842],g:fx_julia},
 {n:'🌌 Abisul Mandelbrot',f:[-.743643887,.131825904],g:fx_dive('p=mul(p,p)+p0;',9)},
 {n:'🐘 Valea elefanților',f:[.2929859,.0149767],g:fx_dive('p=mul(p,p)+p0;',7)},
 {n:'🔱 Spirala triplă',f:[-.088,.654],g:fx_dive('p=mul(p,p)+p0;',7)},
 {n:'🛰 Mini Mandelbrot',f:[-1.768778833,-.001738996],g:fx_dive('p=mul(p,p)+p0;',7)},
 {n:'🔥 Corabia în flăcări',f:[-1.762,-.028],g:fx_dive('p=abs(p);p=mul(p,p)+p0;',7,true)},
 {n:'🦇 Tricorn (Mandelbar)',f:[.650638,.869313],g:fx_dive('p.y=-p.y;p=mul(p,p)+p0;',7)},
 {n:'☘ Multibrot cubic',f:[-.224538,-1.004619],g:fx_dive('p=mul(mul(p,p),p)+p0;',7)},
 {n:'⭐ Multibrot de gradul 5',f:[-.335523,-.73924],g:fx_dive('vec2 w=mul(p,p);p=mul(mul(w,w),p)+p0;',7)},
 {n:'🍀 Mandelbrot celtic',f:[-1.324586,.09002],g:fx_dive('p=vec2(abs(p.x*p.x-p.y*p.y),2.*p.x*p.y)+p0;',7)},
 {n:'🐦 Pasărea Phoenix',g:fx_COL+`vec3 fr(vec2 u){float s=1.4*exp(-osc(z*.4,4.));vec2 v=vec2(.914793,.121928)+rot(u,sin(t*.07)*.4)*s,p=vec2(v.y,v.x),q=vec2(0.);float n=0.;
for(int i=0;i<120;i++){vec2 w=mul(p,p)+vec2(.5667,0.)-.5*q;q=p;p=w;n+=1.;if(dot(p,p)>64.)break;}return col(n,dot(p,p),120.)+pal(length(q))*.12;}`},
 {n:'🎯 Bazinele lui Newton',g:`vec3 fr(vec2 u){float s=1.8*exp(-osc(z*.5,6.));vec2 p=vec2(-.7937,0.)+rot(u,t*.05)*s;float n=0.;
for(int i=0;i<40;i++){vec2 p2=mul(p,p),a=mul(p2,p)-vec2(1.,0.),b=3.*p2;vec2 d=mul(a,vec2(b.x,-b.y))/max(dot(b,b),1e-9);p-=d;n+=1.;if(dot(d,d)<1e-6)break;}
float g=atan(p.y,p.x)/6.2831;return pal(g+n*.025+t*.02)*(1.1-n*.025)*(.95+.2*k);}`},
 {n:'🧬 Lyapunov',g:`vec3 fr(vec2 u){float s=.9*exp(-osc(z*.3,2.5));vec2 ab=vec2(3.82,2.86)+rot(u,.2*sin(t*.1))*s;float x=.5,e=0.;
for(int i=0;i<100;i++){float a=mod(float(i),6.)<3.?ab.x:ab.y;x=a*x*(1.-x);if(i>12)e+=log(max(abs(a*(1.-2.*x)),1e-5));}e/=87.;
return e<0.?pal(-e*.35+t*.02)*(.25+.75*exp(e*.8))*(1.+.3*k):vec3(.02,0.,.1)+pal(e+.6)*.3*e;}`},
 {n:'🔺 Triunghiul Sierpinski',f:[0,0],s:1.1,g:fx_auto(`float R=length(p),an=mod(atan(p.y,p.x)+6.2832,1.0472);p=vec2(cos(an),sin(an))*R*.22;p.y/=.866;p.x-=p.y*.5;vec2 v=p;if(v.x>=0.&&v.y>=0.&&v.x+v.y<=1.){float n=0.;for(int i=0;i<13;i++){v*=2.;if(v.x>=1.)v.x-=1.;else if(v.y>=1.)v.y-=1.;else if(v.x+v.y>=1.)break;n+=1.;}q=pal((n-d)*.13+t*.03)*clamp((n-d-1.)*.13,.12,1.);}
else{vec2 w=fract(p*2.);q+=pal(w.x+w.y+t*.05)*.08;}`,2)},
 {n:'🟥 Covorul Sierpinski',f:[0,0],s:.8,g:fx_auto(`vec2 v=abs(p);if(v.x<1.&&v.y<1.){float n=0.;for(int i=0;i<8;i++){vec2 w=floor(v*3.);if(w.x==1.&&w.y==1.)break;v=fract(v*3.);n+=1.;}q=pal((n-d)*.14+t*.03+.1*length(v-.5))*clamp(.25+(n-d)*.11,.15,1.);}`,3)},
 {n:'➕ Fractalul Vicsek',f:[0,0],s:1.2,g:fx_auto(`vec2 v=p*.5+.5;if(v.x>0.&&v.x<1.&&v.y>0.&&v.y<1.){float n=0.;for(int i=0;i<8;i++){vec2 w=floor(v*3.);if(w.x!=1.&&w.y!=1.)break;v=fract(v*3.);n+=1.;}q=pal((n-d)*.14+t*.04)*clamp(.15+(n-d)*.14,.08,1.);}`,3)},
 {n:'❇ Fulg de zăpadă Koch',g:`vec2 N(float a){return vec2(sin(a),cos(a));}
vec3 fr(vec2 u){float e=osc(z*.3,3.5),h=pow(3.,-e);vec2 tip=vec2(0.,.57735),p=tip+(rot(u,.0)*.85-tip)*h;vec2 w=p;
p.x=abs(p.x);p.y-=.288675;vec2 n=N(2.61799);float d=dot(p-vec2(.5,0.),n);p-=max(0.,d)*n*2.;n=N(2.0944);float sc=1.;p.x+=.5;
for(int i=0;i<8;i++){p*=3.;sc*=3.;p.x-=1.5;p.x=abs(p.x);p.x-=.5;p-=min(0.,dot(p,n))*n*2.;}d=length(p-vec2(clamp(p.x,-1.,1.),0.))/sc/h;
float in_=step(p.y/sc,0.);return pal(d*1.6-t*.05+in_*.45)*(.15+.45*exp(-d*3.)+.15*sin(d*40.-t*3.))+vec3(.85,.93,1.)*exp(-d*70.)*(1.+.6*k);}`},
 {n:'🫧 Cercurile lui Apollonius',g:`vec3 fr(vec2 u){float R=max(length(u),.001),a=atan(u.y,u.x);vec2 p=vec2(log(R)*1.9099-z*.9,a*1.9099+t*.05);float sc=1.,m=9.;
for(int i=0;i<7;i++){p=-1.+2.*fract(.5*p+.5);float r2=dot(p,p);m=min(m,r2);float q=(1.18+.06*sin(t*.2))/r2;p*=q;sc*=q;}float d=.25*abs(p.y)/sc;
return (pal(m*1.3+t*.03)*(.15+.75*pow(clamp(d*40.,0.,1.),.4))+vec3(1.)*exp(-d*500.)*.35*(1.+k))*smoothstep(0.,.1,R);}`},
 {n:'🔮 Caleidoscop infinit',g:`vec3 fr(vec2 u){float R=max(length(u),.001),a=atan(u.y,u.x);float x=log(R)*.9-z*.8;vec2 p=vec2(abs(fract(x)*2.-1.),abs(fract(a*6./6.2831+t*.02)*2.-1.));float g=0.,h=9.;
for(int i=0;i<6;i++){p=abs(p)/clamp(dot(p,p),.12,1.4)-vec2(.86+.1*sin(t*.11),.72+.08*cos(t*.07));g+=exp(-6.*abs(p.x*p.y));h=min(h,abs(p.y));}
return (pal(g*.13+x*.12)*(.12+g*.2)+pal(h+.4)*exp(-h*22.)*(.7+.8*k))*smoothstep(0.,.12,R);}`},
 {n:'🌳 Copacul fractal',g:`vec3 fr(vec2 u){float s=1.25*exp(-osc(z*.25,1.3));vec2 p=u*s+vec2(0.,.15);p.y+=.85;float d=9.,sc=1.,n=0.,an=.55+.2*sin(t*.23)+.08*k;
for(int i=0;i<11;i++){float v=length(p-vec2(0.,clamp(p.y,0.,.62)))*sc;if(v<d){d=v;n=float(i);}p.y-=.62;p.x=abs(p.x);p=rot(p,an);p*=1.38;sc/=1.38;}
return vec3(.01,.02,.07)+pal(n*.07+t*.02)*(exp(-d/s*90.)*1.1+exp(-d/s*14.)*.3*(1.+k));}`},
 {n:'🌿 Feriga de lumină',g:`vec3 fr(vec2 u){vec2 p=rot(u,.25*sin(t*.13))*exp(-osc(z*.2,.9));float g=0.,m=9.;
for(int i=0;i<13;i++){p=vec2(abs(p.x),p.y);p=rot(p-vec2(.38,.12*sin(t*.17)),.9+.15*sin(t*.09))*1.27;float v=abs(p.x)+.15*abs(p.y);m=min(m,v);g+=exp(-v*9.);}
return pal(g*.11+m+t*.03)*(g*.17+exp(-m*30.)*(.6+k));}`},
 {n:'🧊 Buretele Menger 3D',g:`float de(vec3 p){vec3 q=mod(p,2.)-1.;float d=-9.,s=1.;for(int i=0;i<4;i++){vec3 a=mod(q*s+1.,2.)-1.;s*=3.;vec3 v=abs(1.-3.*abs(a));float cr=(min(max(v.x,v.y),min(max(v.y,v.z),max(v.z,v.x)))-1.)/s;d=max(d,cr);}return d;}
vec3 fr(vec2 u){vec3 ro=vec3(0.,0.,z*.45),rd=normalize(vec3(rot(u,t*.08),1.15));float h=0.,n=0.;for(int i=0;i<64;i++){float d=de(ro+rd*h);if(d<.0015*h+.0004||h>9.)break;h+=d;n+=1.;}
return pal(h*.14+n*.006+t*.02)*(1.15-n/64.)*exp(-h*.22)*(1.+.35*k)+vec3(.04,.02,.1)*(h*.12);}`},
 {n:'🪐 Mandelbulb 3D',g:`float ot;float de(vec3 p){vec3 q=p;float dr=1.,R=0.;ot=9.;for(int i=0;i<6;i++){R=length(q);if(R>2.)break;float th=acos(clamp(q.z/R,-1.,1.))*8.,ph=atan(q.y,q.x)*8.+t*.3;dr=pow(R,7.)*8.*dr+1.;q=pow(R,8.)*vec3(sin(th)*cos(ph),sin(th)*sin(ph),cos(th))+p;ot=min(ot,length(q));}return .5*log(max(R,1e-4))*R/dr;}
vec3 fr(vec2 u){float D=2.6-1.2*(osc(z*.25,1.));float a=t*.12;vec3 ro=D*vec3(sin(a),.35*sin(t*.07),cos(a)),w=normalize(-ro),x=normalize(cross(w,vec3(0.,1.,0.))),y=cross(x,w),rd=normalize(u.x*x+u.y*y+1.7*w);float h=0.,n=0.,hit=0.;
for(int i=0;i<64;i++){float d=de(ro+rd*h);if(d<.0012*h){hit=1.;break;}h+=d;n+=1.;if(h>6.)break;}
return hit>0.?pal(ot*.8+t*.02)*(1.2-n/70.)*(1.+.3*k):vec3(.02,.01,.06)+pal(.6+t*.01)*n*.006*(1.+k);}`}
];
/* punctul fix al unei mulțimi Julia și numărul de pași după care mărirea se repetă aproape fără răsucire */
function fx_fix(cx,cy){const x=.25-cx,y=-cy,R=Math.hypot(x,y),sx=Math.sqrt((R+x)/2),sy=(y<0?-1:1)*Math.sqrt((R-x)/2),fx=.5-sx,fy=-sy,mu=2*Math.hypot(fx,fy),ar=Math.atan2(fy,fx);
 let best=null;for(let n=1;n<=14;n++){const s=Math.pow(mu,n),g=Math.atan2(Math.sin(n*ar),Math.cos(n*ar));if(s>1.2&&s<8&&(!best||Math.abs(g)<Math.abs(best[1])))best=[s,g]}
 return{f:[fx,fy],l:best||[mu,ar]}}
let fx_AC=null,fx_inchide=null;
/* audio() întoarce elementul care cântă acum (sau null); o.next trece la piesa următoare */
function fx_open(audio,o){o=o||{};if(fx_inchide)fx_inchide();
 const cv=el('canvas'),nota=el('span'),ov=el('div',{className:'fx-ov'});
 ov.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;background:#000';cv.style.cssText='width:100%;height:100%;display:block';
 const gl=cv.getContext('webgl',{antialias:false,powerPreference:'high-performance'});
 /* 0 = automat (le ia pe rând); 1…N = tipul ales */
 const N=fx_T.length;let mod=+store.get('ubq_fx_tip',0)|0;if(!(mod>=0&&mod<=N))mod=0;
 const sel=el('select',{},...['✨ Automat ('+N+' tipuri)',...fx_T.map(x=>x.n)].map((n,i)=>el('option',{value:i,textContent:n}))),nume=el('strong');sel.value=mod;sel.setAttribute('aria-label','Tipul de fractal');sel.style.maxWidth='100%';
 let auto=0,tAuto=0;const alege=i=>{mod=(i+N+1)%(N+1);sel.value=mod;store.set('ubq_fx_tip',mod);tAuto=0};sel.onchange=()=>alege(+sel.value);
 const bx=B('✕ Închide',()=>inchide());
 const bar=el('div',{className:'bar'},bx,sel,B('◀ Fractal',()=>alege(mod-1)),B('Fractal ▶',()=>alege(mod+1)),o.next?B('⏭ Piesa',o.next):'',nume,nota);bar.style.cssText='position:absolute;left:8px;bottom:8px;right:8px;margin:0;color:#fff;text-shadow:0 0 4px #000;transition:opacity .6s';
 ov.append(cv,bar);
 /* câte un program pentru fiecare tip, compilat la prima folosire */
 const progs={},sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return x};
 let VS=null,buf=null;if(gl){VS=sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)}
 const program=i=>{if(progs[i]!==undefined)return progs[i];const T=fx_T[i],p=gl.createProgram(),F=sh(gl.FRAGMENT_SHADER,fx_CAP+T.g+fx_SF);gl.attachShader(p,VS);gl.attachShader(p,F);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('fractal '+T.n+': '+gl.getShaderInfoLog(F));return progs[i]=null}
  const U={};for(const n of['r','c','f','l','t','z','k','o'])U[n]=gl.getUniformLocation(p,n);
  let c=[0,0],f=T.f||[0,0],l=[T.s||1,0];if(T.j){const x=fx_fix(...T.j);c=T.j;f=x.f;l=x.l}
  return progs[i]={p,U,c,f,l}};
 if(!gl)nota.textContent='Televizorul sau browserul acesta nu poate desena fractalii.';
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
  const txt=real?'Zoom pe ritmul piesei':'Puls simulat (sunetul nu poate fi analizat aici)';if(gl&&nota.textContent!==txt)nota.textContent=txt;
  z+=dt*(.16+e*.35+kick*1.5);hue+=dt*(.01+kick*.05);
  if(!gl)return;
  if(dt>.045){if(++lent>20&&scala>.3){scala-=.1;lent=0}}else lent=0;
  const w=Math.max(1,cv.clientWidth*scala|0),h=Math.max(1,cv.clientHeight*scala|0);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h)}
  tAuto+=dt;if(tAuto>20){tAuto=0;if(!mod)auto=(auto+1)%N}
  const i=mod?mod-1:auto,P=program(i);nume.textContent=mod?'':fx_T[i].n;
  if(!P){if(!mod)auto=(auto+1)%N;return}
  const U=P.U;gl.useProgram(P.p);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.uniform2f(U.r,w,h);gl.uniform2fv(U.c,P.c);gl.uniform2fv(U.f,P.f);gl.uniform2fv(U.l,P.l);gl.uniform1f(U.t,t);gl.uniform1f(U.z,z);gl.uniform1f(U.k,kick);gl.uniform1f(U.o,hue);gl.drawArrays(gl.TRIANGLES,0,3)};
 let ascunde=0;const arata=()=>{bar.style.opacity=1;clearTimeout(ascunde);ascunde=setTimeout(()=>{if(!bar.contains(document.activeElement))bar.style.opacity=0},4000)};
 const tasta=e=>{arata();if(document.activeElement!==sel&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();alege(mod+(e.key==='ArrowUp'?1:-1))}if(e.key==='Escape'||e.keyCode===10009||e.keyCode===461){e.preventDefault();e.stopPropagation();inchide()}};
 const fs=()=>{if(!document.fullscreenElement&&intrat)inchide()};let intrat=false;
 const inchide=()=>{fx_inchide=null;cancelAnimationFrame(raf);clearTimeout(ascunde);document.removeEventListener('keydown',tasta,true);document.removeEventListener('fullscreenchange',fs);
  if(sursa)sursa.n.disconnect();if(document.fullscreenElement===ov)document.exitFullscreen();ov.remove();const l=gl&&gl.getExtension('WEBGL_lose_context');l&&l.loseContext()};
 fx_inchide=inchide;ov.onpointermove=ov.onclick=arata;document.addEventListener('keydown',tasta,true);
 (document.fullscreenElement||document.body).append(ov);
 if(ov.requestFullscreen&&!document.fullscreenElement){const p=ov.requestFullscreen();if(p&&p.then)p.then(()=>{intrat=true;document.addEventListener('fullscreenchange',fs)}).catch(()=>{})}
 bx.focus();arata();raf=requestAnimationFrame(desen);return inchide}
