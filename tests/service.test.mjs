import {serve,url,temp} from './local.mjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const order=(service='Takeaway',choice='12:30 PM')=>({key:crypto.randomUUID(),service,choice,name:'Maya Test',phone:'0000000001',revision:1,items:[{id:'prawn-biriyani',qty:1,raita:true,note:'less heat'},{id:'iced-latte',qty:1,raita:false,note:''}]})
async function api(route,data,cookie='',expected=200,origin=url){
 const r=await fetch(url+'/api/'+route,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie},body:JSON.stringify(data)})
 const result=await r.json();assert.equal(r.status,expected,route+' '+result.error)
 return {...result,cookie:r.headers.get('set-cookie')?.split(';')[0]}
}
test('isolated order loop',async t=>{
 let server=await serve()
 const creds=JSON.parse(readFileSync(join(temp,'staff.json')))
 const login=async role=>(await api('login',{role,password:creds[role]})).cookie
 const cook=await login('kitchen'),owner=await login('owner')
 const db=new DatabaseSync(join(temp,'demo.sqlite'))
 t.after(()=>{db.close();server.kill()})
 await t.test('same origin, guest access, roles, validation',async()=>{
  await api('orders',order(),'',403,'https://example.org')
  await api('staff',undefined,'',401);await api('manage',{paused:true,revision:1},cook,403)
  await api('orders',{...order(),total:1},'',400)
  const o=order();o.items[0].qty=-1;await api('orders',o,'',400)
  await api('orders',order('Dine-in','100'),'',400)
  await api('orders',order('Delivery','unknown'),'',400)
  await api('login',{role:'owner',password:'wrong'},'',401)
 })
 const o=order(),a=await api('orders',o)
 await t.test('concurrent retries and immutable amounts',async()=>{
  const body=order('Delivery','12 Sample Street, Demo City')
  const results=await Promise.all(Array.from({length:4},()=>api('orders',body)))
  assert.equal(new Set(results.map(r=>r.token)).size,1)
  await api('orders',{...body,name:'Sam Test'},'',409)
  const q=await api('staff',undefined,cook)
  assert.equal(q.count,2);assert.deepEqual(q.tickets.map(t=>t.total),[49800,45800])
  assert.equal(db.prepare('SELECT COUNT(*) n FROM audit').get().n,2)
 })
 const receipt=(await api('exchange',{token:a.token})).cookie
 await t.test('private receipt, stale staff change, delivery and cancellation',async()=>{
  await api('status',undefined,'',404);await api('exchange',{token:a.ref},'',404)
  const e={id:1,status:'Accepted',version:1}
  await api('transition',e,cook);await api('transition',e,owner,409)
  assert.equal((await api('status',undefined,receipt)).status,'Accepted')
  await api('transition',{id:1,status:'Cancelled',version:2},cook,400)
  await api('transition',{id:1,status:'Cancelled',version:2,reason:'Kitchen closed'},cook)
  for(const [i,status] of ['Accepted','Preparing','Ready','Out for delivery','Completed'].entries())await api('transition',{id:2,status,version:i+1},cook)
  await api('orders',order('Dine-in','2'))
  await api('transition',{id:3,status:'Rejected',version:1,reason:'Sold out'},cook)
  assert.equal((await api('staff',undefined,cook)).value,49800)
 })
 await t.test('pause, stock, changed quote, opening hours, price snapshot',async()=>{
  await api('manage',{paused:true,revision:1},owner)
  await api('orders',{...order(),revision:2},'',409)
  await api('manage',{paused:false,revision:2},owner)
  await api('manage',{id:'iced-latte',price:100,available:false,revision:3},owner)
  await api('orders',{...order(),revision:4},'',409)
  await api('manage',{id:'iced-latte',price:100,available:true,revision:4},owner)
  await api('orders',order(),'',409)
  assert.equal((await api('status',undefined,receipt)).total,45800)
  assert.equal((await api('orders',o)).ref,a.ref)
  db.exec('UPDATE settings SET hour=23')
  await api('orders',{...order(),revision:5},'',409)
  db.exec('UPDATE settings SET hour=12')
 })
 await t.test('restart, expiry and logout',async()=>{
  server.kill();await new Promise(done=>server.once('exit',done));server=await serve()
  assert.equal((await api('status',undefined,receipt)).reason,'Kitchen closed')
  db.exec('UPDATE orders SET created=1')
  await api('status',undefined,receipt,404)
  await api('logout',{},cook);await api('staff',undefined,cook,401)
 })
})
