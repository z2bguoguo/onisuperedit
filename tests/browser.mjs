import {chromium} from 'playwright'
import {fixture} from './fixture.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=createServer(async(req,res)=>{
 const name=req.url.slice(1)||'index.html'
 try{
  if(!/^(?:icons\/[a-zA-Z0-9_-]+\.png|[a-z-]+\.(mjs|css|html))$/.test(name))throw Error()
  const data=await readFile('docs/'+name)
  res.setHeader('Content-Type',name.endsWith('.png')?'image/png':name.endsWith('.mjs')?'text/javascript':name.endsWith('.css')?'text/css':'text/html')
  res.end(data)
 }catch{res.writeHead(404);res.end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',d=>d.accept())
 page.setDefaultTimeout(15000)
 await page.goto('http://127.0.0.1:'+server.address().port)
 await page.setInputFiles('#file',{name:'demo.sav',mimeType:'application/octet-stream',buffer:Buffer.from(await fixture())})
 await page.waitForSelector('#map')
 const layers=page.locator('#layers')
 await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.endsWith('/connection_sprites_Tile_3.png')))
 for(const name of ['水管','电力','气管','自动化','运输','工程','全部','常规']){
  await layers.locator('[data-solo="'+name+'"]').click()
  await layers.locator('[data-solo="'+name+'"].active').waitFor()
 }
 await layers.locator('summary').click()
 const wire=layers.locator('details button').filter({hasText:'电力'})
 await wire.click()
 assert.equal(await wire.getAttribute('aria-pressed'),'true')
 await layers.locator('summary').click()
 await layers.locator('[data-solo="常规"]').click()
 await page.locator('#map').click()
 await page.fill('#mass','12')
 await page.click('#apply')
 await page.waitForSelector('#undo:enabled')
 await page.click('#undo')
 await page.waitForSelector('#redo:enabled')
 await page.locator('nav button').filter({hasText:'建筑'}).click()
 assert.equal(await page.locator('.group').count(),1)
 await page.locator('.group summary input').check()
 await page.getByText('已选 3 项').waitFor()
 await page.locator('.group summary b').click()
 await page.locator('.group[open] .item button').first().waitFor()
 assert.equal(await page.getByText('定位',{exact:true}).count(),3)
 const tile=page.locator('.group img')
 if(await tile.count())await tile.evaluate(el=>el.decode())
 await page.getByText('定位',{exact:true}).first().click()
 await page.waitForSelector('#detail')
 for(const key of ['世界设置','延时回放','日报','复制人']){
  await page.locator('nav button').filter({hasText:key}).click()
  await page.locator('main h2').waitFor()
 }
 await page.locator('.item input').nth(0).check()
 await page.locator('.item input').nth(1).check()
 await page.selectOption('#key','状态.Stress')
 await page.fill('#value input','12.5')
 await page.click('#value button')
 await page.waitForSelector('#undo:enabled')
 assert.equal(await page.inputValue('#value input'),'12.5')
 await page.click('#undo')
 await page.waitForSelector('#redo:enabled')
 await page.click('#redo')
 await page.waitForSelector('#redo:disabled')
 await page.locator('nav button').filter({hasText:'工程'}).click()
 await page.getByText('一键完成全部挖掘与建造').click()
 await page.waitForSelector('.item',{state:'detached'})
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')])
 assert.equal(await download.failure(),null)
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
