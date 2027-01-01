// Project the original, camera-matched cutout onto a curved front surface.
// Only expose a small arc. The back of each serving is unknown.
export function relief(canvas,bowl){
 const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,`#version 300 es
 in vec2 pt;
 uniform vec2 pose;
 uniform bool bowl;
 out vec2 uv;
 void main(){
  uv=pt;
  vec2 p=vec2(pt.x-.5,.5-pt.y)*2.;
  float r=bowl?length(p*vec2(1.05,1.08)):abs(p.x)*2.42;
  float z=sqrt(max(.0,1.-r*r))*(bowl?.63:.38);
  float c=cos(pose.x),s=sin(pose.x);
  vec3 v=vec3(c*p.x+s*(z-.28),p.y,c*(z-.28)-s*p.x);
  float t=pose.y;
  gl_Position=vec4(v.x,cos(t)*v.y+sin(t)*v.z,0.,1.);
 }`],[gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D food;
 uniform vec2 pose;
 in vec2 uv;
 out vec4 color;
 void main(){
  color=texture(food,uv);
  color.rgb*=1.+pose.x*(uv.x-.5)*.65+pose.y*(uv.y-.5)*.35;
 }`]]){
  const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh)
  gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
 // Reopening a resized canvas reuses its context and the previous viewport.
 gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
 gl.useProgram(program)
 const grid=[],n=48
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x/n,b=y/n,c=(x+1)/n,d=(y+1)/n
  grid.push(a,b,c,b,c,d,a,b,c,d,a,d)
 }
 const buf=gl.createBuffer(),tex=gl.createTexture()
 gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid),gl.STATIC_DRAW)
 const id=gl.getAttribLocation(program,'pt')
 gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,2,gl.FLOAT,false,0,0)
 gl.uniform1i(gl.getUniformLocation(program,'bowl'),+bowl)
 const pose=gl.getUniformLocation(program,'pose')
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
 let source,lastX,lastY
 return {draw(img,x,y){
  if(source===img&&x===lastX&&y===lastY)return
  lastX=x;lastY=y
  if(source!==img){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   source=img
  }
  gl.uniform2f(pose,x,y);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,grid.length/2)
 },dispose(){gl.deleteBuffer(buf);gl.deleteTexture(tex);gl.deleteProgram(program)}}
}
