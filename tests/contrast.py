# WCAG contrast for every visible text element, using its real computed colour and the real background behind it.
import asyncio, os, re
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4401/")
JS = """()=>{
 const lum=(r,g,b)=>{const f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
 const parse=s=>{const m=s.match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(',').map(x=>parseFloat(x));return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}};
 const bgOf=e=>{let n=e;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>0.5)return c;n=n.parentElement}return {r:250,g:250,b:248,a:1}};
 const out=[];const seen=new Set();
 document.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd,button,small,span,b,.k,.v,em,cite').forEach(e=>{
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;
  const b=e.getBoundingClientRect();if(b.width<2||b.height<2)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return;
  let o=1,n=e;while(n&&n!==document.body){o*=+getComputedStyle(n).opacity;n=n.parentElement}
  const fg=parse(cs.color),bg=bgOf(e);if(!fg)return;
  const a=fg.a*o;const mix=(f,b)=>Math.round(f*a+b*(1-a));
  const L1=lum(mix(fg.r,bg.r),mix(fg.g,bg.g),mix(fg.b,bg.b)),L2=lum(bg.r,bg.g,bg.b);
  const ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
  const size=parseFloat(cs.fontSize),bold=parseInt(cs.fontWeight)>=700;const large=size>=24||(size>=18.66&&bold);
  const need=large?3:4.5; const key=cs.color+'|'+bg.r+','+bg.g+','+bg.b+'|'+size+'|'+o.toFixed(2);
  if(ratio<need&&!seen.has(key)){seen.add(key);out.push({t:(e.innerText||'').trim().slice(0,34),ratio:+ratio.toFixed(2),need,size:Math.round(size),col:cs.color,op:+o.toFixed(2)})}
 });return out}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 900})
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
        for _ in range(40): await pg.mouse.wheel(0, 700); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(1200)
        r = await pg.evaluate(JS); print("contrast failures:", len(r))
        for x in r: print("  ", x)
        await b.close()
asyncio.run(main())
