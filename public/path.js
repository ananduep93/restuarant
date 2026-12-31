// Coordinates in metres, right-handed. Yaw and downward pitch in radians.
const pi=Math.PI
export const stops=[
 [0,1.62,10,0,0],        // threshold
 [-1,1.65,2,pi/2,0],    // photographs on the west wall
 [-2,1.93,-3.7,0,.16],  // handi
 [2,1.93,-3.7,0,.16],   // coffee counter
 [2,3.1,-6,0,pi/2],     // tabletop
 [-1,3.1,-6,0,pi/2],    // tray
 [1,1.65,0,-pi/2,0],    // east wall
 [0,1.62,4,-pi,0]       // doorway, evening
]
export const clamp=v=>Math.max(0,Math.min(1,v))
export const smooth=v=>clamp(v)**2*(3-2*clamp(v))
export function camera(progress){
 const i=Math.min(6,Math.floor(progress)),t=smooth(progress-i)
 return stops[i].map((val,j)=>val+(stops[i+1][j]-val)*t)
}
export function measure(sections,viewport){
 return sections.map((section,i)=>{
  const box=section.getBoundingClientRect()
  const y=box.top+scrollY
  const start=i===0?0:i===7?document.documentElement.scrollHeight-viewport:y
  return [start,i===7?start:Math.max(start,y+box.height-viewport)]
 })
}
export function progressAt(y,ranges){
 for(let i=0;i<ranges.length-1;i++){
  const end=ranges[i][1],next=ranges[i+1][0]
  if(y<=end)return i
  if(y<next)return i+(y-end)/(next-end)
 }
 return 7
}
