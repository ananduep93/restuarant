import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
import {createService} from './orders.mjs'
const api=createService(process.env.DEMO_DIR||root+'.private')
const port=Number(process.env.PORT||4178)
const host='127.0.0.1:'+port
const mime={'.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.html':'text/html','.jpg':'image/jpeg'}
const server=createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('Cache-Control','no-store')
 const fail=n=>res.writeHead(n).end()
 try{
  if(req.headers.host!==host)return fail(403)
  const path=req.url.split('?')[0]
  if(path.startsWith('/api/'))return api(req,res,path.slice(5))
  if(req.method!=='GET')return fail(405)
  const page=path==='/trial'?'/trial.html':(/^\/(?:menu(?:\/[\w-]+)?|checkout|staff(?:\/login)?|order|t\/[\w-]+)?$/.test(path)?'/index.html':path)
  const type=mime[extname(page)]
  if(!type||!/^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.[a-z0-9]+$/.test(page))return fail(404)
  const food=/^\/food\/(web|thumbnails)\/[a-z0-9-]+\.webp$/.test(page)
  let data=await readFile(root+(food?'assets':'public')+page)
  if(page==='/index.html'&&path!=='/')data=Buffer.from(data.toString().replace(/<link rel="(?:modulepreload|preload)"[^>]*>/g,''))
  if(type.startsWith('image')||type.startsWith('font'))res.setHeader('Cache-Control','private, max-age=86400')
  res.writeHead(200,{'Content-Type':type,'Content-Length':data.length}).end(data)
 }catch(e){fail(e.code==='ENOENT'?404:500)}
})
server.listen(port,'127.0.0.1',()=>console.log('Private Demo at http://'+host))
