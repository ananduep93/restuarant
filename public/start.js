import {$,sheet,panel,openPanel,notify,api} from './shared.js'
import {catalogue} from './products.js'
import {shop} from './shop.js'
const path=location.pathname
if('scrollRestoration' in history)history.scrollRestoration='manual'
if(!location.hash)scrollTo({top:0,behavior:'instant'})
const closeSheet=()=>{
 if(!sheet.open)return
 const animated=(sheet.classList.contains('bag-sheet')||sheet.classList.contains('builder-sheet')||(sheet.classList.contains('menu-sheet')&&matchMedia('(max-width: 820px)').matches))&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.classList.contains('still')
 if(animated){
  sheet.classList.add('menu-closing')
  setTimeout(()=>{sheet.classList.remove('menu-closing','menu-sheet','bag-sheet','builder-sheet');sheet.close()},220)
 }else{
  sheet.classList.remove('menu-closing','menu-sheet','bag-sheet','builder-sheet')
  sheet.close()
 }
}
$('.close').onclick=closeSheet
sheet.addEventListener('cancel',e=>{
 if(sheet.classList.contains('bag-sheet')||sheet.classList.contains('builder-sheet')||(sheet.classList.contains('menu-sheet')&&matchMedia('(max-width: 820px)').matches)){e.preventDefault();closeSheet()}
})
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()})
sheet.addEventListener('close',()=>sheet.classList.remove('menu-sheet','bag-sheet','builder-sheet','menu-closing'))
$('#more').onclick=()=>{
 sheet.classList.add('menu-sheet')
 openPanel('<div class="sheet-grip" aria-hidden="true"></div><h2 id="sheet-title">Explore</h2><nav>'+$('#mast nav').innerHTML+'</nav>')
 panel.querySelector('nav').querySelectorAll('a').forEach((a,i)=>a.style.setProperty('--nav-i',i))
 panel.querySelector('nav').onclick=closeSheet
}
window.onpopstate=()=>{if(location.pathname!==path||$('#checkout')&&path!=='/checkout')location.reload()}
async function init(){
 const menu={products:catalogue,open:true,paused:false,tables:['1','2','3'],revision:1}
 let connected=false
 if(!document.documentElement.hasAttribute('data-preview'))try{
  Object.assign(menu,await api('menu'));connected=true
 }catch{}
 if(path.startsWith('/staff')||path==='/order'){
  const {service}=await import('./service.js')
  return service(path)
 }
 let store,update
 if(path==='/'){
  const {home}=await import('./home.js')
  update=home(menu.products,(...args)=>store.add(...args))
 }else if(path==='/checkout')$('#main').innerHTML='<section id="checkout" class="wrap"></section>'
 else $('#main').innerHTML='<section class="wrap"><a class="line" href="/">← Demo</a><h1>Our <em>menu</em></h1><div id="catalog"></div></section>'
 store=shop(menu,connected)
 if(path.startsWith('/t/')){
  delete sessionStorage.table
  const table=menu.codes?.[path.slice(3)]
  if(typeof table==='string'){
   openPanel('<h2 id="sheet-title">Table '+table+'</h2><p>Demo · Kozhikode · Test table</p><button class="primary" id="confirm">Confirm table</button>')
   $('#confirm').onclick=()=>{sessionStorage.table=table;location.replace('/menu')}
  }else notify('Table unavailable. Browsing the public menu.')
 }
 if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
 if(connected)setInterval(async()=>{
  if(document.hidden||$('#checkout'))return
  try{
   const fresh=await api('menu')
   if(fresh.revision!==menu.revision){
    fresh.products.forEach((p,i)=>Object.assign(menu.products[i],p))
    menu.revision=fresh.revision;menu.paused=fresh.paused;menu.open=fresh.open
    update?.();store.redraw()
    if(sheet.open)sheet.close()
    notify('Menu updated. Check your selections.')
   }
  }catch{}
 },4000)
}
init().catch(()=>notify('Could not load Demo. Please reload.'))
