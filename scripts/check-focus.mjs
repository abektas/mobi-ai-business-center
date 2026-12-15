import puppeteer from 'puppeteer-core'
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu']})
const p=await b.newPage(); await p.setViewport({width:1440,height:1000})
await p.goto('http://localhost:4173/?page=overview',{waitUntil:'networkidle2'})
const seen=[]
for(let i=0;i<8;i++){
  await p.keyboard.press('Tab')
  const info=await p.evaluate(()=>{
    const el=document.activeElement
    const cs=getComputedStyle(el)
    return {
      tag:el.tagName,
      label:(el.getAttribute('aria-label')||el.textContent||'').trim().slice(0,28),
      outline:cs.outlineStyle,
      shadow:cs.boxShadow,
    }
  })
  const visible = info.outline!=='none' || (info.shadow && info.shadow!=='none')
  seen.push({...info, visible})
}
console.log(JSON.stringify(seen,null,1))
console.log('odak halkası görünen:', seen.filter(x=>x.visible).length + '/' + seen.length)
// mobil menü
await p.setViewport({width:390,height:844})
await p.goto('http://localhost:4173/?page=overview',{waitUntil:'networkidle2'})
await p.keyboard.press('Tab')
const mob=await p.evaluate(()=>{
  const el=document.activeElement; const cs=getComputedStyle(el)
  return {tag:el.tagName,label:(el.getAttribute('aria-label')||'').slice(0,30),outline:cs.outlineStyle,shadow:cs.boxShadow!=='none'}
})
console.log('mobil ilk odak:',JSON.stringify(mob))
await b.close()
