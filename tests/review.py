# The review form, end to end. Every submission uses FICTIONAL data and is_test. Real network calls are INTERCEPTED here
# so the test suite itself never writes to the real database. The live write path is tested separately, once, on purpose.
import asyncio, os, json
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4403/")
async def main():
    ok = lambda t, c, x="": print(("PASS " if c else "FAIL "), t, x)
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={"width": 1440, "height": 900})
        sent = []; mode = {"v": "ok"}
        async def route(r):
            req = r.request
            if req.method == "OPTIONS": await r.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST"}); return
            sent.append(json.loads(req.post_data or "{}"))
            if mode["v"] == "ok": await r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"success":true,"id":"t1"}')
            elif mode["v"] == "bad": await r.fulfill(status=400, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"success":false,"error":"Please choose an option or add a comment for at least one section."}')
            else: await r.abort()
        await pg.route("**/functions/aidColourReview", route)
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1500)
        for y in range(0, 20000, 500): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(70)
        await pg.evaluate("document.querySelector('#review').scrollIntoView()"); await pg.wait_for_timeout(1500)
        ok("three parts, each with the three agreed choices", await pg.evaluate("[...document.querySelectorAll('.rv-part')].map(f=>[...f.querySelectorAll('.rv-opt span')].map(s=>s.textContent))") == [["Approve direction", "Not approved / revise", "Provide thoughts / feedback"]] * 3)
        ok("each part has its own comment box", await pg.evaluate("document.querySelectorAll('.rv-part textarea').length") == 3)
        ok("scope line says working direction only, and the privacy line says where answers go", await pg.evaluate("(()=>{const t=document.querySelector('.rv').innerText;return /working colour direction only/.test(t)&&/not an approval of a name or a logo/.test(t)&&/stored privately/.test(t)&&/not stored in the public repository/.test(t)})()"))
        # 1 empty submit is refused in the page and sends nothing
        await pg.click(".rv-send"); await pg.wait_for_timeout(500); ok("empty submit refused with a clear message, nothing sent", len(sent) == 0 and "at least one part" in await pg.inner_text(".rv-err"))
        # 2 a real fictional review
        await pg.click(".rv-part:nth-of-type(1) .rv-opt:nth-child(1)"); await pg.fill("#c-corporate", "TEST fictional comment on corporate."); await pg.click(".rv-part:nth-of-type(3) .rv-opt:nth-child(3)")
        await pg.fill(".rv-who label:nth-child(1) input", "TEST Fictional Reviewer"); await pg.fill(".rv-who label:nth-child(2) input", "Test only")
        await pg.click(".rv-send"); await pg.wait_for_timeout(900)
        ok("a valid review is sent once with the right fields", len(sent) == 1 and sent[0]["independent_verdict"] == "approve" and sent[0]["together_verdict"] == "thoughts" and sent[0]["corporate_comment"].startswith("TEST") and sent[0]["name"] == "TEST Fictional Reviewer", json.dumps(sent[0])[:150] if sent else "")
        ok("thank-you shown only after the server said success", "has been sent to Arcanium" in await pg.inner_text(".rv-done"))
        # 3 server refusal is shown honestly, no false thanks
        await pg.reload(wait_until="domcontentloaded"); await pg.wait_for_timeout(1200); mode["v"] = "bad"
        for y in range(0, 20000, 500): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(60)
        await pg.evaluate("document.querySelector('#review').scrollIntoView()"); await pg.wait_for_timeout(1200)
        await pg.click(".rv-part:nth-of-type(2) .rv-opt:nth-child(2)"); await pg.click(".rv-send"); await pg.wait_for_timeout(800)
        ok("a server refusal shows its message and NO thank-you", await pg.evaluate("!document.querySelector('.rv-done')") and "at least one section" in await pg.inner_text(".rv-err"))
        # 4 network failure is honest
        mode["v"] = "down"; await pg.click(".rv-send"); await pg.wait_for_timeout(900)
        ok("a network failure says it could not send, and shows NO thank-you", await pg.evaluate("!document.querySelector('.rv-done')") and "could not send" in (await pg.inner_text(".rv-err")).lower())
        # 5 honeypot is sent as a field the server ignores
        ok("hidden trap field is invisible to people", await pg.evaluate("(()=>{const r=document.querySelector('.rv-trap').getBoundingClientRect();return r.left<-1000||r.width<=1})()"))
        # 6 keyboard: radios reachable and selectable with arrows
        await pg.focus(".rv-part:nth-of-type(1) input[type=radio]"); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(200)
        ok("choices work from the keyboard", await pg.evaluate("document.querySelector('.rv-part:nth-of-type(1) input:checked')?.value") in ("approve", "revise", "thoughts"))
        # 7 the endpoint in the page is the private write-only function, and no secret is in the page
        # everything that ships: the built page and every script and style in the build folder
        import glob
        files = glob.glob(os.path.join(os.path.dirname(__file__), "..", "dist", "**", "*.*"), recursive=True)
        allsrc = "\n".join(open(f, encoding="utf-8", errors="ignore").read() for f in files if f.endswith((".html", ".js", ".css", ".json", ".txt")))
        hits = [k for k in ("api_key", "Bearer ", "ghp_", "gho_", "github_pat", "service_role", "GOOGLEDRIVE", "ACCESS_TOKEN") if k in allsrc]
        ok("shipped code holds only the public write-only endpoint, no key or token", "aidColourReview" in allsrc and not hits and len(files) > 5, f"{len(files)} files scanned, hits {hits}")
        await b.close()
asyncio.run(main())
