import {transform,check,join} from './core.mjs'
function crc(b){
 let c=-1
 for(const v of b){
  c^=v
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
 }
 return ~c>>>0
}
export function unpack(b,pattern=/\.sav$/i){
 const d=new DataView(b.buffer,b.byteOffset,b.length),u=p=>d.getUint16(p,true),i=p=>d.getUint32(p,true)
 let p=b.length-22
 while(p>=0&&p>=b.length-65557&&i(p)!==0x06054b50)p--
 check(p>=0&&i(p)===0x06054b50,'ZIP 目录无效')
 const count=u(p+10),entries=[]
 p=i(p+16)
 for(let j=0;j<count;j++){
  check(i(p)===0x02014b50)
  const name=new TextDecoder().decode(b.subarray(p+46,p+46+u(p+28)))
  const method=u(p+10),size=i(p+20),sum=i(p+16),at=i(p+42),flags=u(p+8)
  if(pattern.test(name))entries.push({name,async read(){
   check(!(flags&1)&&[0,8].includes(method)&&i(at)===0x04034b50,'ZIP 压缩方式不支持')
   const start=at+30+u(at+26)+u(at+28),raw=b.subarray(start,start+size)
   const file=method?await transform(raw,false,'deflate-raw'):raw
   check(crc(file)===sum,'ZIP 校验失败')
   return file
  }})
  p+=46+u(p+28)+u(p+30)+u(p+32)
 }
 check(entries.length,'压缩包内没有匹配文件')
 return entries
}
export function archive(b,name){
 const path=new TextEncoder().encode('save_files/'+name+'/'+name+'.sav'),sum=crc(b)
 const header=new Uint8Array(30),dir=new Uint8Array(46),end=new Uint8Array(22)
 const v=a=>new DataView(a.buffer)
 const h=v(header)
 h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,2048,true)
 h.setUint16(12,33,true);h.setUint32(14,sum,true)
 h.setUint32(18,b.length,true);h.setUint32(22,b.length,true);h.setUint16(26,path.length,true)
 dir.set(header.subarray(4),6)
 v(dir).setUint32(0,0x02014b50,true);v(dir).setUint16(4,20,true)
 const e=v(end)
 e.setUint32(0,0x06054b50,true);e.setUint16(8,1,true);e.setUint16(10,1,true)
 e.setUint32(12,46+path.length,true);e.setUint32(16,30+path.length+b.length,true)
 return join([header,path,b,dir,path,end])
}
