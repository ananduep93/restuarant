// Only browser resources go to Vercel. No database, secrets, staff or order endpoints.
import {cpSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
mkdirSync('dist',{recursive:true})
for(const entry of ['addons','picks','mobile','feature.js','flavour.css','polish.css','polish.js','fonts','frames','venue','sun.svg','style.css','site.css','shop.css','experience.css','trial.html','trial.js','food.js','lid.js','venue.js','path.js','showcase.js','products.js','shared.js']){
 cpSync('public/'+entry,'dist/'+entry,{recursive:true})
}
for(const size of ['web','thumbnails'])cpSync('assets/food/'+size,'dist/food/'+size,{recursive:true})
for(const entry of ['index.html','start.js','home.js','rules.js','shop.js']){
 let text=readFileSync('public/'+entry,'utf8')
 if(entry==='index.html'){
  text=text.replace('<html lang="en">','<html lang="en" data-preview>')
  writeFileSync('dist/menu.html',text.replace(/<link rel="(?:modulepreload|preload)"[^>]*>/g,''))
  text=text.replace('<body>','<body class="home">').replace('<header id="mast">','<header id="mast" class="over">')
 }
 if(entry==='home.js')text=text.replace('Private concept','Fictional restaurant').replace('Order now','Browse menu').replace('Private Demo · Fictional restaurant, AI-generated imagery and test orders only.<a href="/staff">Staff sign in</a>','Fictional restaurant · AI-generated imagery · Preview only')
 if(entry==='rules.js')text=text.replace('Private demo · AI imagery · Test orders only','Fictional menu · AI imagery · Preview only')
 if(entry==='shop.js')text=text.replace('Private demo','Menu preview')
 writeFileSync('dist/'+entry,text)
}
