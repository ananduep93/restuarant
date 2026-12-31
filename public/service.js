import {$,api,esc,nextStatus,openPanel,sheet,notify} from './shared.js'
import {money} from './products.js'
export async function service(path){
 document.body.classList.add('service')
 $('#mast').innerHTML='<a href="/" class="logo"><img src="/sun.svg" alt="" width="38">Demo</a><a href="/menu" class="line">Menu ↗</a>'
 $('#main').innerHTML='<section class="wrap" id="desk"></section>'
 if(path==='/order')return tracking()
 return staff()
}
async function tracking(){
 const root=$('#desk')
 let token=location.hash.slice(1)
 history.replaceState({},'','/order')
 root.innerHTML=`<div class="card receipt"><div class="eyebrow">Private test order</div><div id="result" aria-live="polite">Checking your order…</div>
 <p id="connection"></p><button id="copy" hidden class="line">Copy private link</button> <a href="/menu" class="line">Back to menu</a>
 <p class="fine">Simulation only. No money, messages or delivery. Links expire after 24 hours.</p></div>`
 let expected,working=false,done=false
 const refresh=async()=>{
  if(done||working||document.hidden)return
  working=true
  try{
   const t=token&&!expected?await api('exchange',{token}):await api('status')
   if(expected&&expected!==t.ref){
    done=true;$('#connection').textContent='Another receipt was opened. Reopen your private link.';return
   }
   expected=t.ref
   const steps=['Received','Accepted','Preparing','Ready',...t.service==='Delivery'?['Out for delivery']:[],'Completed']
   const html=`<h1>${t.ref}</h1><p>${t.service} · ${money(t.total)}</p><h2>${esc(t.status)}</h2>
    ${t.reason?'<p>'+esc(t.reason)+'</p>':'<ol>'+steps.map((s,i)=>'<li class="'+(i<=steps.indexOf(t.status)?'reached':'')+'">'+s+'</li>').join('')+'</ol>'}`
   if($('#result').innerHTML!==html)$('#result').innerHTML=html
   done=!nextStatus(t.status,t.service)
   $('#connection').textContent=done?'Order closed':'● Live updates'
   $('#copy').hidden=!token
   $('#copy').onclick=async()=>{
    const link=location.origin+'/order#'+token
    try{await navigator.clipboard.writeText(link);notify('Private link copied')}catch{openPanel('<h2 id="sheet-title">Private link</h2><input readonly value="'+esc(link)+'">')}
   }
  }catch(e){
   if(e.status===404||e.status===400){$('#result').textContent='Invalid or expired private link.';done=true}
   $('#connection').textContent=done?'':'Offline. Trying again…'
  }finally{working=false}
 }
 await refresh();setInterval(refresh,2000);document.addEventListener('visibilitychange',refresh)
}
function staff(){
 let state,busy=false,sound,online=false
 const root=$('#desk')
 function login(){
  state=null
  if(sound){sound.close();sound=null}
  root.innerHTML=`<form class="card receipt" id="login"><div class="eyebrow">Private demo</div><h2>Staff sign in</h2>
  <label>Role<select name="role" autocomplete="username"><option value="kitchen">Kitchen</option><option value="owner">Owner</option></select></label>
  <label>Password<input name="password" type="password" autocomplete="current-password" required maxlength="100"></label>
  <p id="error" role="alert"></p><button class="primary full">Sign in</button></form>`
  $('#login').onsubmit=async e=>{
   e.preventDefault()
   try{await api('login',Object.fromEntries(new FormData(e.target)));await refresh()}
   catch(err){$('#error').textContent=err.message}
  }
 }
 function bell(){
  if(!sound)return
  const tone=sound.createOscillator(),gain=sound.createGain()
  tone.connect(gain);gain.connect(sound.destination);tone.frequency.value=780
  gain.gain.setValueAtTime(.12,sound.currentTime);gain.gain.exponentialRampToValueAtTime(.001,sound.currentTime+.38)
  tone.start();tone.stop(sound.currentTime+.4)
 }
 function setup(s){
  root.innerHTML=`<div class="eyebrow">${s.role} · private demo</div><h2>Test orders</h2>
   <div class="staffbar"><span id="online"></span><button id="audio">Enable sound</button><button id="refresh">Refresh</button><button id="logout">Sign out</button></div>
   <p id="daily"></p><div role="status" id="new"></div>
   <div id="queue"></div><div id="management"></div>`
  $('#audio').onclick=async()=>{
   if(sound){await sound.close();sound=null;$('#audio').textContent='Enable sound'}
   else{try{sound=new AudioContext();await sound.resume();bell();$('#audio').textContent='Mute sound'}catch{notify('Audio unavailable. Visual alerts remain on.')}}
  }
  $('#logout').onclick=async()=>{try{await api('logout');location.replace('/staff/login')}catch{notify('Still signed in. Retry sign out.')}}
  $('#refresh').onclick=refresh
 }
 async function action(route,body){
  try{await api(route,body);sheet.close();await refresh()}
  catch(e){if(sheet.open)$('#reasonError').textContent=e.message;else notify(e.message);await refresh()}
 }
 function render(s){
  if(!state)setup(s)
  if(state&&s.tickets.some(t=>!state.tickets.some(prev=>prev.id===t.id))){
   $('#new').textContent='New ticket · '+s.tickets[0].ref;bell()
  }
  $('#daily').textContent='Today · '+s.count+' test order'+(s.count===1?'':'s')+' · '+money(s.value)+' completed value'
  if(!state||JSON.stringify(s.tickets)!==JSON.stringify(state.tickets)){
   $('#queue').innerHTML=s.tickets.map(t=>{
    const next=nextStatus(t.status,t.service)
    const button=(label,status,style='')=>`<button class="${style}" data-state="${status}">${label}</button>`
    return `<article class="card" data-ticket="${t.id}"><div class="total"><h3>${t.ref}</h3><b>${t.status}</b></div>
    <p>${t.name} · ${t.service} · ${t.service==='Dine-in'?'Table ':''}${esc(t.choice)}</p>
    ${t.lines.map(l=>`<p>${l.qty} × ${esc(l.name)} ${l.extra?'+ raita':''}<small>${esc(l.note)}</small></p>`).join('')}
    <b>${money(t.total)}</b><p>${esc(t.reason)}</p>
    ${next?button(next==='Accepted'?'Accept':'Mark '+next,next,'primary')+(t.status==='Received'?button('Reject','Rejected'):'')+button('Cancel','Cancelled'):''}</article>`
   }).join('')||'<p>Waiting for a test order.</p>'
   $('#queue').onclick=e=>{
    const status=e.target.dataset.state
    if(!status)return
    const {id,version}=s.tickets.find(t=>t.id===Number(e.target.closest('article').dataset.ticket))
    if(['Rejected','Cancelled'].includes(status)){
     openPanel(`<form id="reason"><h2 id="sheet-title">${status==='Rejected'?'Reject':'Cancel'} order</h2><label>Reason shown to guest<input name="reason" required maxlength="120"></label><p id="reasonError" role="alert"></p><button class="primary">Confirm</button></form>`)
     $('#reason').onsubmit=ev=>{ev.preventDefault();action('transition',{id,status,version,reason:ev.target.elements.reason.value.trim()})}
    }else action('transition',{id,status,version})
   }
  }
  const m=s.menu
  if(m&&m.revision!==state?.menu?.revision){
   $('#management').innerHTML=`<details><summary>Test tables & QR codes</summary>
    <p>These links work on this computer only. A separate phone would open its own loopback address.</p>
    <div class="codes">${Object.entries(m.codes).map(([code,num])=>`<a target="_blank" rel="noopener" href="/t/${code}"><img width="140" height="140" alt="Test QR for table ${num}" src="/qr/${code}.svg">Open table ${num} ↗</a>`).join('')}</div>
    </details><h2>Service & menu</h2><button id="pause" class="primary">${m.paused?'Resume':'Pause'} ordering</button>
    ${m.products.map(p=>`<form data-id="${p.id}"><b>${p.name}</b><label>₹ <input type="number" min="1" max="10000" step="0.01" value="${p.price/100}" required name="price"></label><label><input name="sold" type="checkbox" ${p.available?'':'checked'}> Sold out</label><button>Save</button></form>`).join('')}`
   $('#pause').onclick=()=>action('manage',{paused:!m.paused,revision:m.revision})
   $('#management').onsubmit=e=>{
    e.preventDefault();const f=e.target
    action('manage',{id:f.dataset.id,price:Math.round(f.elements.price.valueAsNumber*100),available:!f.elements.sold.checked,revision:m.revision})
   }
  }
  state=s
 }
 async function refresh(){
  if(busy)return
  busy=true
  try{
   const s=await api('staff')
   if(state&&state.role!==s.role){location.reload();return}
   render(s);online=true
  }catch(err){
   online=false
   if(err.status===401){sheet.close();login()}
   else if(!state)root.innerHTML='<p>Offline. <a href="/staff">Retry sign in</a></p>'
  }finally{
   busy=false
   if($('#online'))$('#online').textContent=online?'● Live':'Offline · queue may be stale'
  }
 }
 refresh();setInterval(()=>{if(state)refresh()},1200)
}
