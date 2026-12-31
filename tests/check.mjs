import {spawnSync} from 'node:child_process'
import {readdirSync,readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {catalogue} from '../public/products.js'
mkdirSync('evidence',{recursive:true})
const journal=[]
function run(args){
 const r=spawnSync(process.execPath,args,{encoding:'utf8'})
 journal.push('node '+args.join(' '),r.stdout,r.stderr)
 writeFileSync('evidence/checks.txt',journal.join('\n'))
 if(r.status!==0){console.error(r.stderr||r.stdout);process.exit(1)}
 if(r.stdout)console.log(r.stdout)
}
if(existsSync('PROJECT_ANALYSIS.md'))for(const [file,hash] of Object.entries({
 'PROJECT_ANALYSIS.md':'3F2D42E4BB277E8331635F6D5FD18341F6ACB1F8DAD94ED3CA4527A438D7FE69',
 'Restaurant-Cafe-3D-Demo.md':'62C72E23594B471B39A890D51D7A8657485586599669B6D5889E3508F762C4F7',
 'Restaurant-Cafe-Features.md':'0A9CE161B5063CDC35B49EF9DEF21C7A6F596595210CCC2C7CE5A71FD66A1CF2'
}))assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex').toUpperCase(),hash)
for(const p of catalogue)for(const size of ['web','thumbnails'])assert.ok(existsSync('assets/food/'+size+'/'+p.id+'.webp'))
assert.equal(readdirSync('public/frames').length,42)
journal.push(existsSync('PROJECT_ANALYSIS.md')?'Brief hashes, inventory and frames verified':'Inventory and frames verified (local briefs absent)')
for(const dir of ['.','public','tests'])for(const f of readdirSync(dir))if(/\.m?js$/.test(f))run(['--check',dir+'/'+f])
run(['--test','tests/path.test.mjs','tests/service.test.mjs'])
for(const script of ['layout','shop','journey','failures','venue'])run(['tests/'+script+'.mjs'])
console.log('All checks passed')
