import {layerPanel,phase} from './layers.mjs'
import {detailLayer,title,icon} from './visual.mjs'
import {finish,task,vacuum} from './core.mjs'
import {mapTools} from './tools.mjs'
import {biomes,patch,pasteTerrain} from './core.mjs'
const palette={Vacuum:'#101827',Oxygen:'#4e96b2',Water:'#2584da',DirtyWater:'#788745',ContaminatedOxygen:'#849957',CarbonDioxide:'#454964',Hydrogen:'#c16199',ChlorineGas:'#a8c65c',Dirt:'#885947',SandStone:'#c79770',Sand:'#debc7c',IgneousRock:'#84586b',Granite:'#705675',Obsidian:'#523969',Unobtanium:'#27263d',Ice:'#a1e1ef',SlimeMold:'#739547',Algae:'#536e43',Cuprite:'#d67852',GoldAmalgam:'#e2bd57',CrudeOil:'#453044',Magma:'#ff673e',Katairite:'#43435c',SedimentaryRock:'#9c7d60'}
const cn={Vacuum:'真空',Oxygen:'氧气',Water:'水',DirtyWater:'污染水',ContaminatedOxygen:'污染氧',Hydrogen:'氢气',CarbonDioxide:'二氧化碳',ChlorineGas:'氯气',SandStone:'砂岩',Sand:'沙子',Ice:'冰',Dirt:'泥土',Granite:'花岗岩',IgneousRock:'火成岩',Unobtanium:'中子物质',Algae:'藻类',Cuprite:'铜矿',CrudeOil:'原油',Magma:'岩浆'}
export function mapEditor({s,main,commit,check,paint,elements,toast,state,locate}){
 const $=q=>main.querySelector(q),{w,h}=s
 const cells=state.cells??=new Set()
 main.innerHTML=`<div class="grid"><section class="panel"><div class="row controls">
 <select id="mode"><option>元素</option><option>温度</option><option>质量</option><option>病菌</option><option>可见度</option><option>损伤</option><option>生物群系</option></select>
 <select id="tool" hidden><option>框选</option><option>画笔</option><option>连通区域</option><option>全图同元素</option><option>平移</option></select>
 <select id="size"><option value="0">1 × 1</option><option value="1">3 × 3</option><option value="2">5 × 5</option><option value="5">11 × 11</option></select>
 <button id="fit">适配</button><button id="minus">−</button><button id="plus">＋</button><button id="png">PNG</button><button id="inspect">编辑选区</button></div>
 <div id="rail"></div>
 <div id="viewport"><canvas id="map"></canvas></div>
 <div id="hotbar"></div><p id="hover" hidden>滚轮缩放 · 右键拖动 · Shift 追加 · Alt 减选</p>
 </section>
 <aside class="panel" hidden><h3 id="count"></h3><button id="closeEdit">收起面板</button><div id="picked"></div>
 <div class="row"><button id="clear">清空</button><button id="invert">反选</button><button id="objects">查看可见对象</button></div>
 <label><input type="checkbox" id="append"> 保留上次选区</label>
 <hr><h3>编辑地形</h3><div class="muted">留空的字段保持原值。真空会清除温度、质量和病菌。</div>
 <label>替换元素<select id="element"><option value="">保持不变</option></select></label>
 <label>温度（°C）<input type="number" step="any" id="temp" placeholder="−273.15 至 9725.85"></label>
 <label>质量（kg）<input type="number" step="any" id="mass" placeholder="0 至 1,000,000"></label>
 <label>病菌数量<input type="number" id="germs" placeholder="输入 0 消毒"></label>
 <label>可见度<select id="visible"><option value="">保持不变</option><option value="255">揭开迷雾</option><option value="0">隐藏</option></select></label>
 <label>损伤<input type="number" step="any" id="damage" placeholder="0 至 1"></label>
 <button id="apply" class="primary">应用到选区</button><button id="oxygen">填充氧气</button>
 <button id="copy">复制并平移地形</button><button id="dig">清为真空</button><button id="reveal">全图可见</button>
 <details><summary>批量更改生物群系</summary><p>框选相交的区域，使用存档已有的组合替换整个多边形，不改变地形。</p><select id="biome"></select><button id="zone">替换相交群系</button></details>
 </aside></div>`
 const canvas=$('#map'),box=$('#viewport'),ctx=canvas.getContext('2d'),layer=$('#mode'),tool=$('#tool')
 canvas.width=w;canvas.height=h
 layer.value=state.layer||'元素';tool.value=state.tool||'框选'
 const pane=$('aside'),tip=$('#hover')
 $('#inspect').onclick=()=>pane.hidden=!pane.hidden
 $('#closeEdit').onclick=()=>pane.hidden=true
 const rail=$('#rail')
 for(const [key,path] of [
  ['平移','M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4'],
  ['框选','M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M3 11v2M21 11v2M11 3h2M11 21h2'],
  ['连通区域','M8 4C0 7 2 18 10 18S24 10 19 6Q15 2 8 4ZM5 16L3 22'],
  ['全图同元素','M4 20L16 8M7 17l-2-2L16 4l3 3-3 3M5 4v6M2 7h6M18 14v6M15 17h6'],
  ['画笔','M9 14L19 3q4-1 2 3L11 16M9 14Q5 13 5 17L2 21Q12 22 11 16Z']
 ]){
  const b=document.createElement('button')
  b.title=key;b.setAttribute('aria-label',key)
  b.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.7"><path d="'+path+'"/></svg>'
  b.onclick=()=>{tool.value=key;tool.onchange()};rail.append(b)
 }
 function syncTool(){
  for(const b of rail.children)b.classList.toggle('active',b.title===tool.value)
  $('#size').hidden=tool.value!=='画笔'
  box.style.cursor=tool.value==='平移'?'grab':'crosshair'
 }
 syncTool()
 box.onpointerleave=()=>tip.hidden=true
 const ids=new Set(Object.keys(elements).map(Number)),cache=new Map(),at=new Map()
 for(const o of s.objects){
  if(o.x<0||o.x>=w||o.y<0||o.y>=h)continue
  const i=s.at(o);if(!at.has(i))at.set(i,[]);at.get(i).push(o)
 }
 const name=id=>cn[elements[id]]||(elements[id]&&title(elements[id]))||'#'+id
 const shown=layerPanel(main,state,()=>{layer.value='元素';base()})
 const visibleAt=i=>(at.get(i)||[]).filter(shown)
 const redraw=detailLayer({s,state,box,at,cells,mode:layer,shown})
 const complete=document.createElement('button')
 complete.textContent='完成选区工程'
 $('#objects').after(complete)
 complete.onclick=()=>{
  const jobs=[...cells].flatMap(visibleAt).filter(task)
  if(!jobs.length)return toast('选区内没有待完成的挖掘或建造')
  if(confirm('完成选中的 '+jobs.length+' 项工程。挖掘无掉落，建造消耗已送达材料，缺料自动补齐。请用副本试载。'))commit('选区完工 × '+jobs.length,()=>finish(s,jobs),true)
 }
 let zones=[]
 try{zones=biomes(s)}catch{toast('未识别群系，其他地图功能仍可用')}
 const poly=z=>{
  const path=new Path2D()
  for(const [x,y] of z.points)path.lineTo(x,h-y)
  path.closePath()
  return path
 }
 for(const pair of new Set(zones.map(z=>z.zone.v+','+z.index.v))){
  const [type,id]=pair.split(',')
  $('#biome').add(new Option('区域 '+type+' / 群系 '+id,pair))
 }
 $('#zone').disabled=!zones.length
 $('#zone').onclick=()=>{
  const matched=zones.filter(z=>{
   const path=poly(z),xs=z.points.map(p=>p[0]),ys=z.points.map(p=>p[1])
   for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<Math.min(h,Math.ceil(Math.max(...ys)));y++)
    for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<Math.min(w,Math.ceil(Math.max(...xs)));x++)
     if(cells.has(y*w+x)&&ctx.isPointInPath(path,x+.5,h-y-.5))return true
   return false
  })
  if(!matched.length)return toast('选区未覆盖已知群系')
  const [type,id]=$('#biome').value.split(',').map(Number)
  if(confirm('替换 '+matched.length+' 个完整群系区域（可能超出选区），仅修改区域类型与群系编号。继续？'))commit('群系 × '+matched.length,()=>patch(s,matched.flatMap(z=>[[z.zone,type],[z.index,id]])))
 }
 $('#copy').onclick=()=>{
  if(!cells.size)return toast('请先选择地形')
  const dx=prompt('水平偏移格数','1'),dy=prompt('垂直偏移格数','0')
  if(dx&&dy&&Number.isInteger(+dx)&&Number.isInteger(+dy)&&confirm('覆盖目标区域的元素、温度、质量和病菌，不复制对象。继续？'))commit('复制地形 × '+cells.size,()=>pasteTerrain(s,cells,+dx,+dy))
 }
 function base(){
  const mode=state.layer=layer.value
  const visible=s.layers.get('GridVisible'),damage=s.layers.get('GridDamage')
  for(let i=0;i<w*h;i++){
   const {id,temp,mass,germs}=s.cell(i)
   ids.add(id)
   if(!cache.has(id))cache.set(id,palette[elements[id]]||'hsl('+Math.abs(id%360)+' 29% 46%)')
   let color=cache.get(id)
   if(mode==='元素'&&!state.enabled.has(phase(id)))color='#141420'
   if(mode==='温度')color='hsl('+Math.max(0,Math.min(240,210-(temp-260)*2))+' 74% 52%)'
   if(mode==='质量'||mode==='病菌')color='hsl('+(mode==='质量'?186:320)+' 64% '+(6+Math.log10(1+(mode==='质量'?mass:germs))*14)+'%)'
   if(mode==='可见度'&&visible)color='hsl(173 55% '+s.b[visible[0]+i]/3+'%)'
   if(mode==='损伤'&&damage)color='hsl(14 80% '+(5+s.d.getFloat32(damage[0]+4*i,true)*70)+'%)'
   ctx.fillStyle=color;ctx.fillRect(i%w,h-1-Math.floor(i/w),1,1)
  }
  if(mode==='生物群系')for(const z of zones){
   ctx.fillStyle='hsla('+z.zone.v*137+' 55% 54% / 80%)'
   ctx.strokeStyle='#172536';const path=poly(z);ctx.fill(path);ctx.stroke(path)
  }
  state.image=ctx.getImageData(0,0,w,h)
  draw()
 }
 function draw(){
  redraw()
  ctx.putImageData(state.image,0,0);ctx.fillStyle='#95ffe5a0'
  if(layer.value!=='元素')for(const i of cells)ctx.fillRect(i%w,h-1-Math.floor(i/w),1,1)
  const picked=$('#picked')
  picked.replaceChildren()
  if(cells.size===1){
   const i=cells.values().next().value,c=s.cell(i)
   const label=document.createElement('div')
   label.innerHTML=icon(elements[c.id]||'')
   label.append(document.createTextNode(name(c.id)+' · '+c.mass.toFixed(2)+' kg · '+(c.temp-273.15).toFixed(1)+' °C'))
   picked.append(label)
   for(const o of visibleAt(i)){
    const b=document.createElement('button')
    b.innerHTML=icon(o.name);b.append(document.createTextNode(title(o.name)))
    b.onclick=()=>locate([o]);picked.append(b)
   }
  }
  $('#count').textContent='已选 '+cells.size.toLocaleString()+' 格'
 }
 function transform(){redraw();canvas.style.transform='translate('+state.x+'px,'+state.y+'px) scale('+state.z+')'}
 function fit(){state.z=Math.min(box.clientWidth/w,box.clientHeight/h);state.x=(box.clientWidth-w*state.z)/2;state.y=(box.clientHeight-h*state.z)/2;transform()}
 function zoom(f,x=box.clientWidth/2,y=box.clientHeight/2){
  const z=Math.min(55,Math.max(.2,state.z*f))
  state.x=x-(x-state.x)*z/state.z;state.y=y-(y-state.y)*z/state.z;state.z=z;transform()
 }
 $('#fit').onclick=fit;$('#minus').onclick=()=>zoom(.75);$('#plus').onclick=()=>zoom(1.4)
 box.onwheel=e=>{e.preventDefault();const r=box.getBoundingClientRect();zoom(e.deltaY>0?.84:1.2,e.clientX-r.left,e.clientY-r.top)}
 box.oncontextmenu=e=>e.preventDefault()
 let drag
 const point=e=>{
  const r=canvas.getBoundingClientRect()
  return [Math.floor((e.clientX-r.left)/state.z),h-1-Math.floor((e.clientY-r.top)/state.z)]
 }
 const valid=(x,y)=>x>=0&&x<w&&y>=0&&y<h
 function rect(a,b,x,y){
  for(let j=Math.max(0,Math.min(y,b));j<=Math.min(h-1,Math.max(y,b));j++)
   for(let k=Math.max(0,Math.min(x,a));k<=Math.min(w-1,Math.max(x,a));k++)drag.set(j*w+k)
 }
 function brush(x,y){
  const size=+$('#size').value
  rect(x-size,y-size,x+size,y+size);draw()
 }
 box.onpointerdown=e=>{
  const [x,y]=point(e)
  box.setPointerCapture(e.pointerId)
  if(e.button||tool.value==='平移'){drag={pan:true,x:e.clientX-state.x,y:e.clientY-state.y};return}
  if(!valid(x,y))return
  if(!e.shiftKey&&!e.altKey&&!$('#append').checked)cells.clear()
  drag={x,y,set:i=>e.altKey?cells.delete(i):cells.add(i)}
  if(tool.value==='画笔')brush(x,y)
  else if(tool.value==='框选'){drag.before=new Set(cells);rect(x,y,x,y);draw()}
  else{
   const first=y*w+x,id=s.cell(first).id
   if(tool.value==='全图同元素'){
    for(let i=0;i<w*h;i++)if(s.cell(i).id===id)drag.set(i)
   }else{
    const stack=[first],seen=new Set()
    while(stack.length){
     const i=stack.pop()
     if(seen.has(i)||i<0||i>=w*h||s.cell(i).id!==id)continue
     seen.add(i);drag.set(i);stack.push(i+w,i-w)
     if(i%w)stack.push(i-1)
     if(i%w<w-1)stack.push(i+1)
    }
   }
   draw();drag=null
  }
 }
 box.onpointermove=e=>{
  const [x,y]=point(e)
  tip.hidden=true
  if(drag?.pan){state.x=e.clientX-drag.x;state.y=e.clientY-drag.y;transform();return}
  if(!valid(x,y))return
  const i=y*w+x,c=s.cell(i)
  tip.hidden=!!drag
  $('#hover').textContent=x+', '+y+'  ·  '+name(c.id)+'\n'+(c.temp-273.15).toFixed(2)+' °C　'+c.mass.toFixed(3)+' kg　病菌 '+c.germs+'\n'+visibleAt(i).map(o=>title(o.name)).join(' / ')
  if(layer.value==='生物群系'){
   const z=zones.find(t=>ctx.isPointInPath(poly(t),x+.5,h-y-.5))
   if(z)$('#hover').textContent+='　区域 '+z.zone.v+' / 群系 '+z.index.v
  }
  const r=box.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top
  tip.style.left=Math.max(0,px+tip.offsetWidth+18>r.width?px-tip.offsetWidth-14:px+14)+'px'
  tip.style.top=Math.max(0,py+tip.offsetHeight+18>r.height?py-tip.offsetHeight-14:py+14)+'px'
  if(!drag)return
  if(drag.before){cells.clear();for(const j of drag.before)cells.add(j);rect(drag.x,drag.y,x,y);draw()}
  else brush(x,y)
 }
 box.onpointerup=()=>{if(!drag?.pan&&cells.size)pane.hidden=false;drag=null}
 box.onpointercancel=()=>drag=null
 $('#clear').onclick=()=>{cells.clear();draw()}
 $('#invert').onclick=()=>{for(let i=0;i<w*h;i++)cells.has(i)?cells.delete(i):cells.add(i);draw()}
 $('#objects').onclick=()=>{
  const items=[...cells].flatMap(visibleAt)
  if(items.length)locate(items);else toast('选区内没有对象中心点')
 }
 $('#png').onclick=()=>{
  const out=document.createElement('canvas'),d=out.getContext('2d')
  out.width=box.clientWidth;out.height=box.clientHeight
  d.imageSmoothingEnabled=false
  d.drawImage(canvas,state.x,state.y,w*state.z,h*state.z)
  d.drawImage($('#detail'),0,0,out.width,out.height)
  const a=document.createElement('a');a.download='map.png';a.href=out.toDataURL();a.click()
 }
 layer.onchange=base;tool.onchange=()=>{state.tool=tool.value;syncTool()}
 function apply(options,target=cells){
  if(!target.size)return toast('请先选择地形')
  if(!Object.keys(options).length)return toast('请先指定字段')
  if((target.size>500||options.id!=null)&&!confirm('修改 '+target.size+' 格。地形变化不会移除建筑或生成掉落物，可能影响基地运行。继续？'))return
  commit('地图 '+target.size+' 格 · '+Object.keys(options).join(' / '),()=>paint(s,target,options))
 }
 $('#apply').onclick=()=>{
  const options={}
  for(const [id,key] of Object.entries({temp:'temp',mass:'mass',germs:'germs',element:'id',visible:'GridVisible',damage:'GridDamage'})){
   const input=$('#'+id)
   if(input.validity.badInput)return toast('请检查输入值')
   if(input.value!=='')options[key]=+input.value+(id==='temp'?273.15:0)
  }
  apply(options)
 }
 $('#oxygen').onclick=()=>apply({id:-1528777920,mass:1.8,temp:298.15,germs:0})
 $('#dig').onclick=()=>apply({id:vacuum})
 $('#reveal').onclick=()=>apply({GridVisible:255},new Set(Array.from({length:w*h},(_,i)=>i)))
 mapTools({s,main,cells,commit,toast,focus:({x,y,w:width,h:height})=>{
  state.z=Math.min(box.clientWidth/width,box.clientHeight/height)
  state.x=box.clientWidth/2-(x+width/2)*state.z
  state.y=box.clientHeight/2-(h-y-height/2)*state.z
  transform()
 }})
 const hq=s.objects.find(o=>o.name==='Headquarters')
 const home=()=>{
  if(!hq)return fit()
  state.z=Math.min(40,Math.max(16,box.clientWidth/62,box.clientHeight/33))
  state.x=box.clientWidth/2-hq.x*state.z;state.y=box.clientHeight/2-(h-hq.y)*state.z
  transform()
 }
 for(const [key,text,fn] of [
  ['Headquarters','基地',home],
  ['Tile','建造',()=>openPalette('建筑')],['LightBug','动物',()=>openPalette('动物')],
  ['PrickleFlower','植物',()=>openPalette('植物')],['SandStone','物资',()=>openPalette('物资')],
  ['Oxygen','充氧',()=>$('#oxygen').click()],['RockCrusher','挖空',()=>$('#dig').click()],
  ['Ladder','完工',()=>complete.click()]
 ]){
  const b=document.createElement('button');b.innerHTML=icon(key)+text;b.onclick=fn
  $('#hotbar').append(b)
 }
 function openPalette(kind){
  const select=$('#kind')
  if(![...select.options].some(o=>o.value===kind))return toast('存档中没有可用的'+kind+'类型')
  pane.hidden=false;select.value=kind;select.onchange()
  const panel=select.closest('details');panel.open=true;panel.scrollIntoView({block:'nearest'})
 }
 if(!state.z&&!state.focus&&hq)home()
 if(state.focus&&cells.size){
  let l=w,r=0,t=h,b=0
  for(const i of cells){const x=i%w,y=h-1-Math.floor(i/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  state.z=Math.min(38,box.clientWidth/(r-l+8),box.clientHeight/(b-t+8))
  state.x=(box.clientWidth-state.z*(r+l+1))/2
  state.y=(box.clientHeight-state.z*(b+t+1))/2
  state.focus=false
 }
 state.z?transform():fit();base()
 for(const id of [...ids].sort((a,b)=>name(a).localeCompare(name(b),'zh')))$('#element').add(new Option(name(id),id))
}
