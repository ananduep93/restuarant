import {camera,measure,progressAt,smooth} from './path.js'
const vertex=`#version 300 es
in vec3 point,tint;
in vec2 uv;
in float part;
uniform vec3 eye;
uniform vec2 angle;
uniform float aspect,door;
out vec2 tex;
out vec3 world,col;
out float kind;
void main(){
 world=point;tex=uv;kind=part;col=tint;
 if(abs(part)==2.){
  float hinge=sign(part)*4.6;
  world.x=hinge+(point.x-hinge)*cos(door);
  world.z+=abs(point.x-hinge)*sin(door);
 }
 vec3 p=world-eye;
 float a=angle.x,b=angle.y;
 vec3 q=vec3(cos(a)*p.x-sin(a)*p.z,p.y,sin(a)*p.x+cos(a)*p.z);
 float z=sin(b)*q.y+cos(b)*q.z;
 gl_Position=vec4(1.9*q.x/aspect,1.9*(q.y*cos(b)-q.z*sin(b)),-1.003*z-.10,-z);
}`
const fragment=`#version 300 es
precision highp float;
in vec2 tex;
in vec3 col,world;
in float kind;
uniform sampler2D surface;
uniform float evening;
out vec4 color;
void main(){
 vec3 c=col;
 if(abs(kind)>1.5)c=texture(surface,tex).rgb;
 if(abs(kind)<1.5){
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  float x=world.x+world.z*.37+world.y*.74;
  float shadows=smoothstep(.01,.08,abs(sin(x*2.6)))*smoothstep(.15,.2,abs(sin(x*.65)));
  float light=.87+.13*shadows+.07*sin(world.z*1.9);
  if(kind>.5){
   float g=world.z*95.+sin(world.x*1.8)*.8;
   light+=.025*sin(g)+.04*sin(.22*g)+.04*sin(world.z*5.);
  }
  c=c*light+grain*.026;
 }
 color=vec4(c*mix(vec3(1.),vec3(.76,.49,.37),evening),1.);
}`

