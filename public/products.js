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
