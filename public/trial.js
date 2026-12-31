import {catalogue,money} from './products.js'
import {showcase} from './showcase.js'
const $=s=>document.querySelector(s), bag=[]
const trial=showcase($('#kitchen'),catalogue.slice(0,3),(p,qty,raita)=>{
 bag.push(raita?{...p,name:p.name+' + Raita',price:p.price+catalogue.at(-1).price}:p)
 $('#bag').textContent='Bag · '+bag.length
 $('#note').textContent=p.name+' added'
},true,catalogue.at(-1))
$('#bag').onclick=()=>{
 $('#rows').innerHTML=bag.map(p=>'<p>'+p.name+' · '+money(p.price)+'</p>').join('')||'Your bag is empty.'
 $('dialog').showModal()
}
$('#close').onclick=()=>$('dialog').close()
for(const btn of document.querySelectorAll('[data-mode]'))btn.onclick=()=>trial.setMode(btn.dataset.mode)
trial.setMode(matchMedia('(prefers-reduced-motion: reduce)').matches?'still':new URLSearchParams(location.search).get('mode')||'live')