function model(){
 const groups=Array.from({length:5},()=>[])
 const wood=[.34,.17,.085],honey=[.62,.36,.18],brass=[.86,.59,.26],wall=[.91,.74,.53]
 function quad(a,b,c,d,color,part=0,texture=0,u=0,v=1){
  for(const [p,x,y] of [[a,u,1],[b,v,1],[c,v,0],[c,v,0],[d,u,0],[a,u,1]])groups[texture].push(...p,...color,x,y,part)
 }
 function box(x,y,z,w,h,d,c){
  const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,i=y-h/2,j=y+h/2
  const tint=f=>c.map(n=>n*f)
  quad([a,i,r],[b,i,r],[b,j,r],[a,j,r],c,1)
  quad([a,i,l],[b,i,l],[b,j,l],[a,j,l],tint(.8),1)
  for(const xx of [a,b])quad([xx,i,l],[xx,i,r],[xx,j,r],[xx,j,l],tint(.75),1)
  for(const yy of [i,j])quad([a,yy,r],[b,yy,r],[b,yy,l],[a,yy,l],tint(yy===j?1.1:.7),1)
 }
 box(0,-.06,0,14,.1,26,wood)
 box(0,5,0,14,.12,26,wood)
 box(0,2.5,-11,14,5,.1,wall)
 for(const side of [-1,1]){
  box(side*7,2.5,0,.16,5,26,wall)
  box(side*6.85,.36,0,.2,.72,26,wood)
  box(side*6.79,.74,0,.26,.04,26,brass)
  for(let i=0;i<3;i++){
   const z=(i-1)*2.65+(side===-1?2:0),x=side*6.7
   box(x,1.99,z,.12,2.29,1.9,wood)
   box(x-side*.07,1.99,z,.04,2.17,1.78,brass)
   const a=x-side*.1,b=z+side*.84,d=z-side*.84
   quad([a,.96,b],[a,.96,d],[a,3.02,d],[a,3.02,b],wall,3,i+2)
  }
 }
 for(let z=-10;z<=9;z+=2)box(0,4.84,z,14,.3,.2,honey)
 for(let i=-3;i<=3;i++){
  box(i*2.1,2.4,-10.7,.22,4.9,.34,wood)
  box(i*2.1,3.5,-10.7,.35,.15,.43,brass)
  for(let j=0;j<22;j++){
   const t=Math.PI*j/21
   box(i*2.1+1.05+Math.cos(t),3.55+Math.sin(t),-10.7,.165,.18,.16,honey)
  }
 }
 // Fluted teak bar and worktop.
 box(0,.54,-6,12,1.08,2.65,wood)
 for(let i=-45;i<46;i++)box(i*.13,.55,-4.67,.067,1.06,.055,honey)
 box(0,1.11,-6,12,.12,2.9,honey)
 box(0,1.04,-6,12,.024,2.94,brass)
 for(let x=-5;x<=5;x+=2){
  box(x,4.1,-7,.014,1.8,.014,wood)
  for(let i=0;i<20;i++){
   const t=i*Math.PI/10,T=t+Math.PI/10
   const pt=(s,y,r)=>[x+Math.cos(s)*r,y,-7+Math.sin(s)*r]
   quad(pt(t,3,.36),pt(T,3,.36),pt(T,3.38,.11),pt(t,3.38,.11),brass.map(n=>n*(.85-.24*Math.cos(t))))
  }
 }
 // Lintel and hinged door leaves on the return sightline.
 quad([7,-2.3,11],[-7,-2.3,11],[-7,5.58,11],[7,5.58,11],wall,3,1)
 for(const side of [-1,1]){
  const a=side*4.6,b=side*3.31
  quad([a,-1,7],[b,-1,7],[b,4.24,7],[a,4.24,7],wood,2*side,1,side<0?0:1,side<0?.14:.86)
 }
 return groups
}
function program(gl){
 const prog=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(prog,s);gl.deleteShader(s)
 }
 gl.linkProgram(prog);gl.useProgram(prog)
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Scene unavailable')
 return prog
}
export function venue(fallback){
 const canvas=document.createElement('canvas')
 canvas.id='world';canvas.setAttribute('aria-hidden','true')
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'})
 if(!gl)throw Error('WebGL unavailable')
 const prog=program(gl),groups=model()
 const uniforms=Object.fromEntries(['eye','angle','aspect','door','evening'].map(n=>[n,gl.getUniformLocation(prog,n)]))
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(groups.flat()),gl.STATIC_DRAW)
 for(const [name,size,offset] of [['point',3,0],['tint',3,3],['uv',2,6],['part',1,8]]){
  const n=gl.getAttribLocation(prog,name);gl.enableVertexAttribArray(n)
  gl.vertexAttribPointer(n,size,gl.FLOAT,false,36,offset*4)
 }
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.48,.28,.14,1)
 const sections=[...document.querySelectorAll('main section')]
 const textures=[],names=['','arrival','table','chef','coffee']
 let ranges,pending=0,last=-1,released=false,ratio=Math.min(innerWidth<=820?.8:1.5,devicePixelRatio),slow=0,previousTime=0,fastest=16.67
 function release(){
  if(released)return
  released=true;cancelAnimationFrame(pending)
  window.removeEventListener('scroll',schedule);window.removeEventListener('resize',resize)
  observer.disconnect();gl.deleteBuffer(buffer);gl.deleteProgram(prog)
  textures.forEach(tex=>{if(tex)gl.deleteTexture(tex)})
  canvas.remove();document.body.classList.remove('moving')
 }
 function fail(){release();fallback()}
 function load(i){
  if(i in textures)return
  textures[i]=null
  const image=new Image()
  image.onload=()=>{
   if(released)return
   const t=textures[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t)
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image)
   gl.generateMipmap(gl.TEXTURE_2D)
   last=-1;schedule()
  }
  image.onerror=fail;image.src='/venue/'+names[i]+'.webp'
 }
 function render(time){
  pending=0
  if(released||document.hidden)return
  const p=progressAt(scrollY,ranges)
  if(p===last)return
  const interval=time-previousTime
  if(interval>6)fastest=Math.min(fastest,interval)
  if(interval>fastest*1.6&&interval<180)slow++
  else slow=Math.max(0,slow-1)
  previousTime=time
  if(slow>18&&ratio>.65){
   ratio=ratio>1 ? 1 : ratio>.8 ? .8 : .65;slow=0;resize();return
  }
  last=p
  // #kitchen and #cafe have opaque backgrounds; skip hidden full-screen WebGL draws over them.
  if(p<2||p>5||(p>=3&&p<=4))return
  load(1);load(2);load(3);load(4)
  const [x,y,z,yaw,pitch]=camera(p)
  sections[5].style.setProperty('--tray',smooth(p-4))
  sections[6].style.setProperty('--turn',smooth(p-5))
  if(p===0||!textures[1])return
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform3f(uniforms.eye,x,y,z);gl.uniform2f(uniforms.angle,yaw,pitch)
  gl.uniform1f(uniforms.aspect,canvas.width/canvas.height);gl.uniform1f(uniforms.door,1.48*smooth(p*2))
  gl.uniform1f(uniforms.evening,smooth(p-5.8))
  let start=0
  groups.forEach((g,i)=>{
   if(i===0||textures[i]){
    gl.bindTexture(gl.TEXTURE_2D,textures[i]||textures[1]||null)
    gl.drawArrays(gl.TRIANGLES,start,g.length/9)
   }
   start+=g.length/9
  })
 }
 function schedule(){if(!pending&&!released)pending=requestAnimationFrame(render)}
 function resize(){
  ranges=measure(sections,innerHeight)
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
  gl.viewport(0,0,canvas.width,canvas.height);last=-1;schedule()
 }
 const observer=new ResizeObserver(resize)
 sections.forEach(el=>observer.observe(el))
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',fail)
 document.body.prepend(canvas);document.body.classList.add('moving')
 resize()
 return release
}
