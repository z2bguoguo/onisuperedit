import {icons,sizes} from './atlas.mjs'
import {elements} from './elements.mjs'
const dictionary={}
for(const entry of `Tile 砖块
TilePOI 遗迹砖块
MeshTile 网格砖
CarpetTile 地毯砖
GlassTile 窗户砖
WireBridgeHighWattage 高负荷电线桥
FarmTile 种植砖
GasPermeableMembrane 透气砖
InsulationTile 隔热砖
Headquarters 打印舱
RationBox 口粮箱
POIBunkerExteriorDoor 遗迹外门
Wire 电线
Ladder 梯子
LiquidPumpingStation 手压泵
Door 机械气闸
MineralDeoxidizer 氧气扩散器
ManualGenerator 人力发电机
StorageLocker 储存箱
ResearchCenter 研究站
LiquidConduit 液体管道
FlushToilet 抽水马桶
LiquidPump 液泵
LiquidVent 排液口
WashSink 洗手池
MicrobeMusher 食物压制器
LiquidConduitBridge 液体管桥
ManualPressureDoor 手动气闸
AdvancedResearchCenter 超级计算机
AlgaeHabitat 藻类箱
HighWattageWire 高负荷电线
PowerTransformerSmall 小型变压器
BatteryMedium 巨型电池
CookingStation 电烤炉
Refrigerator 冰箱
FarmStation 农业站
CeilingLight 吸顶灯
BottleEmptier 空瓶器
Electrolyzer 电解器
GasPump 气泵
GasFilter 气体过滤器
GasConduit 气体管道
GasVent 排气口
HydrogenGenerator 氢气发电机
CO2Scrubber 碳素脱离器
Bed 床铺
RockCrusher 碎石机
CraftingTable 制作站
PropGravitasWall 遗迹墙体
OxygenMaskMarker 氧气面罩检查站
OxygenMaskLocker 氧气面罩存放柜
PropGravitasLabWindow 遗迹实验室窗
MassageTable 按摩床
PropGravitasLabWall 遗迹实验室墙
GravitasDoor 遗迹门
GasConduitBridge 气体管桥
WireBridge 电线桥
GasBottler 气体装罐器
PowerControlStation 电力控制站
LiquidBottler 液体装瓶器
AlgaeDistillery 藻类蒸馏器
BottleEmptierGas 空罐器
LiquidFilter 液体过滤器
FirePole 消防滑杆
GasValve 气阀
LogicWire 自动化线
LogicGateAND 与门
LogicSwitch 信号开关
Battery 电池
Checkpoint 检查站
OilWellCap 油井
WaterPurifier 净水器
PetroleumGenerator 石油发电机
DigPlacer 挖掘
Minion 复制人
SandStone 砂岩
SedimentaryRock 沉积岩
Granite 花岗岩
IgneousRock 火成岩
Water 水
Oxygen 氧气
DirtyWater 污染水
Dirt 泥土
Cuprite 铜矿
GoldAmalgam 金汞齐
Copper 铜
Sand 沙子
LightBug 发光虫
PrickleFlower 毛刺花
BasicSingleHarvestPlant 米虱木
GeyserGeneric_steam 低温蒸汽喷孔
GeyserGeneric_hot_steam 蒸汽喷孔
GeyserGeneric_molten_iron 铁火山
GeyserGeneric_salt_water 盐水泉
GeyserGeneric_oil_drip 渗油裂缝
GeyserGeneric_hot_po2 高温污染氧喷孔`.split('\n')){
 const [key,value]=entry.split(' ');dictionary[key]=value
}
const root=name=>name.replace(/UnderConstruction$/,'')
export const title=name=>(name.endsWith('UnderConstruction')?'建造 · ':'')+(dictionary[root(name)]||root(name))
export function icon(name){
 const src=icons[root(name)]
 return typeof src==='string'?'<img loading="lazy" alt="" class="thumb" src="'+src+'">':''
}
export function grouped(list,rows,selected,esc,inspect,locate){
 const types=new Map()
 for(const row of rows){
  const k=row.name
  if(!types.has(k))types.set(k,[])
  types.get(k).push(row)
 }
 list.replaceChildren()
 for(const [k,items] of [...types].sort((a,b)=>b[1].length-a[1].length)){
  const panel=document.createElement('details')
  panel.className='group'
  panel.innerHTML='<summary class="item"><input type="checkbox">'+icon(k)+'<b>'+esc(title(k))+'</b><span></span> ▾</summary><div></div>'
  const box=panel.querySelector('input'),body=panel.lastElementChild
  const count=()=>{
   const n=items.filter(r=>selected.has(r.index)).length
   box.checked=n===items.length;box.indeterminate=n>0&&n<items.length
   panel.querySelector('span').textContent=(n?n+' / ':'')+items.length+' 项'
  }
  count()
  const fill=()=>{
   body.replaceChildren()
   if(!panel.open)return
   for(const r of items){
    const line=document.createElement('div')
    line.className='item'
    line.innerHTML='<label><input type="checkbox"> '+esc(r.detail||title(k))+'</label><span>('+Math.floor(r.x)+', '+Math.floor(r.y)+')</span><button>定位</button>'
    const check=line.querySelector('input');check.checked=selected.has(r.index)
    check.onchange=()=>{check.checked?selected.add(r.index):selected.delete(r.index);count();inspect()}
    line.querySelector('button').onclick=()=>locate(r)
    body.append(line)
   }
  }
  panel.querySelector('summary').onclick=e=>{if(e.target===box)return;e.preventDefault();panel.open=!panel.open;fill()}
  panel.ontoggle=()=>{if(panel.open!==!!body.childElementCount)fill()}
  box.onchange=()=>{for(const r of items)box.checked?selected.add(r.index):selected.delete(r.index);count();fill();inspect()}
  list.append(panel)
 }
}
import {art} from './world-art.mjs'
import {classify,maskFor,networks,phase,portLayer} from './layers.mjs'
const images=new Map(),patterns=new Map()
const colors={'水管':'#4dbaff','电力':'#ffd250','气管':'#ed8f58','运输':'#92e8ac','自动化':'#ed77c6'}
// Seamless eight-cell material swatches, sampled in world space rather than per icon.
function swatch(id){
 if(patterns.has(id))return patterns.get(id)
 const tile=document.createElement('canvas');tile.width=tile.height=192
 const c=tile.getContext('2d')
 let seed=id|0
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const strata=/Rock|Sand|Granite|Dirt|Ice/.test(elements[id])
 for(let k=0;k<290;k++){
  const x=rnd()*192,y=rnd()*192,r=1+rnd()*8
  c.fillStyle=rnd()<.48?'#fff6d520':'#1a0f3136'
  for(const dx of [-192,0,192])for(const dy of [-192,0,192]){
   if(x+dx<-20||x+dx>212||y+dy<-20||y+dy>212)continue
   c.beginPath()
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3
    c.lineTo(x+dx+Math.cos(a)*r*(strata?1.7:1),y+dy+Math.sin(a)*r*.75-Math.cos(a)*r*.35)
   }
   c.fill()
  }
 }
 patterns.set(id,tile);return tile
}
export function detailLayer({s,state,box,cells,at,mode,shown}){
 const canvas=document.createElement('canvas');canvas.id='detail';box.append(canvas)
 const ctx=canvas.getContext('2d'),objects=[]
 let pending=false
 function update(){if(!pending){pending=true;requestAnimationFrame(render)}}
 function picture(url){
  if(typeof url!=='string')return
  if(!images.has(url)){
   const img=new Image();images.set(url,img);img.src=url
  }
  const img=images.get(url)
  if(img.naturalWidth)return img
  if(!img.complete)img.onload=update
 }
 for(const [i,items] of at)for(const o of items){
  const k=root(o.name),kind=classify(o)
  if(!kind)continue
  const mask=maskFor(s,o,i,at),plan=k!==o.name||k==='DigPlacer'
  const rotation=s.fields(o.part('Rotatable')).find(f=>/orientation/i.test(f.path))?.v||0
  const order=plan?9:kind==='砖块'?0:networks.includes(kind)?3:kind==='建筑'?1:2
  objects.push({i,o,k,kind,mask,plan,rotation,order})
 }
 objects.sort((a,b)=>a.order-b.order)
 function terrain(left,right,top,bottom,z){
  if(z<3)return
  const edge=(a,j,b,k,color,width)=>{
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a,j);ctx.lineTo(b,k);ctx.stroke()
  }
  for(let j=top;j<bottom;j++)for(let a=left;a<right;a++){
   const i=(s.h-1-j)*s.w+a,c=s.cell(i),kind=phase(c.id)
   if(!state.enabled.has(kind)||c.mass<=0)continue
   const same=n=>n>=0&&n<s.w*s.h&&s.cell(n).id===c.id
   if(kind==='岩层'){
    ctx.drawImage(swatch(c.id),a%8*24,j%8*24,24,24,a,j,1.005,1.005)
    if(!same(i+s.w))edge(a,j+.07,a+1,j+.07,'#ffe6b97a',.14)
    if(!same(i-s.w))edge(a,j+.91,a+1,j+.91,'#150f267d',.18)
    if(!a||!same(i-1))edge(a+.045,j,a+.045,j+1,'#fff0c934',.09)
    if(a===s.w-1||!same(i+1))edge(a+.94,j,a+.94,j+1,'#17162868',.12)
   }else if(kind==='液体'){
    if(!same(i+s.w)){
     const max=art.phases[elements[c.id]]?.[1]||1000
     const depth=Math.min(.93,Math.max(0,1-c.mass/max))
     ctx.fillStyle='#171d2b';ctx.fillRect(a,j,1.01,depth)
     edge(a,j+depth+.025,a+1,j+depth+.025,'#bbf5ffd6',.065)
    }
    if((i*17)%13===0)edge(a+.18,j+.82,a+.65,j+.82,'#c4ecff55',.045)
   }
  }
 }
 function render(){
  pending=false
  if(!box.isConnected)return
  const {z,x,y,solo}=state,w=box.clientWidth,h=box.clientHeight
  const ratio=Math.min(2,window.devicePixelRatio||1)
  canvas.style.width=w+'px';canvas.style.height=h+'px';canvas.width=w*ratio;canvas.height=h*ratio
  if(mode.value!=='元素')return
  ctx.scale(ratio,ratio);ctx.translate(x,y);ctx.scale(z,z)
  const l=Math.max(0,Math.floor(-x/z)),r=Math.min(s.w,Math.ceil((w-x)/z))
  const t=Math.max(0,Math.floor(-y/z)),b=Math.min(s.h,Math.ceil((h-y)/z))
  terrain(l,r,t,b,z)
  const ports=[],orders=[],overlay=networks.includes(solo)
  for(const {i,o,k,kind,plan,order,mask,rotation} of objects){
   const a=i%s.w,j=s.h-1-Math.floor(i/s.w)
   if(a<l-16||a>r+16||j<t-16||j>b+16)continue
   const visible=shown(o),background=(overlay||solo==='工程')&&!plan&&order<2
   if(!visible&&!background)continue
   if(plan)orders.push([a,j,k])
   if(k==='DigPlacer')continue
   const [bw,bh]=sizes[k]||[1,1],dx=-Math.floor((bw-1)/2),dy=1-bh
   ctx.save();ctx.translate(a+.5,j+.5)
   if(rotation>=1&&rotation<=3)ctx.rotate(rotation*Math.PI/2)
   if(rotation===4)ctx.scale(-1,1)
   if(rotation===5)ctx.scale(1,-1)
   ctx.translate(-.5,-.5)
   if(overlay&&visible)for(const p of art.ports[k]||[]){
    if(portLayer(p.type)!==solo||!p.offset)continue
    const pos=ctx.getTransform().transformPoint({x:.5+p.offset.x,y:.5-p.offset.y})
    ports.push([pos.x,pos.y,[1,3,5,7,9,14].includes(p.type)])
   }
   ctx.globalAlpha=!visible?.22:plan?.58:1
   const tile=art.tiles[k]
   function place(url,rect){
    const img=picture(url)
    if(!img)return
    if(rect)ctx.drawImage(img,dx+rect.x,1-rect.y-rect.h,rect.w,rect.h)
    else ctx.drawImage(img,dx,dy,bw,bh)
   }
   if(tile){
    const img=picture(tile.urls[mask])
    if(img)ctx.drawImage(img,(1-tile.x)/2,(1-tile.y)/2,tile.x,tile.y)
   }else if(art.parts[k]){
    for(const part of art.parts[k])if(!(mask&({left:1,right:2,up:4,down:8}[part.hideWhenConnected]||0)))place(part.url,part.rect)
   }else if(kind==='砖块'){
    ctx.fillStyle='#605463';ctx.fillRect(0,0,1,1);ctx.fillStyle='#c59f80';ctx.fillRect(.04,.04,.92,.85)
   }else if(kind==='复制人'){
    ctx.fillStyle='#ffc872';ctx.beginPath();ctx.arc(.5,-.25,.42,0,Math.PI*2);ctx.fill();ctx.fillRect(.2,.16,.6,.82)
   }else place(icons[k],art.rects[k])
   if(overlay&&kind===solo&&tile){
    ctx.strokeStyle=colors[solo];ctx.lineWidth=.125;ctx.lineCap='round'
    ctx.beginPath()
    for(const [bit,x1,y1] of [[1,0,.5],[2,1,.5],[4,.5,0],[8,.5,1]])if(mask&bit){ctx.moveTo(.5,.5);ctx.lineTo(x1,y1)}
    ctx.stroke();ctx.fillStyle=colors[solo];ctx.fillRect(.4,.4,.2,.2)
   }
   ctx.restore()
  }
  ctx.save();ctx.resetTransform()
  for(const [px,py,out] of ports){
   const size=Math.max(3,Math.min(16,z*.32))*ratio
   ctx.fillStyle=out?'#70f79a':'#fff';ctx.strokeStyle='#1d1730';ctx.lineWidth=ratio
   ctx.beginPath();ctx.arc(px,py,size,0,Math.PI*2);ctx.fill();ctx.stroke()
   ctx.fillStyle='#161029';ctx.font='bold '+size*1.6+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(out?'↑':'↓',px,py)
  }
  ctx.restore()
  for(const [a,j,k] of orders){
   ctx.strokeStyle=k==='DigPlacer'?'#ffe69a':'#9bdbff';ctx.lineWidth=.09
   ctx.strokeRect(a+.06,j+.06,.88,.88)
   if(k==='DigPlacer'){ctx.beginPath();ctx.moveTo(a+.2,j+.8);ctx.lineTo(a+.8,j+.2);ctx.moveTo(a+.28,j+.23);ctx.lineTo(a+.76,j+.71);ctx.stroke()}
  }
  ctx.fillStyle='#9bffe569';ctx.strokeStyle='#fffcce';ctx.lineWidth=.08
  for(const i of cells){const a=i%s.w,j=s.h-1-Math.floor(i/s.w);ctx.fillRect(a,j,1,1);if(z>5)ctx.strokeRect(a,j,1,1)}
 }
 return update
}
