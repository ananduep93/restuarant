import {launch} from './runner.mjs'
import {serve,url} from './local.mjs'
import assert from 'node:assert/strict'
const server=process.env.TEST_URL?null:await serve()
const browser=await launch()
try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width<800,hasTouch:width<800})
  page.setDefaultTimeout(6000)
  page.on('pageerror',e=>console.error(e.message))
  await page.goto((process.env.TEST_URL||url)+'/menu')
  const click=s=>page.locator(s).first().click()
  const check=async total=>assert.equal(await page.innerText('.total strong'),'₹'+total.toLocaleString('en-IN'))
  await page.waitForSelector('.dish')
  let total=0
  for(let i=0;i<10;i++){
   await page.locator('.dish').nth(i).evaluate(el=>el.click())
   if(i<3)await click('[data-next]')
   await click('[data-addon]')
   const cost=Number((await page.innerText('#commit')).split('₹')[1])
   if(i===0)assert.equal(cost,249)
   total+=cost
   await click('#commit')
   await click('.openbag')
   await check(total)
   if(i===0){
    await click('[data-delta="1"]')
    total+=249
    await check(498)
    await page.reload()
    await click('.openbag')
    await check(498)
    await click('[data-edit]')
    await click('[data-next]')
    assert.equal(await page.getAttribute('[data-addon="pappadam"]','aria-pressed'),'true')
    await click('[data-addon="masala-egg"]')
    await click('#commit')
    total+=50
    await check(548)
   }
   await click('.close')
   await page.waitForSelector('#sheet',{state:'hidden'})
  }
  console.log(width,'10 extras, quantity, reload, edit passed',total)
  await page.close()
 }
}finally{await browser.close();server?.kill()}
