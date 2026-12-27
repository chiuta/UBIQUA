/* SPDX-License-Identifier: Apache-2.0
   Ecoul Stringurilor: playlisturile publice de pe Suno ale autorului, redate prin playerul oficial Suno. */
const ecoul_PROFIL='https://suno.com/@echo_of_the_strings';
function mod_ecoul(){start();
 const box=el('div',{},P('se încarcă…'));panel('🎼 Ecoul Stringurilor',box);
 const load=async()=>{let l;
  for(const u of['date/suno.json','https://ubiqua.fediverse.ro/date/suno.json'])try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(r.ok){l=await r.json();break}}catch(e){}
  if(!l||!l.length){box.replaceChildren(P('Lista nu s-a putut încărca.'),B('↻ Încearcă din nou',load),el('a',{className:'btn',textContent:'🌐 Deschide pe Suno',href:ecoul_PROFIL,target:'_blank',rel:'noopener noreferrer'}));return}
  let list=l[0],cur=-1;
  const sel=el('select',{}),player=el('div'),now=el('p',{role:'status'}),songs=el('ol');sel.setAttribute('aria-label','Playlist');
  l.forEach((p,i)=>sel.append(el('option',{value:i,textContent:p.n+' ('+p.songs.length+')'})));
  const play=i=>{const n=list.songs.length;cur=(i%n+n)%n;const s=list.songs[cur];
   const a=document.getElementById('au');if(a&&!a.paused)a.pause();
   const f=el('iframe',{src:'https://suno.com/embed/'+encodeURIComponent(s[0]),title:s[1],allow:'autoplay; encrypted-media; fullscreen'});f.style.cssText='width:100%;height:240px;border:0;border-radius:10px';
   player.replaceChildren(f);now.textContent=(cur+1)+'/'+n+' · '+s[1];
   [...songs.querySelectorAll('button')].forEach((b,k)=>b.setAttribute('aria-pressed',k===cur))};
  const draw=()=>{cur=-1;player.replaceChildren();now.textContent='';
   songs.replaceChildren(...list.songs.map((s,i)=>{const b=B(s[1]+(s[2]?' · '+Math.floor(s[2]/60)+':'+('0'+s[2]%60).slice(-2):''),()=>play(i));b.style.cssText='width:100%;text-align:left;margin:2px 0';return el('li',{},b)}))};
  sel.onchange=()=>{list=l[sel.value];draw()};
  box.replaceChildren(P('Muzica mea, compusă cu ajutorul AI. Alege un playlist și o piesă; redarea are loc în playerul Suno.'),el('div',{className:'bar'},sel),
   el('div',{className:'bar'},B('⏮ Anterioara',()=>play(cur<0?0:cur-1)),B('⏭ Următoarea',()=>play(cur+1))),now,player,songs,
   el('a',{className:'btn',textContent:'🌐 Profilul pe Suno',href:ecoul_PROFIL,target:'_blank',rel:'noopener noreferrer'}));
  draw()};
 load()}
