import puppeteer from 'puppeteer-core'
const FILE='file:///home/selam/roller/mobi-ai-business-center/docs/architecture/mimari-sunum.html'
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']})
const p=await b.newPage(); await p.setViewport({width:1280,height:1000}); await p.goto(FILE,{waitUntil:'load'})
const r=await p.evaluate(()=>{
  const res=[]
  document.querySelectorAll('svg').forEach((svg,si)=>{
    const rects=[...svg.querySelectorAll('rect')].map(x=>{const b=x.getBBox();return{x1:b.x,y1:b.y,x2:b.x+b.width,y2:b.y+b.height}})
    svg.querySelectorAll('text').forEach(t=>{
      const tb=t.getBBox(); const tx=tb.x, ty=tb.y+tb.height/2
      // metnin başlangıç noktasını içeren en küçük dikdörtgen = sahibi
      const owners=rects.filter(r=>tx>=r.x1-2&&tx<=r.x2+2&&ty>=r.y1-2&&ty<=r.y2+2)
                .sort((a,c)=>(a.x2-a.x1)*(a.y2-a.y1)-(c.x2-c.x1)*(c.y2-c.y1))
      if(!owners.length) return
      const o=owners[0]
      if(tb.x+tb.width>o.x2+1||tb.y<o.y1-1||tb.y+tb.height>o.y2+1)
        res.push({svg:si,t:t.textContent.trim().slice(0,44),w:Math.round(tb.width),box:Math.round(o.x2-o.x1)})
    })
  })
  return res
})
console.log('kutu dışına taşan metin:', r.length)
r.forEach(x=>console.log(' ',JSON.stringify(x)))
await b.close()
