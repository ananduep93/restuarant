import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
export const temp=mkdtempSync(join(tmpdir(),'demo-qa-'))
export const url='http://127.0.0.1:4186'
export async function serve(){
 const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4186',DEMO_DIR:temp},stdio:['ignore','pipe','inherit']})
 process.on('exit',()=>server.kill())
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server stopped')})])
 return server
}
