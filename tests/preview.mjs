// Sample scroll positions for a silent visual walkthrough, independent of live frame rate.
import {launch,origin} from './runner.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1120,height:740}})
 await p.goto(origin)
 await p.waitForSelector('.moving')
 await p.evaluate(()=>document.fonts.ready)
 const encoder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate','18','-i','-','-pix_fmt','yuv420p','-vcodec','libx264','-preset','veryfast','-crf','18','-movflags','+faststart','evidence/experience.mp4'],{stdio:['pipe','ignore','inherit']})
 try{
 let prev=0
 for(const [selector,offset,count] of [['#arrival',0,10],['#story',0,45],['#kitchen',0,36],['#kitchen',0,12],['#kitchen',1,35],['#kitchen',2,35],['#cafe',0,30],['#cafe',2,46],['#cafe',2,10]]){
 const end=await p.evaluate(([sel,n])=>document.querySelector(sel).getBoundingClientRect().top+scrollY+n*innerHeight,[selector,offset])
 for(let i=1;i<=count;i++){
  await p.evaluate(async top=>{
   scrollTo({top,behavior:'instant'})
   await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame)
   if(!document.body.classList.contains('moving'))throw Error('Stills')
  },prev+(end-prev)*(.5-.5*Math.cos(Math.PI*i/count)))
  if(count===12&&i===1)await p.click('#kitchen .side')
  if(!encoder.stdin.write(await p.screenshot({type:'jpeg',quality:85})))await once(encoder.stdin,'drain')
 }
 prev=end
 }
 }finally{encoder.stdin.end()}
 assert.equal((await once(encoder,'exit'))[0],0)
}finally{await b.close()}
