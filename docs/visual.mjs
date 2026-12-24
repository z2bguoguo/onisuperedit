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
const images=new Map()
export function detailLayer({s,state,box,cells,at,mode,markers}){
 const canvas=document.createElement('canvas')
 canvas.id='detail';box.append(canvas)
 const ctx=canvas.getContext('2d')
 let pending=false
 const update=()=>{if(!pending){pending=true;requestAnimationFrame(render)}}
 function picture(name){
  const key=root(name),url=icons[key]
  if(typeof url!=='string')return
  if(!images.has(key)){
   const img=new Image();images.set(key,img);img.src=url
  }
  const img=images.get(key)
  if(img.naturalWidth)return img
  img.onload=update
 }
 function render(){
  pending=false
  if(!box.isConnected)return
  const {z,x,y}=state,w=box.clientWidth,h=box.clientHeight
  canvas.width=w;canvas.height=h
  if(mode.value!=='元素')return
  ctx.translate(x,y);ctx.scale(z,z)
  const left=Math.max(0,Math.floor(-x/z)),right=Math.min(s.w,Math.ceil((w-x)/z))
  const top=Math.max(0,Math.floor(-y/z)),bottom=Math.min(s.h,Math.ceil((h-y)/z))
  if(z>=3){
   for(let j=top;j<bottom;j++)for(let a=left;a<right;a++){
    const i=(s.h-1-j)*s.w+a,c=s.cell(i),key=elements[c.id]
    if(c.mass<=0||cells.has(i))continue
    const seed=(Math.imul(i,2654435761)>>>20)/4096
    const gas=c.mass<10
    ctx.fillStyle=seed>.48?'#ffffff14':'#0000001d'
    ctx.fillRect(a,j,1,1)
    if(!gas){
     const img=picture(key||'')
     if(img){ctx.globalAlpha=.42;ctx.drawImage(img,a,j,1,1);ctx.globalAlpha=1}
     ctx.fillStyle='#20192888';ctx.fillRect(a+.1+seed*.6,j+.15,.15,.1)
     if(j>0&&s.cell(i+s.w).id!==c.id){
      ctx.fillStyle='#ffe4bb99';ctx.fillRect(a,j,1,.12)
     }
    }
   }
  }
  const orders=[]
  for(const [i,items] of at){
   const a=i%s.w,j=s.h-1-Math.floor(i/s.w)
   if(a<left-10||a>right+10||j<top-10||j>bottom+10)continue
   for(const o of items){
    const k=root(o.name),plan=k!==o.name||k==='DigPlacer'
    if(plan&&markers.checked)orders.push([a,j,k])
    if(!plan&&!o.part('BuildingComplete')&&!o.part('Geyser')&&!o.part('CreatureBrain')&&!o.part('Growing')&&!o.part('Uprootable')&&!o.part('MinionIdentity'))continue
    if(plan&&!markers.checked)continue
    const [bw,bh]=sizes[k]||[1,1],dx=a-Math.floor((bw-1)/2),dy=j+1-bh
    const img=picture(k)
    ctx.globalAlpha=plan?.58:1
    if(img)ctx.drawImage(img,dx,dy,bw,bh)
    else if(k==='Ladder'){
     ctx.fillStyle='#d69a52';for(const t of [.1,.75])ctx.fillRect(a+t,j,.15,1)
     ctx.fillRect(a+.1,j+.45,.8,.16)
    }else if(k.includes('Tile')){
     ctx.fillStyle='#473e4b';ctx.fillRect(a,j,1,1);ctx.fillStyle='#be9980';ctx.fillRect(a+.05,j+.05,.9,.8)
    }else if(o.part('MinionIdentity')){
     ctx.fillStyle='#ffbc63';ctx.fillRect(a+.12,j-.6,.76,1.5)
    }
    ctx.globalAlpha=1
   }
  }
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
