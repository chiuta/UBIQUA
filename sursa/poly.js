/* completări pentru browsere vechi de televizor (Samsung Tizen 2018–2022) */
(function(){'use strict';var W=window,def=function(o,n,f){if(!o[n])Object.defineProperty(o,n,{value:f,configurable:true,writable:true})};
if(!W.globalThis)W.globalThis=W;
/* \p{…} există abia din Chrome 64: altfel folosim intervalele generate (vezi poly_names.js) */
var U=W.UBQ_U={L:'\\p{L}',N:'\\p{N}',M:'\\p{M}'};try{new RegExp('['+U.L+U.N+U.M+']','u')}catch(e){U.L=W.UBQ_UC.L;U.N=W.UBQ_UC.N;U.M=W.UBQ_UC.M}
W.RX_L=new RegExp('['+U.L+']','gu');W.RX_NL=new RegExp('[^'+U.L+']+','u');W.RX_M=new RegExp('['+U.M+']','gu');W.RX_W=new RegExp('['+U.L+U.N+']','u');
W.RX_NW=new RegExp('[^'+U.L+U.N+']','gu');W.RX_NWS=new RegExp('[^'+U.L+U.N+']+','gu');W.RX_NWSP=new RegExp('[^'+U.L+U.N+' ]','gu');W.RX_NFN=new RegExp('[^'+U.L+U.N+' ._-]','gu');
/* Intl.DisplayNames există abia din Chrome 81 (Samsung 2022, LG 2022): fără el aplicația nu pornea deloc pe televizoarele mai vechi */
if(W.Intl&&!W.Intl.DisplayNames){var tbl={},parse=function(s){var o={};String(s||'').split('|').forEach(function(p){var i=p.indexOf(':');if(i>0)o[p.slice(0,i)]=p.slice(i+1)});return o};
 W.Intl.DisplayNames=function(locales,opt){var first=String([].concat(locales||'en')[0]||'en'),loc=/^ro\b/i.test(first)?'ro':'en',type=opt&&opt.type==='language'?'language':'region',none=!!opt&&opt.fallback==='none',key=loc+type,t=tbl[key]||(tbl[key]=parse(W.UBQ_NAMES[loc][type]));
  this.of=function(c){c=String(c);var k=type==='region'?c.toUpperCase():c.toLowerCase().split('-')[0];return Object.prototype.hasOwnProperty.call(t,k)?t[k]:none?undefined:c}}}
def(W,'queueMicrotask',function(f){Promise.resolve().then(f)});
/* --- LG webOS 4 (Chrome 53) și Samsung 2018–2021: funcții de pagină care lipsesc --- */
def(Object,'values',function(o){return Object.keys(o).map(function(k){return o[k]})});
/* folosită de codul coborât pentru {...obiect} */
def(Object,'getOwnPropertyDescriptors',function(o){var r={};Object.getOwnPropertyNames(o).concat(Object.getOwnPropertySymbols?Object.getOwnPropertySymbols(o):[]).forEach(function(k){var d=Object.getOwnPropertyDescriptor(o,k);if(d)r[k]=d});return r});
def(Object,'entries',function(o){return Object.keys(o).map(function(k){return[k,o[k]]})});
var pad=function(s,n,f,start){s=String(s);n=n>>0;f=f===undefined?' ':String(f);if(s.length>=n||!f)return s;var k=n-s.length,a='';while(a.length<k)a+=f;a=a.slice(0,k);return start?a+s:s+a};
def(String.prototype,'padStart',function(n,f){return pad(this,n,f,true)});def(String.prototype,'padEnd',function(n,f){return pad(this,n,f,false)});
def(Promise.prototype,'finally',function(f){var P=this.constructor||Promise;if(typeof f!=='function')return this.then(f,f);return this.then(function(v){return P.resolve(f()).then(function(){return v})},function(e){return P.resolve(f()).then(function(){throw e})})});
var kids=function(a){var f=document.createDocumentFragment();for(var i=0;i<a.length;i++)f.appendChild(a[i] instanceof Node?a[i]:document.createTextNode(String(a[i])));return f};
[Element,Document,DocumentFragment].forEach(function(C){def(C.prototype,'append',function(){this.appendChild(kids(arguments))});def(C.prototype,'prepend',function(){this.insertBefore(kids(arguments),this.firstChild)})});
[Element,CharacterData].forEach(function(C){def(C.prototype,'before',function(){var p=this.parentNode;if(p)p.insertBefore(kids(arguments),this)});def(C.prototype,'after',function(){var p=this.parentNode;if(p)p.insertBefore(kids(arguments),this.nextSibling)});def(C.prototype,'replaceWith',function(){var p=this.parentNode;if(p)p.replaceChild(kids(arguments),this)})});
if(!('isConnected' in Node.prototype))Object.defineProperty(Node.prototype,'isConnected',{configurable:true,get:function(){var d=this.ownerDocument;return!d||d.documentElement===this||d.documentElement.contains(this)}});
if(W.Blob)['text','arrayBuffer'].forEach(function(n){def(Blob.prototype,n,function(){var b=this;return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(r.error)};if(n==='text')r.readAsText(b);else r.readAsArrayBuffer(b)})})});
/* {once:true} există din Chrome 55 */
(function(){var has=false,n=function(){};try{addEventListener('ubq-once',n,{get once(){has=true;return false}});removeEventListener('ubq-once',n)}catch(e){}
 if(!has&&W.EventTarget){var add=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,o){if(o&&typeof o==='object'&&o.once&&typeof f==='function'){var self=this,c=!!o.capture,w=function(e){self.removeEventListener(t,w,c);return f.call(this,e)};return add.call(this,t,w,o)}return add.call(this,t,f,o)}}})();
