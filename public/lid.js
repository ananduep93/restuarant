// Turned brass lid. Profile entries are (radius, height), from crown to lip.
const profile = [[0,.37],[.045,.366],[.083,.34],[.091,.318],[.09,.303],[.065,.28],[.054,.253],[.068,.236],[.122,.225],[.134,.217],[.14,.207],[.19,.203],[.198,.193],[.208,.195],[.3,.19],[.48,.17],[.58,.155],[.594,.16],[.607,.153],[.61,.145],[.78,.107],[.799,.092],[.82,.1],[.841,.08],[.89,.051],[.913,.038],[.934,.04],[.95,.021],[.988,.02],[1,.011],[1,-.014],[.99,-.022],[.94,-.022],[0,-.022]]
const vertex = `#version 300 es
in vec3 point, normal;
uniform float tilt, lift;
out vec3 N, P;
void main(){
 float s=sin(tilt), c=cos(tilt);
 mat3 rot=mat3(1,0,0,0,c,s,0,-s,c);
 N=rot*normal; P=rot*point;
 vec2 pos = vec2(-.008,.105) + .659*P.xy + vec2(.41,1.69)*lift;
 gl_Position=vec4(pos,-.65*P.z,1.);
}`
const fragment = `#version 300 es
precision mediump float;
in vec3 N,P;
out vec4 color;
void main(){
 vec3 n=normalize(N),v=normalize(vec3(-P.xy*.18,1)), r=reflect(-v,n);
 vec3 l=normalize(vec3(-.7,.72,.6));
 float a=atan(n.x,n.y),f=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float shine=pow(max(0.,dot(l,r)),11.);
 float band=.4+.4*sin(4.*a+.1)+.2*cos(9.*a);
 float sky=smoothstep(-.35,.35,r.y);
 float grain=.044*(f-.5)+.012*sin(length(P.xy)*600.);
 float light=.19+.3*max(0.,dot(n,l))+.21*sky+.19*band+.32*shine+grain;
 vec3 col=mix(vec3(.18,.057,.018),vec3(1.,.728,.336),light);
 col+=vec3(.28,.26,.2)*(shine+pow(band,7.)+.32*smoothstep(.992,1.,abs(r.y)));
 color=vec4(col,1.);
}`
export function createLid(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:false})
 if(!gl) throw Error('No WebGL 2')
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Lid shader failed')
 gl.useProgram(program)
 const vertices=[],steps=72
 for(let j=1;j<profile.length;j++){
  const [r,h]=profile[j-1],[R,H]=profile[j]
  for(let i=0;i<steps;i++){
   for(const [k,x,y] of [[i,r,h],[i+1,r,h],[i,R,H],[i,R,H],[i+1,r,h],[i+1,R,H]]){
    const t=k*Math.PI*2/steps, c=Math.cos(t),s=Math.sin(t)
    vertices.push(x*c,y,x*s,(h-H)*c,R-r,(h-H)*s)
   }
  }
 }
 const buf=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
 for(const [i,name] of ['point','normal'].entries()){
  const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,24,i*12)
 }
 const tilt=gl.getUniformLocation(program,'tilt'),lift=gl.getUniformLocation(program,'lift')
 gl.enable(gl.DEPTH_TEST)
 return {draw(x){
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform1f(tilt, .96-.33*x);gl.uniform1f(lift,x)
  gl.drawArrays(gl.TRIANGLES,0,vertices.length/6)
 },dispose(){gl.deleteBuffer(buf);gl.deleteProgram(program)}}
}
