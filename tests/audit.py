# What a visitor actually sees. For every chapter: scroll through its full height, then measure real boxes,
# opacity, overflow and hydration. Fails loudly on anything hidden, collapsed, clipped or sideways-scrolling.
import asyncio, os, sys
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4401/"); W = int(os.environ.get("W", "1440")); H = int(os.environ.get("H", "900"))
SEC = "header.hero, section.jny, section.chap"
JS = """()=>{
 const bad=[];const secs=[...document.querySelectorAll('header.hero, section.jny, section.chap')];
 secs.forEach((s,si)=>{const id=s.id||('sec'+si);
  s.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd,button,blockquote,small,.k,.v').forEach(e=>{
   const txt=(e.innerText||'').trim(); if(!txt) return;
   const b=e.getBoundingClientRect(); const cs=getComputedStyle(e);
   if(cs.display==='none'||cs.visibility==='hidden') return;
   let o=1,n=e,hid=false;while(n&&n!==document.body){const c=getComputedStyle(n);o*=+c.opacity;if(c.display==='none')hid=true;n=n.parentElement}
   if(hid) return;
   const t=cs.transform; 
   if(b.width<2||b.height<2) bad.push(id+' COLLAPSED '+e.tagName+' "'+txt.slice(0,28)+'"');
   else if(o<0.9) bad.push(id+' FAINT('+o.toFixed(2)+') '+e.tagName+' "'+txt.slice(0,28)+'"');
   if(/matrix\\(0, 0, 0, 0/.test(t)) bad.push(id+' ZEROSCALE '+e.tagName);
   if(b.right>innerWidth+2||b.left<-2) bad.push(id+' OFFSCREEN-X '+e.tagName+' "'+txt.slice(0,24)+'" '+Math.round(b.left)+'..'+Math.round(b.right));
  })});
 return {bad:[...new Set(bad)],docW:document.documentElement.scrollWidth,vw:innerWidth,secs:secs.length}}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": W, "height": H})
        errs = []; pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:140])); pg.on("console", lambda m: errs.append("CONSOLE " + m.text[:120]) if m.type == "error" else None)
        fails = []; pg.on("requestfailed", lambda r: fails.append(r.url[:80]) if "fonts.g" not in r.url else None)
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
        n = await pg.evaluate("document.querySelectorAll('%s').length" % SEC)
        for k in range(n):
            await pg.evaluate("(k)=>document.querySelectorAll('%s')[k].scrollIntoView()" % SEC, k); await pg.wait_for_timeout(700)
            hh = await pg.evaluate("(k)=>document.querySelectorAll('%s')[k].getBoundingClientRect().height" % SEC, k)
            for off in range(0, int(hh), max(240, H // 2)):
                await pg.evaluate("([k,o])=>{const s=document.querySelectorAll('%s')[k];window.scrollTo(0,window.scrollY+s.getBoundingClientRect().top+o)}" % SEC, [k, off]); await pg.wait_for_timeout(420)
            await pg.wait_for_timeout(900)
        r = await pg.evaluate(JS)
        print(f"{W}x{H}: sections {r['secs']} | problems {len(r['bad'])} | page width {r['docW']} vs viewport {r['vw']} | errors {len(errs)} | failed requests {len(fails)}")
        for x in r["bad"][:14]: print("   ", x)
        for e in errs[:5]: print("   ", e)
        for f in fails[:5]: print("    REQFAIL", f)
        await b.close()
        return 1 if (r["bad"] or errs or fails or r["docW"] > r["vw"] + 2) else 0
sys.exit(asyncio.run(main()))
