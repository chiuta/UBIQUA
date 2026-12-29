/* SPDX-License-Identifier: Apache-2.0
   Fractali pe tot ecranul (WebGL, cod propriu) care se adâncesc în ritmul muzicii. Ritmul se citește din sunet doar
   dacă browserul permite (captureStream, fără a devia sunetul); altfel pulsul este simulat. Fără străfulgerări. */
/* antetul comun; fiecare tip definește doar fr(u) și se compilează abia când e ales */
const fx_CAP=`precision highp float;uniform vec2 r,c,f,l;uniform float t,z,k,o;uniform mat3 M3;uniform vec2 ef;uniform vec3 A,B,C;
vec3 pal(float x){return .5+.5*cos(6.2831*(x+o+vec3(0.,.33,.62)));}
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
vec2 rot(vec2 p,float a){return mul(vec2(cos(a),sin(a)),p);}
float osc(float v,float d){return d-abs(mod(v,2.*d)-d);}
`,fx_SF=`/* efectele din capitole: întâi deformează spațiul, apoi se așază peste imagine */
float zg(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(zg(i),zg(i+vec2(1.,0.)),f.x),mix(zg(i+vec2(0.,1.)),zg(i+vec2(1.,1.)),f.x),f.y);}
bool este(float e,float n){return abs(e-n)<.5;}
vec2 warp(vec2 u,float e){float d=length(u);
if(este(e,1.))u=rot(u,sin(t*.23)*1.4*d);
if(este(e,2.))u=rot(u,1.6/(d+.55)-t*.22)*(1.+.08*sin(d*7.-t*2.));
if(este(e,3.)){float s=u.x*.8+u.y*.6+.22*nz(u*4.)-.11;u+=vec2(.6,-.8)*sign(s)*(.035+.05*k)*(1.+sin(t*.6));}
if(este(e,6.))u+=(vec2(nz(u*3.+t),nz(u*3.-t))-.5)*(.22+.25*k);
if(este(e,5.))u+=vec2((nz(u*vec2(5.,3.)-vec2(0.,t*2.))-.5)*.14,0.);
if(este(e,7.))u.x+=sin(u.y*5.+t*.8)*.06+sin(u.y*11.-t*.5)*.025;
if(este(e,8.))u.x=abs(u.x);
if(este(e,17.))u*=vec2(1.+.22*sin(t*.5),1.-.18*sin(t*.5));
return u;}
vec3 peste(vec3 q,vec2 u,float e){float d=length(u);
if(este(e,3.)){float s=abs(u.x*.8+u.y*.6+.22*nz(u*4.)-.11),s2=abs(u.y-.5*u.x+.3*nz(u*5.+7.)-.55);q+=C*(exp(-s*70.)+exp(-s2*90.)*.7)*(.55+k);}
if(este(e,4.)){float m=nz(u*2.2+vec2(t*.13,-t*.09))*.65+nz(u*5.-t*.17)*.35;q*=1.-.88*smoothstep(.42,.72,m);}
if(este(e,5.)){float m=nz(vec2(u.x*4.,u.y*2.5-t*2.4))*.7+nz(u*9.-vec2(0.,t*4.))*.3;float h=smoothstep(.15,-1.1,u.y+(1.-m)*.9-.35);q+=mix(A,C,h)*h*(.6+.7*k);}
if(este(e,6.)){float s=abs(u.x-.9*sin(floor(t*1.7)*7.3)+(nz(vec2(u.y*6.,floor(t*1.7)))-.5)*.5);q+=C*exp(-s*45.)*k*1.4;}
if(este(e,7.)){float v=pow(.5+.5*sin(u.x*9.+sin(u.y*3.+t*.6)*2.5+t*.4),3.);q=mix(q,q*.55+C*.45,v*.55);}
if(este(e,8.))q=mix(q,max(C*.55-q*.45,vec3(0.))+q.brg*.35,smoothstep(.02,-.02,u.y+.06*sin(u.x*8.+t)));
if(este(e,9.))q+=C*pow(.5+.5*sin(d*16.-t*4.),12.)*(.12+.55*k);
if(este(e,10.)){float R=.24+.05*sin(t*.7)+.04*k;q*=smoothstep(R*.6,R*1.25,d);q+=mix(C,A,.4)*exp(-abs(d-R)*22.)*.55;}
if(este(e,11.)){float s=0.;for(int i=0;i<5;i++){float f=float(i),y=u.y-.75*sin(f*2.4+t*.11)-.13*sin(u.x*(2.+f)+t*(.6+f*.17)+f*3.)*(1.+k);s+=.005/(abs(y)+.006);}q+=C*s*.42;}
if(este(e,12.))q+=mix(C,A,.3)*exp(-d*3.4)*(.45+.6*k);
if(este(e,13.)){float s=0.;for(int i=1;i<6;i++){float f=float(i),y=u.y+.9-f*.3-.07*sin(u.x*f*3.14159)*cos(t*f*1.6)*(1.+2.*k);s+=.004/(abs(y)+.005);}q+=mix(C,B,.25)*s*.5;}
if(este(e,14.)){float s=smoothstep(-.25,.25,u.x+.25*sin(u.y*3.+t*.7));q*=mix(vec3(1.25,.85,.45),vec3(.3,.28,.5),s);}
if(este(e,15.)){float a=atan(u.y,u.x)/6.28318+.5,f=fract(t*.06);q+=C*exp(-abs(d-.86)*30.)*step(a,f)*.9;}
if(este(e,16.)){float g=dot(q,vec3(.33));q=mix(q,vec3(g)*mix(A,C,.5),.45)*.85;}
if(este(e,18.)){vec2 p=u*5.,i=floor(p);float v=.5+.5*sin(t*.5+nz(u*4.)*9.);q*=mix(1.,v,smoothstep(.35,1.15,d));q+=C*step(.86,zg(i+3.))*exp(-length(fract(p)-.5)*14.)*(1.-v);}
return q;}
void main(){vec2 u=(2.*gl_FragCoord.xy-r)/min(r.x,r.y),ecran=u;u/=1.+.09*k;u=warp(warp(u,ef.x),ef.y);
#ifdef D3
vec3 q=fr(u);
#else
vec3 ro=M3*vec3(0.,0.,-1.8),rd=M3*vec3(u,1.8);vec2 v=ro.xy-rd.xy*(ro.z/rd.z);vec3 q=fr(v)*smoothstep(.12,.45,normalize(rd).z);
#endif
float L=clamp(dot(q,vec3(.3,.55,.15)),0.,1.);vec3 g=mix(A,B,smoothstep(-.35,.35,q.r-q.b));q=mix(q,mix(g*min(L*1.9,1.25),C,L*L*L*.75),.85);
q=peste(peste(q,ecran,ef.x),ecran,ef.y);gl_FragColor=vec4(q*(1.-.06*dot(ecran,ecran)),1.);}`;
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
 {d3:1,tun:1,n:'🧊 Buretele Menger 3D',g:`float de(vec3 p){vec3 q=mod(p,2.)-1.;float d=-9.,s=1.;for(int i=0;i<4;i++){vec3 a=mod(q*s+1.,2.)-1.;s*=3.;vec3 v=abs(1.-3.*abs(a));float cr=(min(max(v.x,v.y),min(max(v.y,v.z),max(v.z,v.x)))-1.)/s;d=max(d,cr);}return d;}
vec3 fr(vec2 u){vec3 ro=vec3(0.,0.,z*.45),rd=M3*normalize(vec3(u,1.15));float h=0.,n=0.;for(int i=0;i<64;i++){float d=de(ro+rd*h);if(d<.0015*h+.0004||h>9.)break;h+=d;n+=1.;}
return pal(h*.14+n*.006+t*.02)*(1.15-n/64.)*exp(-h*.22)*(1.+.35*k)+vec3(.04,.02,.1)*(h*.12);}`},
 {d3:1,n:'🪐 Mandelbulb 3D',g:`float ot;float de(vec3 p){vec3 q=p;float dr=1.,R=0.;ot=9.;for(int i=0;i<6;i++){R=length(q);if(R>2.)break;float th=acos(clamp(q.z/R,-1.,1.))*8.,ph=atan(q.y,q.x)*8.+t*.3;dr=pow(R,7.)*8.*dr+1.;q=pow(R,8.)*vec3(sin(th)*cos(ph),sin(th)*sin(ph),cos(th))+p;ot=min(ot,length(q));}return .5*log(max(R,1e-4))*R/dr;}
vec3 fr(vec2 u){float D=2.6-1.2*(osc(z*.25,1.));vec3 ro=M3*vec3(0.,0.,-D),rd=M3*normalize(vec3(u,1.7));float h=0.,n=0.,hit=0.;
for(int i=0;i<64;i++){float d=de(ro+rd*h);if(d<.0012*h){hit=1.;break;}h+=d;n+=1.;if(h>6.)break;}
return hit>0.?pal(ot*.8+t*.02)*(1.2-n/70.)*(1.+.3*k):vec3(.02,.01,.06)+pal(.6+t*.01)*n*.006*(1.+k);}`}
];
/* corpuri 3D și secțiuni din dimensiuni mai mari: de(p) este distanța estimată; camera se rotește în jurul lor */
const fx_ORB=(de,D)=>`float ot;`+de+`vec3 fr(vec2 u){float D=float(${D})*(1.-.18*osc(z*.2,1.));vec3 ro=M3*vec3(0.,0.,-D),rd=M3*normalize(vec3(u,1.7));float h=0.,n=0.,hit=0.;ot=9.;
for(int i=0;i<72;i++){float d=de(ro+rd*h);if(d<.0014*h){hit=1.;break;}h+=d*.85;n+=1.;if(h>D*2.5)break;}
return hit>0.?pal(ot*.7+h*.12+t*.02)*(1.12-n/85.)*(1.+.3*k):vec3(.02,.01,.06)+pal(.6+t*.01+h*.02)*n*.007*(1.+k);}`;
/* 4D: punctul primește a patra coordonată și se rotește în planele xw și yw */
const fx_4D=`vec4 p4(vec3 p){vec4 q=vec4(p,.25*sin(t*.23));q.xw=rot(q.xw,t*.17);q.yw=rot(q.yw,t*.11);return q;}
`;
const fx_quat=c=>fx_ORB(fx_4D+`float de(vec3 p){vec4 q=p4(p);float dr=1.,R=length(q);for(int i=0;i<10;i++){dr*=2.*R;q=vec4(q.x*q.x-dot(q.yzw,q.yzw),2.*q.x*q.yzw)+vec4(${c});R=length(q);ot=min(ot,R);if(R>4.)break;}return .5*R*log(max(R,1e-4))/dr;}`,3);
const fx_bulb=P=>fx_ORB(`float de(vec3 p){vec3 q=p;float dr=1.,R=0.;for(int i=0;i<7;i++){R=length(q);if(R>2.)break;float th=acos(clamp(q.z/R,-1.,1.))*${P}.,ph=atan(q.y,q.x)*${P}.+t*.3;dr=pow(R,${P-1}.)*${P}.*dr+1.;q=pow(R,${P}.)*vec3(sin(th)*cos(ph),sin(th)*sin(ph),cos(th))+p;ot=min(ot,length(q));}return .5*log(max(R,1e-4))*R/dr;}`,3);
/* burete în N dimensiuni, tăiat cu spațiul nostru: N coordonate obținute prin proiectarea punctului pe N axe */
const fx_nD=N=>fx_ORB(`float de(vec3 p){float A[${N}];float s=1.,d=length(p)-1.25;for(int i=0;i<4;i++){for(int j=0;j<${N};j++){float fj=float(j),h=1.-2.*(fj+.5)/${N}.,a=fj*2.39996+t*.04*(1.+mod(fj,3.));vec3 e=vec3(sqrt(1.-h*h)*cos(a),sqrt(1.-h*h)*sin(a),h);A[j]=abs(1.-3.*abs(mod(dot(p,e)*s+1.,2.)-1.));}
for(int m=0;m<${N-1};m++){for(int j=0;j<${N-1};j++){float x=A[j],y=A[j+1];A[j]=min(x,y);A[j+1]=max(x,y);}}s*=3.;float c=(A[${N-3}]-1.)/s;d=max(d,c);ot=min(ot,abs(c)*9.+float(i)*.2);}return d;}`,3);
/* cvasicristale: proiecția în plan a unei rețele cu simetrie de ordin N, pe mai multe scări */
const fx_cvasi=N=>`float unda(vec2 p){float s=0.;for(int i=0;i<${N};i++){float a=float(i)*3.14159265/${N}.;s+=cos(dot(p,vec2(cos(a),sin(a)))+t*.35);}return s;}
vec3 fr(vec2 u){float fz=fract(z*.3),acc=0.,W=0.;for(int i=0;i<4;i++){float x=(float(i)+1.-fz)/4.,w=sin(3.14159265*x);w*=w;acc+=w*unda(u*5.*pow(2.,float(i)-fz));W+=w;}acc/=W;
return pal(acc*.19+length(u)*.1+t*.02)*(.3+.7*smoothstep(-.2,.9,abs(sin(acc*2.2))))*(1.+.35*k);}`;
fx_T.push(
 {d3:1,n:'🔻 Tetraedrul Sierpinski',g:fx_ORB(`float de(vec3 p){vec3 q=p;for(int i=0;i<9;i++){if(q.x+q.y<0.)q.xy=-q.yx;if(q.x+q.z<0.)q.xz=-q.zx;if(q.y+q.z<0.)q.zy=-q.yz;q=q*2.-vec3(1.);ot=min(ot,length(q)*.3);}return length(q)*.001953-.002;}`,3)},
 {d3:1,n:'💎 Octaedrul fractal',g:fx_ORB(`float de(vec3 p){vec3 q=p;for(int i=0;i<9;i++){q=abs(q);if(q.x<q.y)q.xy=q.yx;if(q.x<q.z)q.xz=q.zx;if(q.y<q.z)q.yz=q.zy;q=q*2.-vec3(1.,0.,0.);ot=min(ot,length(q)*.4);}return length(q)*.001953-.003;}`,3)},
 {d3:1,n:'⚽ Icosaedrul fractal',g:fx_ORB(`float de(vec3 p){vec3 q=p,a=normalize(vec3(-1.618,.618,1.)),b=normalize(vec3(1.,-1.618,2.618)),c=vec3(0.,0.,-1.);for(int i=0;i<8;i++){q=abs(q);q-=2.*max(0.,dot(q,a))*a;q-=2.*max(0.,dot(q,b))*b;q-=2.*max(0.,dot(q,c))*c;q=q*2.-vec3(.850651,.525731,0.);ot=min(ot,length(q)*.4);}return length(q)*.0039-.008;}`,3)},
 {d3:1,n:'📦 Cutia Mandelbox',g:fx_ORB(`float de(vec3 p){vec3 q=p;float dr=1.,S=2.3+.2*sin(t*.11);for(int i=0;i<11;i++){q=clamp(q,-1.,1.)*2.-q;float m=dot(q,q),f=m<.25?4.:(m<1.?1./m:1.);q*=f;dr*=f;q=S*q+p;dr=dr*S+1.;ot=min(ot,sqrt(m)*.6);}return length(q)/dr;}`,12)},
 {d3:1,n:'🫧 Apollonius 3D',g:fx_ORB(`float de(vec3 p){vec3 q=p;float s=1.;for(int i=0;i<7;i++){q=-1.+2.*fract(.5*q+.5);float m=dot(q,q),f=(1.15+.05*sin(t*.2))/m;q*=f;s*=f;ot=min(ot,m);}return max(max(.25*abs(q.y)/s,length(p)-1.6),dot(p,vec3(cos(t*.07),sin(t*.07),0.))-.15);}`,3.6)},
 {d3:1,n:'🌰 Bulbul de ordin 3',g:fx_bulb(3)},
 {d3:1,n:'🌺 Bulbul de ordin 5',g:fx_bulb(5)},
 {d3:1,n:'🔷 Cristalul rotitor',g:fx_ORB(`float de(vec3 p){vec3 q=p;vec3 b=abs(q)-1.;float d=length(max(b,0.))+min(max(b.x,max(b.y,b.z)),0.),s=1.;for(int i=0;i<5;i++){q.xz=rot(q.xz,.22+.12*sin(t*.13));q.xy=rot(q.xy,.1*sin(t*.17));vec3 a=mod(q*s,2.)-1.;s*=3.;vec3 v=abs(1.-3.*abs(a));float c=(min(max(v.x,v.y),min(max(v.y,v.z),max(v.z,v.x)))-1.)/s;if(c>d){d=c;ot=min(ot,abs(c)*9.+float(i)*.23);}}return d*.7;}`,3.6)},
 {d3:1,n:'🕸 Julia 4D cuaternionică',g:fx_quat('-1.,.2,0.,0.')},
 {d3:1,n:'🐚 Julia 4D cochilie',g:fx_quat('-.125,-.256,.847,.0895')},
 {d3:1,n:'🪸 Julia 4D coral',g:fx_quat('-.162,.163,.56,-.599')},
 {d3:1,n:'🎲 Mandelbox 4D',g:fx_ORB(fx_4D+`float de(vec3 p){vec4 a=p4(p),q=a;float dr=1.,S=2.4;for(int i=0;i<11;i++){q=clamp(q,-1.,1.)*2.-q;float m=dot(q,q),f=m<.25?4.:(m<1.?1./m:1.);q*=f;dr*=f;q=S*q+a;dr=dr*S+1.;ot=min(ot,sqrt(m)*.6);}return length(q)/dr;}`,13)},
 {d3:1,n:'🧿 Hipercubul-burete 4D',g:fx_ORB(fx_4D+`float de(vec3 p){vec4 q=p4(p*1.);float d=length(max(abs(p)-1.,0.))-.01,s=1.;for(int i=0;i<4;i++){vec4 v=abs(1.-3.*abs(mod(q*s+1.,2.)-1.));s*=3.;float m=min(max(v.x,v.y),min(max(v.x,v.z),min(max(v.x,v.w),min(max(v.y,v.z),min(max(v.y,v.w),max(v.z,v.w))))));float c=(m-1.)/s;d=max(d,c);ot=min(ot,abs(c)*9.+float(i)*.2);}return d;}`,4)},
 {d3:1,n:'🔺 Pentatopul 4D',g:fx_ORB(fx_4D+`float de(vec3 p){vec4 q=p4(p),v;for(int i=0;i<9;i++){vec4 a=vec4(1.,1.,1.,-.447),b=vec4(1.,-1.,-1.,-.447),c=vec4(-1.,1.,-1.,-.447),e=vec4(-1.,-1.,1.,-.447),g=vec4(0.,0.,0.,1.789);v=a;float m=distance(q,a),x=distance(q,b);if(x<m){m=x;v=b;}x=distance(q,c);if(x<m){m=x;v=c;}x=distance(q,e);if(x<m){m=x;v=e;}x=distance(q,g);if(x<m){m=x;v=g;}q=q*2.-v;ot=min(ot,length(q)*.3);}return length(q)*.001953-.045;}`,3.6)},
 {d3:1,n:'❖ Celula 24 (4D)',g:fx_ORB(fx_4D+`float de(vec3 p){vec4 q=p4(p);for(int i=0;i<9;i++){q=abs(q);if(q.x<q.y)q.xy=q.yx;if(q.z<q.w)q.zw=q.wz;if(q.x<q.z)q.xz=q.zx;q=q*2.-vec4(1.,.7,.2,0.);ot=min(ot,length(q)*.3);}return length(q)*.001953-.007;}`,3)},
 {d3:1,n:'🌐 Sfere din 4D',g:fx_ORB(fx_4D+`float de(vec3 p){vec4 q=p4(p);float s=1.;for(int i=0;i<7;i++){q=-1.+2.*fract(.5*q+.5);float m=dot(q,q),f=1.25/m;q*=f;s*=f;ot=min(ot,m);}vec3 b=abs(p)-.95;return max(.25*abs(q.y)/s,max(b.x,max(b.y,b.z)));}`,3.4)},
 {d3:1,n:'🌀 Umbra din 5D',g:fx_nD(5)},
 {d3:1,n:'🌌 Umbra din 6D',g:fx_nD(6)},
 {n:'✴ Cvasicristal din 5D',g:fx_cvasi(5)},
 {n:'✳ Cvasicristal din 7D',g:fx_cvasi(7)},
 {n:'❋ Cvasicristal din 11D',g:fx_cvasi(11)},
 {n:'💫 Nova',g:fx_COL+`vec3 fr(vec2 u){float s=.9*exp(-osc(z*.4,4.));vec2 c0=vec2(-.5,0.)+rot(u,sin(t*.06)*.5)*s,p=vec2(1.,0.);float n=0.;
for(int i=0;i<60;i++){vec2 p2=mul(p,p),a=mul(p2,p)-vec2(1.,0.),b=3.*p2;vec2 d=mul(a,vec2(b.x,-b.y))/max(dot(b,b),1e-9);p+=c0-d;n+=1.;if(dot(c0-d,c0-d)<1e-6)break;}
return pal(n*.035+atan(p.y,p.x)*.3+t*.02)*(1.-n/90.)*(1.+.3*k);}`},
 {n:'🎡 Newton cu cinci raze',g:`vec3 fr(vec2 u){float fz=fract(z*.3);vec2 p=rot(u,t*.05+fz*1.2566)*1.4*pow(1.8,-fz);float n=0.;
for(int i=0;i<45;i++){vec2 p2=mul(p,p),p4=mul(p2,p2),a=mul(p4,p)-vec2(1.,0.),b=5.*p4;vec2 d=mul(a,vec2(b.x,-b.y))/max(dot(b,b),1e-9);p-=d;n+=1.;if(dot(d,d)<1e-6)break;}
return pal(atan(p.y,p.x)/6.2831+n*.03+t*.02)*(1.1-n*.022)*(.95+.2*k);}`},
 {n:'💠 Multibrot de gradul 4',f:[.588274,-.67405],g:fx_dive('vec2 w=mul(p,p);p=mul(w,w)+p0;',7)},
 {n:'🪷 Julia cubică',g:fx_COL+`vec3 fr(vec2 u){float s=1.4*exp(-osc(z*.35,2.2));vec2 p=rot(u,t*.06)*s;float n=0.;for(int i=0;i<120;i++){p=mul(mul(p,p),p)+vec2(.4,0.);n+=1.;if(dot(p,p)>64.)break;}return col(n,dot(p,p),120.);}`}
);
/* cele 52 de capitole din „Ecoul Stringurilor”, în ordine; fiecare primește un fractal (tipurile 3D și 4D alternează cu cele plane) */
const fx_CAPITOLE=('Timpul Destrămat|Spațiul Învolburat|Umbrele Multiversului|Multiversuri Imaginare|Noul Fundament|Generații în Rezonanță|Fractura Eternității|Umbrele Nemărginirii|Vortexul Infinitului|Nodul Zeilor|Ascensiunea Vechilor Creatori|Căderea Nodului|Focul Regenerării|Apexul Tăcerii|Era Fracturii|Nodul Paradoxurilor|Călătorii în Realitatea Fracturată|Umbrele Viitorului Fracturat|Cronicile Rezonanței Inversate|Fragmentarea Ascunsă|Nodul Libertății Infinitului|Vârfurile Conștiinței Colective|Pulsul Eternității|Armonia Furtunii Cosmice|Cântecul Singularităților|Gardienii Creației Dinamice|Umbrirea Eternului Flux|Focul Nemuritorilor|Umbra Scânteii Reînviate|Născuți din Paradox|Fractura Realității Comune|Confluxul Destinelor Multiple|Furtuna Destinelor Sincrone|Umbra Adevărului Fractal|Zorii Infinitului Multiplu|Esența Unității Trecătoare|Dimensiunea Renăscută|Focul Ascensiunii Colective|Ecoul Realității Primordiale|Eternul Expandat|Vălul Timpului Nemărginit|Freamătul Esenței Cosmice|Sinergia Absolută|Rezonanța Infinitului Ascuns|Calea către Nexusul Existenței|Apoteoza Conștiinței Universale|Originile Necreate|Simfonia Eternității|Mozaicul Existenței Multidimensionale|Cercul Infinitului Reînnoit|Redescoperirea Infinită|Transcendența Eternă').split('|');
/* pentru fiecare capitol, în ordine: fractalul, culorile, efectele, ritmul (negativ = înapoi) și motivul din text */
const fx_CARTE=[["🌀 Spirale Julia",[[1.0,0.541,0.239],[0.416,0.184,0.69],[1.0,0.886,0.604]],[1,11],1.0,"Soarele răsare de la apus: timpul se răsucește când într-un sens, când în celălalt, în jurul nodului de coarde"],["🌠 Galaxii Julia",[[0.169,0.424,1.0],[0.541,0.227,0.847],[0.749,0.894,1.0]],[2,11],1.0,"Spațiul se învolburează: galaxiile se îndoaie într-o spirală în jurul nodului spațial"],["❄ Dendrite",[[0.122,0.561,0.624],[0.22,0.125,0.431],[0.847,0.965,1.0]],[3,4],1.0,"Crăpături în țesătura Multiversului, prin care pătrund umbrele universurilor paralele"],["🐚 Julia 4D cochilie",[[0.482,0.302,1.0],[0.0,0.702,0.643],[1.0,0.816,0.957]],[7,4],0.8,"Dimensiunile imaginare: un colos de lumină și umbră, gata să se transforme"],["🧊 Buretele Menger 3D",[[0.227,0.627,1.0],[0.478,0.235,0.941],[1.0,0.906,0.659]],[11,12],0.9,"Coridoare spre infinit și arhitecturi de lumini și umbre, țesute din coarde"],["✴ Cvasicristal din 5D",[[0.788,0.824,1.0],[0.545,0.239,1.0],[0.384,0.941,0.816]],[9,0],1.0,"Oceanul fluid care pulsează în ritmul rezonanței: păr argintiu, ochi violet"],["💫 Nova",[[1.0,0.353,0.353],[0.29,0.231,0.82],[1.0,0.878,0.69]],[3,2],1.5,"Coardele vibrează haotic și rup structura: galaxii care apar și dispar într-o clipă"],["📦 Cutia Mandelbox",[[0.231,0.231,0.561],[0.059,0.435,0.416],[0.722,1.0,0.878]],[4,3],0.9,"Coarde ca fire sub tensiune; la marginea vortexului, fractura devine poartă pentru umbre"],["🔱 Spirala triplă",[[0.553,0.361,1.0],[0.106,0.122,0.369],[1.0,0.949,0.761]],[2,10],1.3,"Vortexul care înghite totul, cu Inima Infinitului, lumină și întuneric, în centru"],["⚽ Icosaedrul fractal",[[1.0,0.827,0.42],[0.294,0.165,0.525],[1.0,0.965,0.863]],[12,14],0.8,"Nodul Zeilor: fortăreața de lumină și întuneric ridicată din nimic"],["🌌 Umbra din 6D",[[0.31,0.82,0.773],[0.353,0.18,0.651],[0.961,0.902,1.0]],[11,10],1.0,"Firele realității tremură și se deschide o breșă lângă Nod"],["🔷 Cristalul rotitor",[[0.91,0.69,0.29],[0.251,0.063,0.369],[1.0,1.0,1.0]],[3,12],1.2,"Căderea Nodului: o explozie de lumină și întuneric îl absoarbe pe Căzut"],["🔥 Corabia în flăcări",[[1.0,0.294,0.039],[0.541,0.059,0.169],[1.0,0.831,0.361]],[5,9],1.0,"Focul cosmic care pulsează în câmpul de coarde și rescrie realitățile"],["🌌 Abisul Mandelbrot",[[0.25,0.42,0.7],[0.4,0.22,0.5],[0.812,0.91,1.0]],[16,9],0.35,"Tăcerea dinaintea exploziei: Focul amânat mocnește la marginea realității"],["⚡ Fulgere Julia",[[0.435,0.827,1.0],[0.294,0.137,0.659],[1.0,1.0,1.0]],[3,11],1.3,"Rețeaua de coarde în continuă schimbare, ruptă din umbră de o stea întunecată"],["🔮 Caleidoscop infinit",[[1.0,0.373,0.635],[0.165,0.82,0.788],[1.0,0.953,0.69]],[8,9],1.0,"Nodul Paradoxurilor: toate realitățile se intersectează și se anulează în oglindă"],["🔻 Tetraedrul Sierpinski",[[0.267,0.761,1.0],[0.69,0.29,1.0],[0.918,1.0,1.0]],[17,3],1.0,"Timpul curge în ambele direcții, iar spațiul se întinde și se contractă"],["🔺 Pentatopul 4D",[[0.604,0.482,1.0],[0.051,0.361,0.455],[0.839,1.0,0.965]],[4,3],1.0,"Umbrele viitoarelor posibile, holograme de coarde prefăcute în haos de lumini și umbre"],["🪸 Julia 4D coral",[[0.184,0.878,0.753],[0.216,0.188,0.561],[1.0,0.851,1.0]],[8,0],-1.0,"Cauzalitate inversată: totul se derulează înapoi, ca într-o reflexie"],["🧬 Lyapunov",[[0.65,0.8,1],[0.6,0.35,0.85],[1.0,0.941,0.788]],[18,12],0.7,"Realități ca niște pete de lumină care se estompează la marginea Multiversului"],["🌳 Copacul fractal",[[0.49,1.0,0.69],[0.165,0.42,0.839],[1.0,0.969,0.69]],[11,0],1.0,"Lumi care se ramifică libere, legate de Nodul central printr-un fir subțire"],["✳ Cvasicristal din 7D",[[1.0,0.722,0.42],[0.416,0.239,0.941],[0.749,0.965,1.0]],[11,9],0.8,"Conștiința colectivă: o rețea infinită care trece dincolo de individ"],["🌰 Bulbul de ordin 3",[[1.0,0.435,0.569],[0.227,0.11,0.443],[1.0,0.89,0.639]],[9,12],1.0,"Pulsul Eternității: mecanismul cosmic cu bătăi neregulate"],["☘ Multibrot cubic",[[0.361,0.553,1.0],[0.071,0.227,0.388],[0.91,0.957,1.0]],[6,11],1.4,"Furtuna cosmică din întunericul dintre realități, prinsă într-o rețea de echilibru"],["❇ Fulg de zăpadă Koch",[[0.702,0.533,1.0],[0.078,0.188,0.42],[1.0,0.945,0.812]],[13,10],0.9,"Cântecul din singularitate, unde coardele se contopesc în densitate infinită"],["🕸 Julia 4D cuaternionică",[[0.902,0.914,1.0],[0.176,0.165,0.478],[0.498,1.0,0.831]],[7,2],0.9,"Ființa translucidă din unduiri de lumină și întuneric, ivită din vârtejul cosmic"],["🦇 Tricorn (Mandelbar)",[[0.329,0.439,0.498],[0.102,0.071,0.188],[0.788,0.847,0.878]],[4,0],0.5,"Umbra care sufocă Fluxul: stagnare peste țesătura de coarde"],["🪐 Mandelbulb 3D",[[1.0,0.416,0.0],[0.702,0.071,0.247],[1.0,0.878,0.4]],[5,2],1.1,"Coarde devenite flăcări vii care dansează în jurul unui centru nevăzut"],["🐦 Pasărea Phoenix",[[1.0,0.478,0.102],[0.141,0.063,0.251],[1.0,0.941,0.69]],[5,14],1.0,"Scânteia reînviată: foc și umbră contopite, apoi despărțite în două vortexuri"],["🧿 Hipercubul-burete 4D",[[0.957,0.957,1.0],[0.188,0.063,0.353],[0.337,0.878,1.0]],[8,9],1.0,"Ființe din contradicții, care oscilează între stări opuse"],["🎲 Mandelbox 4D",[[1.0,0.322,0.322],[0.122,0.31,0.749],[1.0,0.914,0.761]],[3,2],1.2,"Dimensiuni care se ciocnesc: ruptura trage bucăți de realitate într-o spirală"],["🛰 Mini Mandelbrot",[[1.0,0.784,0.341],[0.18,0.525,0.671],[0.965,0.961,1.0]],[11,12],0.9,"Variantele fiecărei ființe se întrepătrund într-un vortex de destine"],["🎡 Newton cu cinci raze",[[1.0,0.31,0.847],[0.141,0.278,0.659],[1.0,0.969,0.839]],[6,2],1.5,"Toate destinele agitate într-o furtună sincronă"],["🫧 Cercurile lui Apollonius",[[0.263,0.91,0.69],[0.227,0.165,0.549],[1.0,1.0,1.0]],[11,8],0.9,"Rețea de noduri fractale: fiecare nod e reflexia unei alegeri"],["🐘 Valea elefanților",[[1.0,0.671,0.369],[0.482,0.247,0.627],[1.0,0.953,0.82]],[12,11],0.8,"Zorii: luminile realităților alternative se împletesc ca o țesătură infinită"],["🔺 Triunghiul Sierpinski",[[0.478,0.525,0.761],[0.043,0.027,0.086],[0.875,0.902,1.0]],[4,3],0.9,"Umbra Fragmentară: bucăți de întuneric care se desprind din rețea"],["➕ Fractalul Vicsek",[[0.455,0.839,0.82],[0.251,0.208,0.435],[0.969,0.984,0.882]],[7,4],0.8,"Realități suspendate, din umbrele cărora ia formă un uriaș vag, din fragmente de timp"],["🐇 Iepurele Douady",[[1.0,0.69,0.18],[0.639,0.098,0.357],[1.0,0.961,0.753]],[5,12],0.9,"Din nodul tăcut izbucnește flacăra care ridică toate conștiințele"],["🎯 Bazinele lui Newton",[[0.655,0.769,1.0],[0.239,0.122,0.427],[1.0,0.902,0.702]],[9,4],0.8,"Ecoul primordial: unda care cheamă toate coardele spre origine"],["⭐ Multibrot de gradul 5",[[0.604,0.843,1.0],[0.063,0.039,0.141],[1.0,0.973,0.878]],[10,12],0.7,"Golul tăcut al unui sector dispărut, din care crește o lumină slabă"],["🌐 Sfere din 4D",[[0.851,0.784,1.0],[0.169,0.298,0.494],[0.878,1.0,0.957]],[7,1],0.8,"Vălul Timpului: o siluetă care trece prin vârste și ipostaze"],["🪷 Julia cubică",[[0.784,1.0,0.945],[0.039,0.059,0.165],[1.0,1.0,1.0]],[10,12],0.45,"O fărâmă de lumină pură plutind în vidul de la marginea realității"],["💠 Multibrot de gradul 4",[[0.525,0.949,0.627],[0.231,0.184,0.388],[1.0,0.851,0.557]],[10,1],0.9,"Sfera de întuneric absolut a Entropiei, în ciclul dintre ordine și haos"],["❖ Celula 24 (4D)",[[1.0,0.945,0.839],[0.557,0.49,0.745],[1.0,1.0,1.0]],[12,16],0.6,"Nici lumină, nici întuneric: conștiința se dizolvă în lumină pură"],["🫧 Apollonius 3D",[[1.0,0.82,0.4],[0.357,0.118,0.588],[0.682,0.957,1.0]],[9,12],1.1,"Nexusul Existenței: sfera colosală care pulsează valuri de forță"],["🌀 Umbra din 5D",[[0.749,0.831,1.0],[0.149,0.192,0.373],[0.953,1.0,0.851]],[11,10],0.6,"Din lumina palidă din vid, o rețea leagă conștiințele fără să le dizolve"],["💎 Octaedrul fractal",[[0.992,0.992,0.992],[0.165,0.09,0.376],[0.498,0.961,0.816]],[12,10],0.9,"Originile Necreate: fiecare gând se manifestă pe loc, din potențialul nemanifestat"],["❋ Cvasicristal din 11D",[[1.0,0.824,0.498],[0.373,0.173,0.612],[0.557,0.941,1.0]],[13,11],1.0,"Simfonia: fiecare notă un univers, armonie și discordie pe fire nevăzute"],["🟥 Covorul Sierpinski",[[1.0,0.624,0.408],[0.165,0.616,0.561],[0.957,0.89,1.0]],[8,17],-0.8,"Mozaicul paradoxurilor: universuri unde timpul curge invers"],["🍀 Mandelbrot celtic",[[0.624,1.0,0.812],[0.2,0.255,0.561],[1.0,0.957,0.722]],[15,12],1.0,"Cercul existenței se închide în jurul Nodului Primordial și reîncepe"],["🌺 Bulbul de ordin 5",[[0.749,0.914,1.0],[0.29,0.184,0.561],[1.0,0.886,0.659]],[12,9],1.0,"O sferă de cristal care pulsează lumină caldă, ca un semnal de pulsar din centrul galaxiei"],["🌿 Feriga de lumină",[[1.0,0.957,0.761],[0.231,0.31,0.722],[1.0,1.0,1.0]],[12,2],0.6,"Infinitus, lumină pură: galaxii care dansează la marginea universului"]];
{const dupa={};for(const x of fx_T)dupa[x.n]=x;fx_T.length=0;fx_CARTE.forEach((c,i)=>{const x=dupa[c[0]];x.pal=c[1];x.ef=c[2];x.ritm=c[3];x.motiv=c[4];x.n=(i+1)+'. '+fx_CAPITOLE[i]+' · '+x.n;fx_T.push(x)})}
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
 const N=fx_T.length,adresa=/^#fractal=/.test(location.hash)?'':location.hash;let aratat=-1,mod=+(o.tip||store.get('ubq_fx_tip',0))|0;if(!(mod>=0&&mod<=N))mod=0;
 const sel=el('select',{},...['✨ Automat ('+N+' capitole)',...fx_T.map(x=>x.n)].map((n,i)=>el('option',{value:i,textContent:n}))),nume=el('strong'),motiv=el('div');motiv.style.cssText='width:100%;font-style:italic';sel.value=mod;sel.setAttribute('aria-label','Tipul de fractal');sel.style.maxWidth='100%';
 let auto=0,tAuto=0;const alege=i=>{mod=(i+N+1)%(N+1);sel.value=mod;store.set('ubq_fx_tip',mod);tAuto=0};sel.onchange=()=>alege(+sel.value);
 const bx=B('✕ Închide',()=>inchide());
 let rotire=store.get('ubq_fx_3d',1)?1:0,dx=0,dy=0,apas=null;const br=B('🧊 Rotire 3D: '+(rotire?'da':'nu'),()=>{rotire=1-rotire;dx=dy=0;store.set('ubq_fx_3d',rotire);br.textContent='🧊 Rotire 3D: '+(rotire?'da':'nu')});
 cv.style.touchAction='none';const punct=e=>e.touches?e.touches[0]:e,jos=e=>{const q=punct(e);apas=[q.clientX,q.clientY]},muta=e=>{if(!apas)return;const q=punct(e);dx+=(q.clientX-apas[0])*.008;dy+=(q.clientY-apas[1])*.008;apas=[q.clientX,q.clientY];if(e.cancelable)e.preventDefault()},sus=()=>{apas=null};
 cv.addEventListener('mousedown',jos);cv.addEventListener('mousemove',muta);cv.addEventListener('mouseup',sus);cv.addEventListener('mouseleave',sus);cv.addEventListener('touchstart',jos,{passive:true});cv.addEventListener('touchmove',muta,{passive:false});cv.addEventListener('touchend',sus);
 const matrice=(t,d3)=>{let a,b,c;if(d3){a=dy+(rotire?t*.09:.35);b=dx+(rotire?t*.13:.6);c=rotire?t*.05:0}else{a=Math.max(-.9,Math.min(.9,dy+(rotire?.55*Math.sin(t*.21):0)));b=Math.max(-.9,Math.min(.9,dx+(rotire?.55*Math.sin(t*.157):0)));c=rotire?t*.04:0}
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
  /* Ry(b)·Rx(a)·Rz(c), pe coloane */
  return[cb*cc+sb*sa*sc,ca*sc,-sb*cc+cb*sa*sc,-cb*sc+sb*sa*cc,ca*cc,sb*sc+cb*sa*cc,sb*ca,-sa,cb*ca]};

 const bar=el('div',{className:'bar'},bx,sel,B('◀ Fractal',()=>alege(mod-1)),B('Fractal ▶',()=>alege(mod+1)),br,o.next?B('⏭ Piesa',o.next):'',nume,nota,motiv);bar.style.cssText='position:absolute;left:8px;bottom:8px;right:8px;margin:0;color:#fff;text-shadow:0 0 4px #000;transition:opacity .6s';
 ov.append(cv,bar);
 /* câte un program pentru fiecare tip, compilat la prima folosire */
 const progs={},sh=(ty,s)=>{const x=gl.createShader(ty);gl.shaderSource(x,s);gl.compileShader(x);return x};
 let VS=null,buf=null;if(gl){VS=sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)}
 const program=i=>{if(progs[i]!==undefined)return progs[i];const T=fx_T[i],p=gl.createProgram(),F=sh(gl.FRAGMENT_SHADER,(T.d3?'#define D3\n':'')+fx_CAP+T.g+fx_SF);gl.attachShader(p,VS);gl.attachShader(p,F);gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){console.warn('fractal '+T.n+': '+gl.getShaderInfoLog(F));return progs[i]=null}
  const U={};for(const n of['r','c','f','l','t','z','k','o','M3','ef','A','B','C'])U[n]=gl.getUniformLocation(p,n);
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
  const i=mod?mod-1:auto,P=program(i);nume.textContent=mod?'':fx_T[i].n;if(aratat!==i){aratat=i;setHash('#fractal='+(i+1))}
  if(!P){if(!mod)auto=(auto+1)%N;return}
  const U=P.U;gl.useProgram(P.p);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.uniform2f(U.r,w,h);gl.uniform2fv(U.c,P.c);gl.uniform2fv(U.f,P.f);gl.uniform2fv(U.l,P.l);const T=fx_T[i],v=T.ritm;gl.uniform1f(U.t,t*v);gl.uniform1f(U.z,z*v);gl.uniform2fv(U.ef,T.ef);gl.uniform3fv(U.A,T.pal[0]);gl.uniform3fv(U.B,T.pal[1]);gl.uniform3fv(U.C,T.pal[2]);if(motiv.textContent!==T.motiv)motiv.textContent=T.motiv;gl.uniform1f(U.k,kick);gl.uniform1f(U.o,hue);gl.uniformMatrix3fv(U.M3,false,matrice(t*v,T.d3&&!T.tun));gl.drawArrays(gl.TRIANGLES,0,3)};
 let ascunde=0;const arata=()=>{bar.style.opacity=1;clearTimeout(ascunde);ascunde=setTimeout(()=>{if(!bar.contains(document.activeElement))bar.style.opacity=0},4000)};
 const tasta=e=>{arata();if(document.activeElement!==sel&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();alege(mod+(e.key==='ArrowUp'?1:-1))}if(e.key==='Escape'||e.keyCode===10009||e.keyCode===461){e.preventDefault();e.stopPropagation();inchide()}};
 const fs=()=>{if(!document.fullscreenElement&&intrat)inchide()};let intrat=false;
 const inchide=()=>{fx_inchide=null;if(/^#fractal=/.test(location.hash))setHash(adresa);cancelAnimationFrame(raf);clearTimeout(ascunde);document.removeEventListener('keydown',tasta,true);document.removeEventListener('fullscreenchange',fs);
  if(sursa)sursa.n.disconnect();if(document.fullscreenElement===ov)document.exitFullscreen();ov.remove();const l=gl&&gl.getExtension('WEBGL_lose_context');l&&l.loseContext()};
 fx_inchide=inchide;ov.onpointermove=ov.onclick=arata;document.addEventListener('keydown',tasta,true);
 (document.fullscreenElement||document.body).append(ov);
 if(ov.requestFullscreen&&!document.fullscreenElement){const p=ov.requestFullscreen();if(p&&p.then)p.then(()=>{intrat=true;document.addEventListener('fullscreenchange',fs)}).catch(()=>{})}
 bx.focus();arata();raf=requestAnimationFrame(desen);return inchide}
