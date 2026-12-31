// A deterministic reverse-scroll filmstrip. Timing data lives in trace.json.
import {launch,origin} from './runner.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const b=await launch()
try{
for(const [width,height] of [[390,844],[1280,820]]){
 const p=await b.newPage({viewport:{width,height}})
 await p.goto(origin+'/trial')
 await p.waitForSelector('[data-mode=live][data-ready=yes]',{timeout:5000})
 await p.evaluate(()=>document.fonts.ready)
 const encoder=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate','15','-i','-','-pix_fmt','yuv420p','-vcodec','libx264','-preset','veryfast','-crf','18','-movflags','+faststart','evidence/reverse-'+width+'.mp4'],{stdio:['pipe','ignore','inherit']})
 for(let i=0;i<=90;i++){
  const expected=await p.evaluate(async i=>{
   const max=document.documentElement.scrollHeight-innerHeight
   scrollTo(0,Math.round(max*(90-i)/90))
   for(let j=0;j<3;j++)await new Promise(requestAnimationFrame)
   return Math.round(2*scrollY/max)
  },i)
  assert.equal(await p.getAttribute('.choices [aria-pressed=true]','data-i'),String(expected))
  if(!encoder.stdin.write(await p.screenshot({type:'jpeg',quality:92})))await once(encoder.stdin,'drain')
 }
 encoder.stdin.end()
 const [code]=await once(encoder,'exit')
 assert.equal(code,0);console.log(width,'reverse capture passed')
 await p.close()
}
}finally{await b.close()}
