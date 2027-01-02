import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomBytes,scryptSync,timingSafeEqual,createHash,createHmac} from 'node:crypto'
import {catalogue,quote} from './public/products.js'
import {people,phones,addresses,services,slots,nextStatus} from './public/rules.js'
const token=()=>randomBytes(32).toString('base64url')
const hash=v=>createHash('sha256').update(v).digest('hex')
function check(condition,error='Invalid test order.',status=400){
 if(!condition)throw Object.assign(Error(error),{status})
}
const text=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x1f]/.test(s)
const fields=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys.split(' ').sort().join(',')
const date=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const codes={'window-1':'1','garden-2':'2','arch-3':'3'}
const windows={Takeaway:slots,'Dine-in':Object.values(codes),Delivery:addresses}
const amount=p=>Number.isSafeInteger(p)&&p>=100&&p<=1000000
const serialize=JSON.stringify
export function createService(dir){
 mkdirSync(dir,{recursive:true,mode:0o700})
 const keyFile=join(dir,'signing.key'), logins=join(dir,'staff.json')
 if(!existsSync(keyFile))writeFileSync(keyFile,token(),{flag:'wx',mode:0o600})
 const key=readFileSync(keyFile)
 if(!existsSync(logins))writeFileSync(logins,serialize({owner:token().slice(0,16),kitchen:token().slice(0,16)},null,2),{flag:'wx',mode:0o600})
 const auth=new Map()
 for(const [role,password] of Object.entries(JSON.parse(readFileSync(logins)))){
  const salt=randomBytes(16)
  auth.set(role,{salt,value:scryptSync(password,salt,32)})
 }
 const db=new DatabaseSync(join(dir,'demo.sqlite'))
 db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,price INTEGER NOT NULL CHECK(price>0),available INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY,revision INTEGER,paused INTEGER,hour INTEGER);
 INSERT OR IGNORE INTO settings VALUES(1,1,0,12);
 CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT,request TEXT UNIQUE,fingerprint TEXT,verifier TEXT UNIQUE,created INTEGER,day TEXT,service TEXT,choice TEXT,name TEXT,phone TEXT,total INTEGER,status TEXT,reason TEXT,version INTEGER);
 CREATE TABLE IF NOT EXISTS order_items(order_id INTEGER REFERENCES orders(id),item TEXT,name TEXT,price INTEGER,qty INTEGER,extra INTEGER,note TEXT);
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,at INTEGER,actor TEXT,action TEXT,target TEXT,detail TEXT);
 CREATE INDEX IF NOT EXISTS day_index ON orders(day);
 CREATE TABLE IF NOT EXISTS sessions(verifier TEXT PRIMARY KEY,role TEXT,expires INTEGER);`)
 const q=sql=>db.prepare(sql)
 for(const p of catalogue)q('INSERT OR IGNORE INTO items(id,price) VALUES(?,?)').run(p.id,p.price)
 const config=()=>q('SELECT * FROM settings WHERE id=1').get()
 const audit=(role,action,target,detail)=>q('INSERT INTO audit(at,actor,action,target,detail) VALUES(?,?,?,?,?)').run(Date.now(),role,action,String(target),serialize(detail))
 const secret=request=>createHmac('sha256',key).update(request).digest('base64url')
 const ref=id=>'D-'+String(id).padStart(3,'0')
 function menu(){
  const {paused,revision,hour}=config()
  return {codes,tables:Object.values(codes),paused:!!paused,open:hour>=11&&hour<22,revision,products:catalogue.map(p=>{
   const row=q('SELECT * FROM items WHERE id=?').get(p.id)
   return {...p,price:row.price,available:!!row.available}
  })}
 }
 function place(body){
  check(fields(body,'key service name phone choice items revision')&&typeof body.key==='string'&&/^[a-f0-9-]{36}$/.test(body.key))
  const request=hash(body.key),fingerprint=hash(serialize(body)),receipt=secret(request)
  const old=q('SELECT * FROM orders WHERE request=?').get(request)
  if(old){
   check(old.fingerprint===fingerprint,'Different details on a previous attempt. Review the previous order first.',409)
   return {token:receipt,ref:ref(old.id)}
  }
  const {items,service,choice,name,phone,revision}=body
  check(services.includes(service)&&windows[service].includes(choice)&&people.includes(name)&&phones.includes(phone))
  const m=menu()
  check(!m.paused&&m.open,'Ordering is closed or paused.',409)
  check(m.revision===revision,'Menu changed. Review availability and the new total before confirming.',409)
  check(Array.isArray(items)&&items.length>0&&items.length<=30)
  const extra=m.products.at(-1)
  let total=service==='Delivery'?4000:0,count=0
  const lines=items.map(l=>{
   check((fields(l,'id qty raita note')||fields(l,'id qty raita note portion addons'))&&Number.isInteger(l.qty)&&l.qty>=1&&l.qty<=10&&text(l.note,120)&&typeof l.raita==='boolean')
   const p=m.products.find(p=>p.id===l.id)
   check(p&&p!==extra&&(!l.raita||p.group==='Biriyani'))
   check(p.available&&(!l.raita||extra.available),'Item unavailable. Please edit your bag.',409)
   count+=l.qty;const side=l.raita?extra.price:0
   const {portion='regular',addons=[]}=l
   check(Array.isArray(addons)&&addons.length<=8&&!addons.includes('raita'))
   const price=quote(p,m.products,portion,[...addons,...(l.raita?['raita']:[])])
   check(price)
   total+=price.unit*l.qty
   return [p.id,p.name,price.unit-side,l.qty,side,[price.label,l.note.trim()].filter(Boolean).join(' · ')]
  })
  check(count<=30)
  const {lastInsertRowid:id}=q("INSERT INTO orders(request,fingerprint,verifier,created,day,service,choice,name,phone,total,status,reason,version) VALUES(?,?,?,?,?,?,?,?,?,?,'Received','',1)").run(request,fingerprint,hash(receipt),Date.now(),date(),service,choice,name,phone,total)
  for(const line of lines)q('INSERT INTO order_items VALUES(?,?,?,?,?,?,?)').run(id,...line)
  audit('guest','status',id,{status:'Received'})
  return {token:receipt,ref:ref(id)}
 }
 function track(verifier){
  const row=q('SELECT id,status,total,reason,service FROM orders WHERE verifier=? AND created>?').get(verifier,Date.now()-86400000)
  check(row,'This private link is invalid or expired.',404)
  return {...row,ref:ref(row.id)}
 }
 function session(verifier){
  const s=q('SELECT role FROM sessions WHERE verifier=? AND expires>?').get(verifier,Date.now())
  check(s,'Sign in to continue.',401)
  return s.role
 }
 function queue(role){
  const tickets=q("SELECT id,service,choice,total,status,reason,version,name,created FROM orders WHERE day=? OR status NOT IN ('Rejected','Completed','Cancelled') ORDER BY id DESC").all(date()).map(t=>({...t,ref:ref(t.id),lines:q('SELECT name,qty,extra,note FROM order_items WHERE order_id=?').all(t.id)}))
  const totals=q("SELECT count(*) AS count, COALESCE(sum(CASE WHEN status='Completed' THEN total ELSE 0 END),0) AS value FROM orders WHERE day=?").get(date())
  return {role,tickets,...totals,...role==='owner'?{menu:menu()}:{}}
 }
 function change(role,body){
  const {id,status,version,reason=''}=body
  check(Number.isSafeInteger(id)&&text(reason,120)&&text(status,24))
  const t=q('SELECT * FROM orders WHERE id=?').get(id)
  check(t&&t.version===version,'Ticket already changed. Refresh the queue.',409)
  const next=nextStatus(t.status,t.service)
  const stop=status==='Cancelled'||status==='Rejected'
  check(next&&(status===next||status==='Cancelled'||status==='Rejected'&&t.status==='Received'),'Invalid transition.',409)
  check(!stop||reason.trim(),'A reason is required.')
  q('UPDATE orders SET status=?,reason=?,version=version+1 WHERE id=?').run(status,stop?reason.trim():'',id)
  audit(role,'status',id,{status,reason})
  return {status}
 }
 function manage(role,b){
  check(role==='owner','Owner access required.',403)
  const before=config()
  check(b.revision===before.revision,'Settings changed. Refresh and try again.',409)
  if(typeof b.paused==='boolean'){
   q('UPDATE settings SET paused=?').run(+b.paused)
   audit(role,'pause',1,b.paused)
  }else{
   check(typeof b.id==='string'&&amount(b.price)&&typeof b.available==='boolean')
   const prev=q('SELECT * FROM items WHERE id=?').get(b.id)
   check(prev)
   q('UPDATE items SET price=?,available=? WHERE id=?').run(b.price,+b.available,b.id)
   audit(role,'menu',b.id,{prev,price:b.price,available:b.available})
  }
  q('UPDATE settings SET revision=revision+1').run()
  return {ok:true}
 }
 const rates=new Map()
 function limit(name,max){
  const now=Date.now()
  const hits=(rates.get(name)||[]).filter(t=>now-t<60000)
  check(hits.length<max,'Please wait a minute before retrying.',429)
  rates.set(name,[...hits,now])
 }
 function cookie(res,name,value,age){
  res.setHeader('Set-Cookie',name+'='+value+'; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age='+age)
 }
 function dispatch(req,res,route,body){
  const get=name=>hash((req.headers.cookie||'').split('; ').find(c=>c.startsWith(name+'='))?.split('=')[1]||'')
  const sid=get('staff')
  if(req.method==='GET'){
   if(route==='menu')return menu()
   if(route==='staff')return queue(session(sid))
   if(route==='status'){limit('track',240);return track(get('receipt'))}
  }else if(req.method==='POST'){
   if(route==='login'){
    limit('login',12)
    const a=auth.get(body.role)
    check(a&&text(body.password,100)&&timingSafeEqual(a.value,scryptSync(body.password,a.salt,32)),'Incorrect credentials.',401)
    const id=token()
    q('DELETE FROM sessions WHERE verifier=? OR expires<=?').run(sid,Date.now())
    q('INSERT INTO sessions VALUES (?,?,?)').run(hash(id),body.role,Date.now()+3600000)
    cookie(res,'staff',id,3600)
    return {role:body.role}
   }
   if(route==='logout'){
    q('DELETE FROM sessions WHERE verifier=?').run(sid)
    cookie(res,'staff','',0)
    return {ok:true}
   }
   if(route==='exchange'){
    limit('track',240);check(text(body.token,64))
    const result=track(hash(body.token));cookie(res,'receipt',body.token,86400)
    return result
   }
   if(route==='recover'){
    limit('track',240)
    check(text(body.key,36)&&body.key.length===36)
    const request=hash(body.key)
    const row=q('SELECT id FROM orders WHERE request=? AND created>?').get(request,Date.now()-86400000)
    return row?{token:secret(request)}:{token:null}
   }
   if(route==='orders')limit('place',30)
   db.exec('BEGIN IMMEDIATE')
   try{
    let result
    if(route==='orders')result=place(body)
    else if(route==='transition')result=change(session(sid),body)
    else if(route==='manage')result=manage(session(sid),body)
    else check(false,'Unknown operation.',404)
    db.exec('COMMIT')
    return result
   }catch(e){db.exec('ROLLBACK');throw e}
  }
  check(false,'Not found.',404)
 }
 return async(req,res,route)=>{
  const send=(status,data)=>res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'}).end(serialize(data))
  try{
   let body
   if(req.method==='POST'){
    check(req.headers.origin==='http://'+req.headers.host&&req.headers['content-type']==='application/json','Same-origin JSON required.',403)
    let bytes=0,bodyParts=[]
    for await(const chunk of req){bytes+=chunk.length;check(bytes<=16384,'Request too large.',413);bodyParts.push(chunk)}
    try{body=JSON.parse(Buffer.concat(bodyParts).toString())}catch{check(false)}
    check(body&&typeof body==='object'&&!Array.isArray(body))
   }
   send(200,dispatch(req,res,route,body))
  }catch(e){send(e.status||500,{error:e.status?e.message:'Test service unavailable.'})}
 }
}
