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

// The full canvas includes overhang. Its center is registered to one grid cell.
const tiles={},parts={},ports={},rects={},phases={}
function copySprite(dir,key,file){
 if(!/^[A-Za-z0-9_-]+$/.test(key)||!/^[A-Za-z0-9_-]+$/.test(file))throw Error('Invalid sprite path')
 const path=join(root,dir,key,file+'.png')
 if(readFileSync(path).readUInt32BE(0)!==0x89504e47)throw Error('Invalid PNG '+path)
 const out='icons/'+dir+'_'+key+'_'+file+'.png'
 copyFileSync(path,join('docs',out))
 return out
}
for(const b of db.buildings){
 const key=b.prefabId
 if(b.connectionSprites){
  const {x,y}=b.connectionScale||{x:1,y:1}
  tiles[key]={x,y,urls:Array.from({length:16},(_,mask)=>copySprite('connection_sprites',key,String(mask)))}
 }
 if(b.iconParts?.length)parts[key]=b.iconParts.map(p=>({...p,url:copySprite('icon_parts',key,p.name)}))
 if(b.utilities?.length)ports[key]=b.utilities
 if(b.uiImageRect)rects[key]=b.uiImageRect
}
for(const e of db.elements)phases[e.id]=[e.state,e.maxMass,e.color]
for(const key of ['Tile','Wire','LiquidConduit','GasConduit','LogicWire'])if(!tiles[key])throw Error('No map tiles for '+key)
console.log('Map tiles',Object.keys(tiles).length,'parts',Object.keys(parts).length,'examples',JSON.stringify([parts.Ladder,ports.LiquidPump,phases.Water,phases.Oxygen,phases.SandStone,rects.LiquidPump]))
writeFileSync('docs/world-art.mjs','export const art='+JSON.stringify({tiles,parts,ports,rects,phases})+'\n')
