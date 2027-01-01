export const $=sel=>document.querySelector(sel)
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const sheet=$('#sheet'),panel=$('#panel')
export function openPanel(html){
 clearTimeout(timer)
 $('#toast').replaceChildren()
 panel.innerHTML=html
 if(!sheet.open)sheet.showModal()
 else $('.close').focus()
 sheet.scrollTop=0
}
let timer
export function notify(message,action){
 if(action){
  clearTimeout(timer)
  const toast=$('#toast')
  const text=document.createElement('span'),btn=document.createElement('button')
  text.textContent=message
  btn.textContent='View bag →'
  btn.onclick=action
  toast.replaceChildren(text,btn)
  timer=setTimeout(()=>{if(!toast.matches(':focus-within'))toast.replaceChildren()},4400)
  return
 }
 clearTimeout(timer);$('#toast').textContent=message;timer=setTimeout(()=>$('#toast').textContent='',3500)
}
export async function api(route,body){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}
 const response=await fetch('/api/'+route,{...options,signal:AbortSignal.timeout(8000)})
 const result=await response.json()
 if(!response.ok)throw Object.assign(new Error(result.error),{status:response.status})
 return result
}
export * from './rules.js'
