import {showcase} from './showcase.js'
import {initPolish} from './polish.js'
export function home(products,add){
 const $=s=>document.querySelector(s)
 document.body.classList.add('home')
 $('#main').innerHTML=`
 <div class="scroll-progress" aria-hidden="true"><span></span></div>
 <section id="story"><div class="wrap story">
  <figure><img data-src="/venue/chef.webp" alt="A cook opening a handi in the kitchen"></figure>
  <div><div class="eyebrow">Our story</div><h2>Born in Kozhikode.<br><em>Made to share.</em></h2>
  <p>Our first guests shared a table by the window and a pot of Malabar biriyani.</p><p>We still seal each batch with dough and let the rice take in the spices. When the lid comes off, it’s time to eat.</p>
  <a class="line" href="#kitchen">Lift the lid　↓</a></div></div>
 </section>
 <section id="kitchen" class="show" aria-label="Signature dishes and café"></section>
 <section id="menu" class="wrap"><div class="eyebrow">The menu</div><h2>Ten favourites.<br><em>Pick yours.</em></h2><div id="catalog"></div></section>
 <section id="order" class="wrap"><div class="eyebrow">Your order</div><h2>On your <em>tray</em></h2><div id="tray"></div></section>
 <section id="gallery" class="wrap"><div class="eyebrow">Gallery</div><h2>Inside <em>Demo</em></h2>
 <div class="gallery">${[['table','The window table','Noon · Window'],['chef','A slow morning in the kitchen','Morning · Kitchen'],['coffee','The afternoon pour','Evening · Coffee']].map(([file,title,mood])=>`<figure><img loading="lazy" alt="${title}" src="/venue/${file}.webp"><figcaption><span>${mood}</span><b>${title}</b></figcaption></figure>`).join('')}</div><div class="gal-dots" aria-hidden="true"></div></section>
 <section id="visit" class="wrap"><div><div class="eyebrow">Visit</div><h2>Your table<br><em>is waiting.</em></h2><p>Open daily · 11 AM – 10 PM<br>Dine in, takeaway &amp; delivery</p><a class="primary" href="/menu">View menu ↗</a>
 <p class="fine">Fictional location · 1 Sample Lane, Kozhikode</p></div>
 <form id="plan"><h3>Plan a visit</h3><p class="fine">Demo only. No table will be booked.</p>
 <div class="plan-field"><span class="plan-lbl">Guests</span><div class="plan-stepper"><button type="button" data-g="-1" aria-label="Fewer guests">−</button><b>2</b><button type="button" data-g="1" aria-label="More guests">+</button></div><input type="hidden" name="guests" value="2"></div>
 <div class="plan-field"><span class="plan-lbl">Time</span><div class="plan-pills time-pills">${['12:30 PM','1:00 PM','6:30 PM','7:30 PM','8:00 PM','9:00 PM'].map((t,i)=>`<button type="button" data-time="${t}" aria-pressed="${i===0}">${t}</button>`).join('')}</div><input type="hidden" name="time" value="12:30 PM"></div>
 <div class="plan-field"><span class="plan-lbl">Seat preference</span><div class="plan-pills seat-pills">${['Window','Garden','Dining room'].map((s,i)=>`<button type="button" data-seat="${s}" aria-pressed="${i===0}">${s}</button>`).join('')}</div><input type="hidden" name="seat" value="Window"></div>
 <button class="primary">Preview table →</button><output aria-live="polite"></output></form></section>
 <footer class="site-footer"><div class="ft-top"><div class="ft-brand"><strong>DEMO</strong><span>Kozhikode · Open daily 11 AM – 10 PM</span></div><nav aria-label="Footer navigation"><a href="#story">Story</a><a href="#kitchen">Kitchen</a><a href="#menu">Menu</a><a href="#gallery">Gallery</a><a href="#visit">Visit</a></nav><button type="button" class="to-top" aria-label="Back to top">Top ↑</button></div><p class="ft-fine">Private Demo · Fictional restaurant, AI-generated imagery and test orders only.</p></footer>`
 for(const a of document.querySelectorAll('#mast a[href="/menu"]'))a.href='#menu'
 const plan=$('#plan')
 plan.onsubmit=e=>{
  e.preventDefault()
  const {guests,time,seat}=Object.fromEntries(new FormData(plan))
  const out=$('#plan output')
  out.innerHTML=`<div class="ticket"><div class="tk-head"><span>TABLE PREVIEW</span><b>DEMO · KOZHIKODE</b></div><div class="tk-body"><div><small>Seat</small><strong>${seat}</strong></div><div><small>Guests</small><strong>${guests}</strong></div><div><small>Time</small><strong>${time}</strong></div></div><p class="tk-note">Preview only · No booking was made</p></div>`
  out.classList.add('confirmed')
 }
 $('.to-top').onclick=()=>scrollTo({top:0,behavior:'smooth'})
 plan.onchange=()=>{$('output').textContent=''}
 const chef=$('#story img')
 const lazy=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   if(target===chef)chef.src=chef.dataset.src
   else target.style.setProperty('--room-image','url(/venue/arrival.webp)')
   lazy.unobserve(target)
  }
 },{rootMargin:'450px'})
 lazy.observe(chef);lazy.observe($('#visit'))
 const stage=showcase($('#kitchen'),[...products.slice(0,3),...products.slice(5,7)],add,false,products.at(-1))
 $('#kitchen').insertAdjacentHTML('beforeend','<section id="cafe" aria-label="Café"></section>')
 const polish=initPolish()
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const isPhone=()=>matchMedia('(max-width: 820px), (pointer: coarse)').matches
 let still=media.matches||localStorage.demoStill==='yes'||!!navigator.connection?.saveData
 let stop,version=0
 function setMotion(){
  const v=++version
  stop?.();stop=null
  // Skip heavy full-screen WebGL2 room on phones to keep 60/120 FPS on iOS & Android.
  if(!still&&!isPhone())import('./venue.js').then(({venue})=>{
   if(version!==v||!$('#story'))return
   stop=venue(()=>{still=true;setMotion()})
  }).catch(()=>{if(v===version){still=true;setMotion()}})
  document.body.classList.toggle('still',still)
  stage.setMode(still?'still':'live')
 }
 media.onchange=()=>{still=media.matches;setMotion()}
 setMotion()
 function jump(){
  if((still||isPhone())&&['#kitchen','#cafe'].includes(location.hash))stage.choose(location.hash==='#cafe'?3:0)
 }
 jump()
 window.addEventListener('hashchange',jump)
 const sections=[...document.querySelectorAll('main section')]
 const bar=$('.scroll-progress span')
 let lastSection
 function update(){
  if(location.pathname!=='/')return
  const maxScroll=Math.max(1,document.documentElement.scrollHeight-innerHeight)
  if(bar)bar.style.transform=`scaleX(${Math.min(1,Math.max(0,scrollY/maxScroll)).toFixed(4)})`
  const section=sections.filter(el=>el.getBoundingClientRect().top<innerHeight*.38).at(-1)
  const top=sections.findLast(el=>el.getBoundingClientRect().top<=38)
  const over=!['menu','order'].includes(top?.id)
  $('#mast').classList.toggle('over',over)
  if(!section||section===lastSection)return
  lastSection=section
  $('#mast').dataset.chapter=section.id
  polish.setDot(section.id)
  if(section.id==='order')$('.openbag').setAttribute('aria-current','location')
  else $('.openbag').removeAttribute('aria-current')
  const display={story:'Story',kitchen:'Kitchen',cafe:'Café',menu:'Menu',gallery:'Gallery',visit:'Visit'}
  $('#more').textContent='☰　'+(display[section.id]||'More')
  document.querySelectorAll('header a').forEach(a=>{
   if(a.hash==='#'+section?.id)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  })
 }
 let scrollPending=false
 function scheduleUpdate(){
  if(scrollPending)return
  scrollPending=true
  requestAnimationFrame(()=>{scrollPending=false;update()})
 }
 window.addEventListener('scroll',scheduleUpdate,{passive:true});update()
 window.addEventListener('leavehome',()=>{polish.destroy();window.removeEventListener("hashchange",jump);version++;lazy.disconnect();stop?.();window.removeEventListener('scroll',scheduleUpdate);media.onchange=null;document.body.classList.remove('moving')},{once:true})
 return ()=>{stage.refresh()}
}
