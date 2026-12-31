import test from 'node:test'
import assert from 'node:assert/strict'
import {camera,progressAt,stops} from '../public/path.js'
import {position} from '../public/showcase.js'
test('camera reaches each chapter, stays still over long sections and reverses exactly',()=>{
 const ranges=stops.map((s,i)=>[i*2000,i*2000+1000])
 const trace=[]
 for(let i=0;i<8;i++){
  for(const y of [i*2000,i*2000+500,i*2000+1000])
    assert.deepEqual(camera(progressAt(y,ranges)).map(n=>+n.toFixed(5)),stops[i].map(n=>+n.toFixed(5)))
 }
 for(let y=0;y<15000;y+=10)trace.push(camera(progressAt(y,ranges)))
 for(let y=14990;y>=0;y-=10){
  const pose=camera(progressAt(y,ranges));assert.deepEqual(pose,trace.pop())
  if(trace.length)assert.ok(pose.every((n,j)=>Math.abs(n-trace.at(-1)[j])<.15))
 }
})
test('visible products and full coverage around either switch',()=>{
 for(const n of [0,1,2])assert.deepEqual(position(n),{index:n,lift:1})
 for(const n of [.48,.5,.52,1.48,1.5,1.52])assert.equal(position(n).lift,0)
})
