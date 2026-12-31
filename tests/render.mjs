import {launch,origin} from './runner.mjs'
import fs from 'node:fs'
const browser=await launch()
try{
 const p=await browser.newPage()
 await p.goto(origin+'/trial?mode=still')
 const images=await p.evaluate(async()=>{
  const {createLid}=await import('/lid.js'),{position}=await import('/showcase.js')
  const make=()=>{const e=document.createElement('canvas');e.width=e.height=576;return e}
  const layer=make(),lid=createLid(layer),out=make(),ctx=out.getContext('2d')
  const pics=[...document.querySelectorAll('.product')]
  await Promise.all(pics.map(img=>img.decode()))
  return Array.from({length:42},(_,i)=>{
   const {index,lift}=position(Math.floor(i/21)+.25+(i%21)/40)
   lid.draw(lift);ctx.clearRect(0,0,576,576)
   ctx.drawImage(pics[index],97.92,97.92,380.16,380.16)
   ctx.drawImage(layer,0,0)
   return out.toDataURL('image/webp',.84).split(',')[1]
  })
 })
 images.forEach((data,i)=>fs.writeFileSync('public/frames/'+i+'.webp',Buffer.from(data,'base64')))
 console.log(images.length,'pre-rendered frames')
}finally{await browser.close()}
