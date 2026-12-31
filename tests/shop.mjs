import {launch} from './runner.mjs'
import {serve,url} from './local.mjs'
import assert from 'node:assert/strict'
const server=await serve(),b=await launch()
try{
 for(const width of [390,1440]){
 const p=await b.newPage({viewport:{width,height:844}})
 p.setDefaultTimeout(4000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const hit=s=>p.locator(s).click()
 await p.goto(url+'/menu')
 await p.waitForSelector('.dish');assert.equal(await p.locator('.dish').count(),10)
 await p.fill('#search','no-match');assert.equal(await p.locator('.dish').count(),0)
 await p.fill('#search','');await p.selectOption('#diet','Veg');assert.equal(await p.locator('.dish').count(),4)
 await p.selectOption('#diet','All diets')
 await hit('[data-item=prawn-biriyani]');await hit('#extra');await hit('#commit')
 await hit('[data-add=iced-latte]');await hit('.openbag');await hit('#proceed')
 assert.equal(await p.innerText('#grand'),'₹458')
 await hit('[data-key="1"] [data-delta="1"]')
 assert.equal(await p.innerText('#grand'),'₹607')
 await p.selectOption('[name=service]','Delivery')
 assert.equal(await p.innerText('#grand'),'₹647')
 await hit('[data-key="1"] [data-delta="-1"]')
 assert.equal(await p.innerText('#grand'),'₹498')
 assert.deepEqual(errors,[])
 console.log('search/diet, extras, bag, checkout, totals OK',width)
 await p.close()
 }
}finally{await b.close();server.kill()}
