export const catalogue=[
 ['malabar-chicken-biriyani','Malabar Chicken',229,'Biriyani',false,'Jeerakasala rice, slow-roasted chicken, golden cashews and crisp shallots.'],
 ['mutton-dum-biriyani','Mutton Dum',319,'Biriyani',false,'Slow-braised mutton layered with fragrant rice, fried onions and mint.'],
 ['prawn-biriyani','Prawn',289,'Biriyani',false,'Coastal prawns seared in red masala, tucked into saffron-streaked rice.'],
 ['chicken-65','Chicken 65',179,'Small plates',false,'Crisp chicken, fried curry leaves, green chilli and a squeeze of lime.'],
 ['paneer-pepper-fry','Paneer Pepper Fry',159,'Small plates',true,'Golden paneer, shallots and coarsely crushed black pepper.'],
 ['iced-latte','Iced Latte',149,'Café',true,'Fresh espresso poured over chilled milk and ice.'],
 ['cold-mocha','Cold Mocha',179,'Café',true,'Espresso, dark chocolate and cold milk, finished with cocoa.'],
 ['filter-coffee','Filter Coffee',79,'Café',true,'Strong South Indian coffee, pulled frothy and served in brass.'],
 ['caramel-custard','Caramel Custard',99,'Desserts',false,'Silky baked custard with a bittersweet amber caramel.'],
 ['brownie','Brownie',119,'Desserts',false,'A crackled top, a soft centre and pockets of dark chocolate.'],
 ['raita','Raita',20,'Extra',true,'Cool yoghurt, cucumber and red onion.']
].map(([id,title,rupees,group,veg,description])=>({id,title,name:title+(group==='Biriyani'?' Biriyani':''),price:rupees*100,group,veg,description,available:true}))
export const money=p=>'₹'+(p/100).toLocaleString('en-IN',{maximumFractionDigits:2})
export const photo=(p,size='thumbnails')=>'/food/'+size+'/'+p.id+'.webp'

export const portions=[
  {id:'half',label:'Half',serves:'Serves 1 (light)',mult:.75},
  {id:'regular',label:'Regular',serves:'Serves 1–2',mult:1},
  {id:'family',label:'Family Pot',serves:'Serves 3–4',mult:1.8}
 ]
export function extrasFor(p,products){
 const lookup=id=>products.find(item=>item.id===id)
 const extra=lookup('raita')
 const addonCatalog=[
  {id:'pappadam',tab:'Sides',name:'Pappadam',price:2000,img:'/addons/pappadam.jpg',orbit:true},
  {id:'masala-egg',tab:'Sides',name:'Masala Egg',price:2500,img:'/addons/masala-egg.jpg',orbit:true},
  {id:'pickle',tab:'Sides',name:'Date Pickle',price:1500,img:'/addons/pickle.jpg',orbit:true},
  {id:'raita',tab:'Sides',name:'Raita',price:extra.price,img:photo(extra),isRaita:true},
  {id:'salna',tab:'Sauces',name:'Salna Gravy',price:3000,img:'/addons/salna.jpg',orbit:true},
  {id:'mint-lime',tab:'Drinks',name:'Mint Lime Cooler',price:8900,img:'/addons/mint-lime.jpg'},
  {id:'iced-latte',tab:'Drinks',name:'Iced Latte',price:lookup('iced-latte').price,img:photo(lookup('iced-latte'))},
  {id:'cold-mocha',tab:'Drinks',name:'Cold Mocha',price:lookup('cold-mocha').price,img:photo(lookup('cold-mocha'))}
 ]
 const pair=id=>{
  const item=lookup(id)
  return {id,name:item.name,price:item.price,img:photo(item)}
 }
 const choices={
  Biriyani:addonCatalog,
  'Small plates':addonCatalog.filter(a=>!a.isRaita&&(!p.veg||!['masala-egg','salna'].includes(a.id))),
  'Café':[pair('brownie'),pair('caramel-custard'),pair('paneer-pepper-fry')],
  Desserts:[pair('filter-coffee'),...addonCatalog.filter(a=>a.tab==='Drinks')]
 }
 return (choices[p.group]||[]).filter(a=>lookup(a.id)?.available!==false)
}
export function quote(p,products,portion,addons){
 const size=portions.find(pt=>pt.id===portion)
 if(!size||(p.group!=='Biriyani'&&portion!=='regular')||!Array.isArray(addons)||new Set(addons).size!==addons.length)return null
 const options=extrasFor(p,products)
 const chosen=addons.map(id=>options.find(a=>a.id===id))
 if(chosen.some(a=>!a))return null
 const base=Math.round(p.price*size.mult/100)*100
 const unit=base+chosen.reduce((sum,a)=>sum+a.price,0)
 const label=[portion==='regular'?'':size.label,...chosen.filter(a=>!a.isRaita).map(a=>'+ '+a.name)].filter(Boolean).join(' · ')
 return {unit,label}
}
