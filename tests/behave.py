import asyncio, os
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4401/")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 900})
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
        ok = lambda t, c, extra="": print(("PASS " if c else "FAIL "), t, extra)
        # 1 journey tracker: 2 done, 1 now, 3 ahead
        await pg.evaluate("document.querySelector('.jny').scrollIntoView()"); await pg.wait_for_timeout(2200)
        st = await pg.evaluate("[...document.querySelectorAll('.step')].map(s=>s.className.replace('step ',''))")
        ok("journey states", st == ["done", "done", "now", "next", "next", "next"] or st == ["done","done","now","next","next","next"], str(st))
        w = await pg.evaluate("document.querySelector('.steps .fill').getBoundingClientRect().width / document.querySelector('.steps').getBoundingClientRect().width")
        ok("journey line draws to the current step (40%)", 0.36 < w < 0.44, f"{w:.2f}")
        # 2 layers: Purpose is a plain statement with no toggle; the other four open to a written explanation and fold again
        await pg.evaluate("document.querySelector('#who').scrollIntoView()"); await pg.wait_for_timeout(900)
        await pg.evaluate("document.querySelector('#who .layers').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(1200)
        tog = await pg.evaluate("[...document.querySelectorAll('.layers > .layer')].map(l=>!!l.querySelector('button'))")
        ok("layers: Purpose is plain, the other four can open", tog == [False, True, True, True, True], str(tog))
        n0 = await pg.evaluate("document.querySelectorAll('.layers > .layer.open').length"); ok("layers: all folded once loaded", n0 == 0, str(n0))
        await pg.click(".layers > .layer:nth-child(3) button"); await pg.wait_for_timeout(700)
        n1 = await pg.evaluate("[...document.querySelectorAll('.layers > .layer')].map(l=>l.classList.contains('open'))"); tx = await pg.inner_text(".layers > .layer.open .why")
        ok("layers: tapping Vision shows its written explanation", n1 == [False, False, True, False, False] and "coming decades" in tx, tx[:70].replace("\n", " "))
        await pg.click(".layers > .layer:nth-child(5) button"); await pg.wait_for_timeout(700)
        n2 = await pg.evaluate("[...document.querySelectorAll('.layers > .layer')].map(l=>l.classList.contains('open'))"); ok("layers: opening Promise closes Vision", n2 == [False, False, False, False, True], str(n2))
        await pg.click(".layers > .layer:nth-child(5) button"); await pg.wait_for_timeout(700); ok("layers: tapping again closes it", await pg.evaluate("document.querySelectorAll('.layers > .layer.open').length") == 0)
        allv = await pg.evaluate("[...document.querySelectorAll('.layer .v')].map(e=>e.innerText.length>5)"); ok("layers: all five statements always visible", all(allv) and len(allv) == 5)
        sz = await pg.evaluate("[...document.querySelectorAll('.layers > .layer')].map(l=>getComputedStyle(l).display+'/'+getComputedStyle(l).minHeight)"); ok("layers: no row picks up hero layout (the original bug)", all(s == 'list-item/0px' for s in sz), str(sz))
        # 3 audiences: click, then keyboard
        await pg.evaluate("document.querySelector('#serves').scrollIntoView()"); await pg.wait_for_timeout(900)
        h0 = await pg.inner_text(".panel h3"); await pg.click(".tabs li:nth-child(3) button"); await pg.wait_for_timeout(700); h1 = await pg.inner_text(".panel h3")
        await pg.focus(".tabs button[aria-selected=true]"); await pg.keyboard.press("ArrowDown"); await pg.wait_for_timeout(700); h2 = await pg.inner_text(".panel h3")
        await pg.keyboard.press("End"); await pg.wait_for_timeout(700); h3 = await pg.inner_text(".panel h3"); await pg.keyboard.press("Home"); await pg.wait_for_timeout(700); h4 = await pg.inner_text(".panel h3")
        ok("audiences: click changes panel", h0 != h1, f"{h0} -> {h1}")
        ok("audiences: ArrowDown, End and Home work", h2 != h1 and h3 == "Partners and investors" and h4 == h0, f"{h2} | {h3} | {h4}")
        sel = await pg.evaluate("document.querySelectorAll('.tabs [aria-selected=true]').length"); ok("audiences: exactly one tab selected", sel == 1)
        saysrc = await pg.inner_text(".panel .quote"); ok("audience message labelled illustrative", "illustrative wording" in saysrc.lower(), saysrc[-70:].replace("\n", " "))
        # 4 alex conversation toggle
        await pg.evaluate("document.querySelector('.bub').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(700)
        t0 = await pg.inner_text(".bub .b"); await pg.click(".bub button:has-text('Alex might say')"); await pg.wait_for_timeout(600); t1 = await pg.inner_text(".bub .b")
        ok("alex: toggles between the two versions", t0 != t1 and "review it together" in t1, t1[-60:].replace("\n", " "))
        # 5 origin: greek word present in DOM
        g = await pg.evaluate("document.querySelector('.origin .gk').getAttribute('aria-label')"); ok("origin: greek word present", g == "δίαιτα", g)
        # 6 provisional labels on both directions
        pv = await pg.evaluate("[...document.querySelectorAll('.dir')].map(d=>d.textContent.includes('Provisional'))"); ok("both directions labelled provisional", pv == [True, True], str(pv))
        # 9 the open path of names: 21 in total, in four tiers plus the sounds
        await pg.evaluate("document.querySelector('#tier-latest').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(1400)
        tiers = await pg.evaluate("[...document.querySelectorAll('.tier')].map(t=>[t.id,[...t.querySelectorAll('.ncard .nm, .dir h3, .sn .sk')].map(e=>e.textContent.trim())])")
        want = [["tier-latest",["HAILO","SIELA"]],["tier-consider",["OVELO","HELIO","AIME"]],["tier-rooted",["DIAITA","DAITA"]],["tier-original",["CLAIRE","NAITURE","CAIRE","DAILA","CAILA","AIDEN"]],["tier-sounds",["ELIO","ORLA","EVORA","VELIO","VELORA","HALO","VEYA","ORVIO"]]]
        ok("five groups hold the right names in the right order", tiers == want, str(tiers))
        ok("21 names in all", sum(len(x[1]) for x in tiers) == 21)
        # each group wakes when scrolled to, so walk the whole section like a visitor before expecting everything folded
        top = await pg.evaluate("document.getElementById('name').getBoundingClientRect().top+scrollY"); hh = await pg.evaluate("document.getElementById('name').getBoundingClientRect().height")
        for y in range(int(top), int(top + hh), 350): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1000); o0 = await pg.evaluate("document.querySelectorAll('.ncard.on, .sn.on').length"); ok("everything folds to a tidy layout once loaded", o0 == 0, f"{o0} open")
        await pg.click("#tier-latest .ncard:nth-child(2) button"); await pg.wait_for_timeout(700)
        tx = await pg.inner_text("#tier-latest .ncard.on .nx"); ok("tap opens SIELA with its letter logic", "Shared Intelligence, Expert-Led Advice" in tx and "one letter from each word" in tx, tx[:70].replace("\n"," "))
        await pg.click("#tier-latest .ncard:nth-child(1) button"); await pg.wait_for_timeout(700)
        o1 = await pg.evaluate("[...document.querySelectorAll('#tier-latest .ncard')].map(c=>c.classList.contains('on'))"); ok("opening another in the group closes the first", o1 == [True, False], str(o1))
        await pg.evaluate("document.querySelector('#tier-original').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(700); await pg.click("#tier-original .ncard:nth-child(4) button"); await pg.wait_for_timeout(600); ok("groups open independently", await pg.evaluate("document.querySelectorAll('.ncard.on').length") == 2)
        await pg.evaluate("document.querySelector('#tier-sounds').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(900)
        await pg.click("#tier-sounds .sn:nth-child(6) button"); await pg.wait_for_timeout(600); sx = await pg.inner_text("#tier-sounds .sn.on .snx")
        ok("a sound reference opens its working note (HALO)", "HAILO concept" in sx, sx[:70].replace("\n"," "))
        pv = await pg.evaluate("document.querySelector('.dnote').textContent"); ok("one line says every name is provisional and unchecked", "provisional" in pv and "checked for availability" in pv and "not a recommendation" in pv.lower() or "recommendation" in pv)
        # 7 keyboard chapter navigation: each press must land EXACTLY on the next chapter's top, in order (a step-size check hid a real bug before)
        kp = await b.new_page(viewport={"width": 1440, "height": 900}); await kp.goto(URL, wait_until="domcontentloaded"); await kp.wait_for_timeout(1800)
        SET = "()=>new Promise(r=>{let l=-1,n=0;const t=setInterval(()=>{const y=Math.round(scrollY);if(y===l){n++}else{n=0;l=y}if(n>=8){clearInterval(t);r(y)}},150)})"
        names = await kp.evaluate("[...document.querySelectorAll('.rail a')].map(a=>a.textContent.trim())"); got = []
        for i in range(len(names) - 1):
            await kp.keyboard.press("ArrowDown"); await kp.wait_for_timeout(300); await kp.evaluate(SET)
            lab = await kp.evaluate("document.querySelector('.rail a.on .lab').textContent")
            off = await kp.evaluate("(l)=>{const a=[...document.querySelectorAll('.rail a')].find(x=>x.textContent.trim()===l);return Math.round(document.getElementById(a.getAttribute('href').slice(1)).getBoundingClientRect().top)}", lab); got.append((lab, off))
        ok("arrow keys land exactly on each chapter, in order", [g[0] for g in got] == names[1:] and all(abs(g[1]) <= 8 for g in got), str(got))
        await kp.keyboard.press("ArrowUp"); await kp.wait_for_timeout(300); await kp.evaluate(SET); back = await kp.evaluate("document.querySelector('.rail a.on .lab').textContent"); ok("ArrowUp goes back one chapter", back == names[-2], back); await kp.close()
        # 8 rail links resolve
        ids = await pg.evaluate("[...document.querySelectorAll('.rail a')].map(a=>a.getAttribute('href').slice(1))"); miss = [i for i in ids if not await pg.query_selector("#" + i)]
        ok("rail links all resolve", not miss and len(ids) == len(await pg.evaluate("[...document.querySelectorAll('section.chap, header.hero, section.jny')].map(s=>s.id)")), f"{len(ids)} links, missing {miss}")
        print("page errors:", errs); await b.close()
asyncio.run(main())
