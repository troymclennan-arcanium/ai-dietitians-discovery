# Expanding things must grow by the size of their text and no more. Open every expandable item, one at a time, and
# compare the growth with the height of the text that appeared. Flags blank space, side-by-side collapse, and 100vh blowouts.
import asyncio, os, sys
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4402/")
GROUPS = [("spine rows", ".layers > .layer", "button", ".why"),
          ("name cards", ".ncards .ncard", "button", ".nx"),
          ("sound notes", ".snd .sn", "button", ".snx")]
async def main():
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for tag, (w, h) in {"desktop": (1440, 900), "phone": (390, 844)}.items():
            pg = await b.new_page(viewport={"width": w, "height": h}); await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1400)
            for y in range(0, 15000, 500): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(90)   # wake every island
            await pg.wait_for_timeout(1200)
            # wait until every island has hydrated: on a real network the scripts arrive after the HTML, and a click before then does nothing
            try: await pg.wait_for_function("()=>document.querySelectorAll('astro-island[ssr]').length===0", timeout=15000)
            except Exception: print("WARN: some islands had not hydrated after 15s")
            await pg.wait_for_timeout(1500)
            for name, item, trig, panel in GROUPS:
                n = await pg.evaluate("(s)=>document.querySelectorAll(s).length", item)
                for i in range(n):
                    has = await pg.evaluate("([s,t,i])=>!!document.querySelectorAll(s)[i].querySelector(t)", [item, trig, i])
                    if not has: continue
                    await pg.evaluate("([s,i])=>document.querySelectorAll(s)[i].scrollIntoView({block:'center'})", [item, i]); await pg.wait_for_timeout(250)
                    before = await pg.evaluate("([s,i])=>Math.round(document.querySelectorAll(s)[i].getBoundingClientRect().height)", [item, i])
                    await pg.evaluate("([s,t,i])=>document.querySelectorAll(s)[i].querySelector(t).click()", [item, trig, i]); await pg.wait_for_timeout(750)
                    r = await pg.evaluate("""([s,pn,i])=>{const L=document.querySelectorAll(s)[i];const c=getComputedStyle(L);const P=L.querySelector(pn);if(!P)return null;
                        const ps=[...P.querySelectorAll('p,span,.ne')].filter(e=>e.innerText&&e.innerText.trim());const pb=P.getBoundingClientRect(),lb=L.getBoundingClientRect(),tb=L.querySelector('button').getBoundingClientRect();
                        const textH=ps.length?Math.max(...ps.map(e=>e.getBoundingClientRect().bottom))-Math.min(...ps.map(e=>e.getBoundingClientRect().top)):0;
                        return {after:Math.round(lb.height),panelH:Math.round(pb.height),textH:Math.round(textH),display:c.display,minH:c.minHeight,sideBySide:Math.abs(pb.top-tb.top)<6&&pb.left>tb.left+40,vw:innerHeight}}""", [item, panel, i])
                    if r is None:
                        bad += 1; print(f"FAIL {tag:7} {name:11} #{i+1}: no panel found after opening, so it could not be measured"); 
                    if r:
                        grew = r["after"] - before; slack = r["panelH"] - r["textH"]
                        issues = []
                        if r["display"] in ("flex", "grid") and name == "spine rows": issues.append("row became " + r["display"])
                        if r["minH"] not in ("0px", "auto", "normal"): issues.append("min-height " + r["minH"])
                        if r["sideBySide"]: issues.append("panel beside the button")
                        if slack > 70: issues.append(f"{slack}px of blank space in the panel")
                        if r["after"] > r["vw"] * 0.9 and name != "name cards": issues.append("row taller than the screen")
                        if r["textH"] < 20: issues.append("panel holds almost no text")
                        flag = "FAIL" if issues else "ok  "
                        if issues: bad += 1
                        print(f"{flag} {tag:7} {name:11} #{i+1}: grew {grew:4}px, text {r['textH']:4}px, slack {slack:3}px {'; '.join(issues)}")
                    await pg.evaluate("([s,t,i])=>document.querySelectorAll(s)[i].querySelector(t).click()", [item, trig, i]); await pg.wait_for_timeout(450)
            await pg.close()
        await b.close()
    print("TOTAL expandable items with blank-space or layout faults:", bad); return 1 if bad else 0
sys.exit(asyncio.run(main()))
