# Finds text that overlaps other text, or runs past its box, inside the colour chapter at phone widths.
import asyncio, os, json
from playwright.async_api import async_playwright
URL=os.environ.get("URL","http://localhost:4404/ai-dietitians-discovery/")
JS="""()=>{
 const root=document.querySelector('#colour'); const out=[];
 const els=[...root.querySelectorAll('h3,h4,h5,p,span,b,i,li,label,legend,button,.btn,.pr,.pt,.pv,.hx,.rl,.codes,em')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())});
 const R=els.map(e=>({e,r:e.getBoundingClientRect(),t:e.textContent.trim().slice(0,30)}));
 for(let i=0;i<R.length;i++){const a=R[i];
  if(a.r.right>innerWidth+1||a.r.left<-1) out.push({k:'offscreen',t:a.t,l:Math.round(a.r.left),r:Math.round(a.r.right)});
  if(a.e.scrollWidth>a.e.clientWidth+2&&getComputedStyle(a.e).display!=='inline') out.push({k:'overflow',t:a.t,sw:a.e.scrollWidth,cw:a.e.clientWidth});
  for(let j=i+1;j<R.length;j++){const b=R[j]; if(a.e.contains(b.e)||b.e.contains(a.e))continue;
   const w=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left), h=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top);
   if(w>3&&h>3) out.push({k:'overlap',a:a.t,b:b.t,w:Math.round(w),h:Math.round(h)});}}
 return out}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); bad=0
        for w,h in [tuple(map(int,s.split("x"))) for s in os.environ.get("SIZES","360x740").split(",")]:
            pg=await b.new_page(viewport={"width":w,"height":h}); await pg.goto(URL,wait_until="domcontentloaded"); await pg.wait_for_timeout(1200)
            for y in range(0,30000,450): await pg.evaluate("(y)=>window.scrollTo(0,y)",y); await pg.wait_for_timeout(50)
            await pg.wait_for_timeout(900)
            # open the wordmark toggle both ways so every state is checked
            res=[]
            for mode in ("Both","Independent","Corporate"):
                btn=pg.locator(".wms .seg button",has_text=mode)
                if await btn.count(): await btn.first.click(); await pg.wait_for_timeout(250)
                res+= [dict(x,mode=mode) for x in await pg.evaluate(JS)]
            seen=set(); u=[]
            for x in res:
                k=json.dumps({a:x[a] for a in x if a!="mode"},sort_keys=True)
                if k not in seen: seen.add(k); u.append(x)
            bad+=len(u); print(f"{w}px: {len(u)} problems"); [print("   ",x) for x in u[:14]]
            await pg.close()
        await b.close(); print("TOTAL",bad)
asyncio.run(main())
