import {createRequire} from 'node:module'
import {homedir} from 'node:os'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const pw=process.env.PLAYWRIGHT_PATH||resolve(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
export const {chromium}=require(pw)
export const launch=()=>chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
export const origin=process.env.TEST_URL||'http://127.0.0.1:4178'
