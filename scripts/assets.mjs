import {readFileSync,writeFileSync,readdirSync,copyFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const root=process.argv[2]
const db=JSON.parse(readFileSync(join(root,'database/database-2024.json'),'utf8'))
console.log('Data collections',Object.keys(db))
const icons={},sizes={}
mkdirSync('docs/icons',{recursive:true})
for(const file of readdirSync(join(root,'ui_image'))){
 if(!/^[a-zA-Z0-9_-]+\.png$/.test(file))continue
 const name=file.slice(0,-4)
 if(!readFileSync(join(root,'ui_image',file)).subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))continue
 copyFileSync(join(root,'ui_image',file),join('docs/icons',file))
 icons[name]='icons/'+file
}
for(const b of db.buildings){
 const {x,y}=b.sizeInCells||{}
 if(x>0&&x<=32&&y>0&&y<=32)sizes[b.prefabId]=[x,y]
}
for(const key of ['Tile','Ladder','LiquidPump','SandStone','Water'])if(!icons[key])throw Error('Missing '+key)
writeFileSync('docs/atlas.mjs','export const icons='+JSON.stringify(icons)+',sizes='+JSON.stringify(sizes)+'\n')
console.log(Object.keys(icons).length,'icons',Object.keys(sizes).length,'building footprints')
