import {launch} from './runner.mjs'
import {serve,url} from './local.mjs'
import assert from 'node:assert/strict'
const server=await serve(),browser=await launch()
try{
 for (const width of [320,390,768,1024,1440]){
 const page=await browser.newPage({viewport:{width,height:width<500?844:900},reducedMotion:'reduce'})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url)
 await page.waitForSelector('#visit')
 assert.equal(await page.locator('main section').count(),8)
 for(const name of ['story','kitchen','cafe','menu','gallery','visit']){
 if(width<=820&&name!=='menu')await page.locator('#more').click()
 const selector=width>820?'#mast nav a':name==='menu'?'#mast .smallmenu':'#panel nav a'
 await page.locator(selector+'[href$="#'+name+'"]').click()
 await page.waitForURL('**/#'+name)
 assert.ok(await page.locator('#'+name).evaluate(e=>Math.abs(e.getBoundingClientRect().top)<2||innerHeight+scrollY>=document.body.offsetHeight-1),name)
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 await page.goto(url+'/menu')
 assert.equal(await page.locator('.room').count(),0)
 assert.deepEqual(errors,[])
 console.log('links + direct menu + overflow OK',width)
 await page.close()
 }
}finally{await browser.close();server.kill()}
