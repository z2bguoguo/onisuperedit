import {containers,stockModels,changeStock} from './core.mjs'
import {title,icon} from './visual.mjs'
export function stockRows(s,tab){
 const boxes=containers(s)
 if(tab==='仓储')return boxes.map(box=>{
  const {o,index,slot,items,error}=box
  return {index,box,name:o.name,x:o.x,y:o.y,detail:error?'格式未知':('容器 '+slot+' · '+items.length+' 项'),fields:[]}
 })
 return boxes.flatMap(box=>box.items.map(item=>{
  const {o,slot}=box,units=item.fields.find(f=>f.path==='Units')?.v
  return {name:item.name,x:o.x,y:o.y,box,item,fields:item.fields,detail:title(o.name)+' #'+slot+' · '+(units==null?'未知数量':+units.toFixed(6))}
 })).map((row,index)=>({...row,index}))
}
export function stockPanel({s,chosen,tab,aside,action,commit,toast,open}){
 const boxes=[...new Set(chosen.map(r=>r.box))]
 const selected=chosen.map(r=>r.item).filter(Boolean)
 const models=stockModels(s,containers(s))
 if(boxes.some(b=>b.error)){aside.append('有无法解析的储存组件，已禁止写入。');return}
 const summary=document.createElement('div');summary.className='contents'
 aside.append(summary)
 for(const b of boxes){
  const details=document.createElement('details'),caption=document.createElement('summary')
  caption.textContent=title(b.o.name)+' ('+Math.floor(b.o.x)+', '+Math.floor(b.o.y)+') · 容器 '+b.slot+' · '+b.items.length+' 项'
  details.open=boxes.length<4;details.append(caption)
  for(const item of b.items){
   const button=document.createElement('button')
   button.className=selected.includes(item)?'active':''
   button.innerHTML=icon(item.name)
   button.append(title(item.name)+' × '+Number((item.fields.find(f=>f.path==='Units')?.v||0).toFixed(6)))
   button.onclick=()=>open([item]);details.append(button)
  }
  summary.append(details)
 }
 if(tab==='仓储')action('选择这些容器的内容物',()=>open(boxes.flatMap(b=>b.items)))
 const info=document.createElement('p')
 info.textContent='每份数量使用存档单位。添加和替换不会检查建筑配方、过滤条件或剩余容量。'
 const select=document.createElement('select'),amount=document.createElement('input')
 select.setAttribute('aria-label','物品类型');amount.setAttribute('aria-label','每份数量')
 select.add(new Option('选择物品类型',''))
 for(const key of [...models.keys()].sort((a,b)=>title(a).localeCompare(title(b),'zh')))select.add(new Option(title(key),key))
 amount.type='number';amount.value='1';amount.min='0';amount.step='any'
 aside.append(info,select,'每份数量',amount)
 function change(op,label){
  const write=op==='add'||op==='replace',model=models.get(select.value),qty=+amount.value
  if(write&&(!model||!qty||qty<0))return toast('请选择物品并指定正数数量')
  const desc=label+(write?' · '+title(model.name)+' × '+qty:'')+' · '+boxes.length+' 个容器'
  if(confirm(desc+'。本次将改动 '+(op==='add'?boxes.length:op==='clear'?boxes.reduce((n,b)=>n+b.items.length,0):selected.length)+' 条记录。请检查容器用途和容量。'))commit(desc,()=>changeStock(s,boxes,op,model,qty,selected),true)
 }
 if(tab==='仓储'){
  action('每个容器添加一份',()=>change('add','添加物品'),'primary')
  action('清空选中容器',()=>change('clear','清空容器'),'danger')
 }else{
  action('替换选中物品',()=>change('replace','替换内容物'))
  action('移除选中物品',()=>change('remove','移除内容物'),'danger')
 }
}