if(W.IntersectionObserverEntry&&!('isIntersecting' in IntersectionObserverEntry.prototype))Object.defineProperty(IntersectionObserverEntry.prototype,'isIntersecting',{configurable:true,get:function(){return this.intersectionRatio>0||this.intersectionRect.width*this.intersectionRect.height>0}});
/* ResizeObserver (Chrome 64): verificăm dimensiunile de două ori pe secundă, numai pentru elementele observate */
if(!W.ResizeObserver)W.ResizeObserver=function(cb){var list=[],timer=0,self=this,check=function(){var changed=[];list.forEach(function(x){var r=x.el.getBoundingClientRect(),s=r.width+'x'+r.height;if(s!==x.s){x.s=s;changed.push({target:x.el,contentRect:r})}});if(changed.length)cb(changed,self)};
 self.observe=function(el){list.push({el:el,s:''});if(!timer)timer=setInterval(check,500);setTimeout(check,0)};self.unobserve=function(el){list=list.filter(function(x){return x.el!==el});if(!list.length)self.disconnect()};self.disconnect=function(){list=[];clearInterval(timer);timer=0}};
['scrollTo','scrollBy'].forEach(function(n){var by=n==='scrollBy';def(Element.prototype,n,function(a,b){var x=a,y=b;if(a&&typeof a==='object'){x=a.left;y=a.top}if(x!==undefined)this.scrollLeft=by?this.scrollLeft+ +x:+x;if(y!==undefined)this.scrollTop=by?this.scrollTop+ +y:+y})});
/* scrollIntoView({block:'nearest'}) există din Chrome 61: altfel elementul cu focus sare mereu în capul ecranului (telecomandă) */
if(!('scrollBehavior' in document.documentElement.style)){var into=Element.prototype.scrollIntoView;
 var move=function(a,s,va,vs,mode){if(mode==='start')return a-va;if(mode==='end')return a+s-va-vs;if(mode==='center')return a+s/2-va-vs/2;var before=a<va,after=a+s>va+vs;if(before===after)return 0;return(before&&s<=vs)||(after&&s>vs)?a-va:a+s-va-vs};
 Element.prototype.scrollIntoView=function(o){if(!o||typeof o!=='object')return into.apply(this,arguments);var block=o.block||'start',inline=o.inline||'nearest',el=this,doc=document.scrollingElement||document.documentElement;
  for(var p=el.parentElement;p&&p!==document.body&&p!==doc;p=p.parentElement){var st=getComputedStyle(p);if(!/(auto|scroll|hidden)/.test(st.overflowX+st.overflowY)||(p.scrollHeight<=p.clientHeight&&p.scrollWidth<=p.clientWidth))continue;var r=el.getBoundingClientRect(),v=p.getBoundingClientRect();p.scrollTop+=move(r.top,r.height,v.top+p.clientTop,p.clientHeight,block);p.scrollLeft+=move(r.left,r.width,v.left+p.clientLeft,p.clientWidth,inline)}
  var q=el.getBoundingClientRect();W.scrollBy(move(q.left,q.width,0,document.documentElement.clientWidth,inline),move(q.top,q.height,0,W.innerHeight,block))}}
/* ecran complet fără prefix (Chrome 71) */
if(!Element.prototype.requestFullscreen&&Element.prototype.webkitRequestFullscreen){Element.prototype.requestFullscreen=function(){this.webkitRequestFullscreen();return Promise.resolve()};
 Object.defineProperty(document,'fullscreenElement',{configurable:true,get:function(){return document.webkitFullscreenElement||null}});Object.defineProperty(document,'fullscreenEnabled',{configurable:true,get:function(){return!!document.webkitFullscreenEnabled}});
 document.exitFullscreen=function(){document.webkitExitFullscreen();return Promise.resolve()};
 ['fullscreenchange','fullscreenerror'].forEach(function(t){document.addEventListener('webkit'+t,function(ev){var e=document.createEvent('Event');e.initEvent(t,true,false);(ev.target||document).dispatchEvent(e)},true)})}
var nodes=function(a){var f=document.createDocumentFragment();for(var i=0;i<a.length;i++)f.appendChild(a[i] instanceof Node?a[i]:document.createTextNode(String(a[i])));return f};
[Element,Document,DocumentFragment].forEach(function(C){def(C.prototype,'replaceChildren',function(){while(this.firstChild)this.removeChild(this.firstChild);this.appendChild(nodes(arguments))})});
def(Element.prototype,'toggleAttribute',function(n,on){var has=this.hasAttribute(n);if(on===undefined)on=!has;if(on&&!has)this.setAttribute(n,'');if(!on)this.removeAttribute(n);return on});
def(String.prototype,'replaceAll',function(a,b){if(a instanceof RegExp)return this.replace(a,b);var p=this.split(a);return typeof b==='function'?p.reduce(function(s,x){return s+b(a)+x}):p.join(b)});
def(String.prototype,'trimStart',String.prototype.trimLeft);def(String.prototype,'trimEnd',String.prototype.trimRight);
def(String.prototype,'matchAll',function(re){var r=new RegExp(re.source,re.flags),out=[],m;while((m=r.exec(this))){out.push(m);if(!m[0])r.lastIndex++}return out});
var at=function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]};def(Array.prototype,'at',at);def(String.prototype,'at',at);
def(Array.prototype,'flat',function(d){d=d===undefined?1:d;return this.reduce(function(o,x){return o.concat(Array.isArray(x)&&d>0?x.flat(d-1):x)},[])});
def(Array.prototype,'flatMap',function(f,t){return this.map(f,t).flat(1)});
def(Object,'fromEntries',function(l){var o={};Array.from(l).forEach(function(e){o[e[0]]=e[1]});return o});
def(Promise,'allSettled',function(l){return Promise.all(Array.from(l).map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(r){return{status:'rejected',reason:r}})}))});
def(Promise,'any',function(l){return new Promise(function(ok,no){var a=Array.from(l),n=a.length;if(!n)no(Error('any'));a.forEach(function(p){Promise.resolve(p).then(ok,function(e){if(!--n)no(e)})})})});
/* AbortController există din Chrome 66: fără el, secțiunile cu cereri anulabile se opreau cu eroare. Anularea respinge promisiunea fetch (nu poate tăia transferul din rețea). */
/* new URLSearchParams(obiect) merge abia din Chrome 61 */
if(W.URLSearchParams){var U=W.URLSearchParams,bun=false;try{bun=new U({a:'1'}).toString()==='a=1'}catch(e){}if(!bun){var US=function(i){if(i&&typeof i==='object'&&!(i instanceof U)&&!i.forEach){var p=new U();Object.keys(i).forEach(function(n){p.append(n,i[n])});return p}return i===undefined?new U():new U(i)};US.prototype=U.prototype;W.URLSearchParams=US}}
if(!W.AbortController){var abErr=function(){try{return new DOMException('Cerere anulată','AbortError')}catch(e){var x=new Error('Cerere anulată');x.name='AbortError';return x}};
 var Sg=function(){this.aborted=false;this.onabort=null;this._l=[]};
 Sg.prototype.addEventListener=function(t,f){if(t==='abort'&&this._l.indexOf(f)<0)this._l.push(f)};Sg.prototype.removeEventListener=function(t,f){var i=this._l.indexOf(f);if(t==='abort'&&i>=0)this._l.splice(i,1)};
 var AC=function(){this.signal=new Sg()};AC.poly=true;AC.prototype.abort=function(){var s=this.signal;if(s.aborted)return;s.aborted=true;var l=s._l.slice();s._l=[];if(s.onabort)s.onabort({type:'abort'});l.forEach(function(f){f({type:'abort'})})};
 W.AbortController=AC;W.AbortSignal=Sg;
 var nf=W.fetch;if(nf)W.fetch=function(u,o){var s=o&&o.signal;if(!s)return nf.apply(W,arguments);if(s.aborted)return Promise.reject(abErr());
  return new Promise(function(ok,no){var stop=function(){no(abErr())};s.addEventListener('abort',stop);var end=function(f,x){s.removeEventListener('abort',stop);f(x)},o2={};for(var k in o)if(k!=='signal')o2[k]=o[k];nf.call(W,u,o2).then(function(r){end(ok,r)},function(e){end(no,e)})})}}
if(!AbortSignal.timeout)AbortSignal.timeout=function(ms){var c=new AbortController();setTimeout(function(){c.abort()},ms);return c.signal};
})();
