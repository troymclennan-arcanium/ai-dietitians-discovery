# Tests the section hearts, name hearts and section notes. Server calls are intercepted, so NO real record is written.
# A separate step posts fictional data to the real endpoint, and deletes it afterwards.
import asyncio, os, json
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4405/ai-dietitians-discovery/")
R = []
def ok(n, c, d=""): R.append(c); print(("PASS " if c else "FAIL ") + n + (" | " + str(d) if d and not c else ""))
async def wake(pg):
    for y in range(0, 32000, 500): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(35)
    await pg.wait_for_timeout(900)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 1440, "height": 900}); pg = await ctx.new_page()
        sent = []; mode = {"fail": False}
        async def route(r):
            body = json.loads(r.request.post_data or "{}"); sent.append(body)
            if mode["fail"]: await r.fulfill(status=500, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"success":false,"error":"Something went wrong. Please try again."}')
            else: await r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body='{"success":true,"id":"x"}')
        await pg.route("**/functions/aidReaction", route)
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1200); await wake(pg)
        # presence
        ids = await pg.evaluate("[...document.querySelectorAll('.fb')].map(e=>e.closest('section').id)")
        ok("7 section feedback bars, one per working section", ids == ["who","stands","voice","serves","voices","name","colour"], ids)
        ok("no bar on the journey tracker, hero or What comes next", not await pg.evaluate("!!document.querySelector('#journey .fb, #top .fb, #next .fb')"))
        n = await pg.evaluate("document.querySelectorAll('.nh').length"); ok("21 name hearts (2+3+2+6+8)", n == 21, n)
        per = await pg.evaluate("""[...document.querySelectorAll('.ncards,.dirs,.snd')].map(g=>g.querySelectorAll('.nh').length)""")
        ok("one heart per name in each group", per == [2,3,2,6,8], per)
        ok("exactly one heart button per name, never two", await pg.evaluate("[...document.querySelectorAll('.ncard,.dir,.sn')].every(e=>e.querySelectorAll('.nh-b').length===1)"))
        ok("heart is not inside the card's expand button", not await pg.evaluate("!![...document.querySelectorAll('.ncard button .nh, .sn button .nh')].length"))
        # name heart on/off, and it must not open or close the card
        card = pg.locator(".ncards.big .ncard").first
        before = await card.get_attribute("class"); hb = card.locator(".nh-b"); await hb.scroll_into_view_if_needed()
        await hb.click(); await pg.wait_for_timeout(500)
        ok("tapping a name heart sends one name_heart level 1 for HAILO", sent and sent[-1].get("kind") == "name_heart" and sent[-1].get("target") == "name:hailo" and sent[-1].get("level") == 1, sent[-1:] )
        ok("heart shows pressed and 'Saved' after the server confirms", await hb.get_attribute("aria-pressed") == "true" and "Saved" in (await card.locator(".nh-s").inner_text()))
        ok("tapping the heart did not expand or collapse the card", (await card.get_attribute("class")) == before, await card.get_attribute("class"))
        await hb.click(); await pg.wait_for_timeout(500)
        ok("tapping again un-hearts: sends level 0", sent[-1].get("level") == 0 and await hb.get_attribute("aria-pressed") == "false", sent[-1])
        # names in other groups
        d = pg.locator(".dir").nth(1).locator(".nh-b"); await d.scroll_into_view_if_needed(); await d.click(); await pg.wait_for_timeout(400)
        ok("DAITA tile heart sends name:daita", sent[-1].get("target") == "name:daita" and sent[-1].get("level") == 1, sent[-1])
        s = pg.locator(".sn").nth(7).locator(".nh-b"); await s.scroll_into_view_if_needed(); await s.click(); await pg.wait_for_timeout(400)
        ok("sound heart (ORVIO) sends name:orvio", sent[-1].get("target") == "name:orvio", sent[-1])
        # section hearts: two levels, exclusive, toggle off
        bar = pg.locator("#name .fb"); await bar.scroll_into_view_if_needed()
        await bar.get_by_role("button", name="Love this", exact=True).click(); await pg.wait_for_timeout(400)
        ok("Love this sends section:name level 1", sent[-1].get("kind") == "section_heart" and sent[-1].get("target") == "section:name" and sent[-1].get("level") == 1, sent[-1])
        await bar.get_by_role("button", name="Really love this").click(); await pg.wait_for_timeout(400)
        pr = await bar.locator(".fb-h").evaluate_all("els=>els.map(e=>e.getAttribute('aria-pressed'))")
        ok("Really love this sends level 2 and replaces Love this", sent[-1].get("level") == 2 and pr == ["false","true"], pr)
        await bar.get_by_role("button", name="Really love this").click(); await pg.wait_for_timeout(400)
        ok("tapping the chosen level again clears it (level 0)", sent[-1].get("level") == 0, sent[-1])
        # comment is tied to ITS section, and the name is remembered across bars
        await bar.get_by_label("Your name").fill("TEST Fictional Reviewer")
        await bar.get_by_label("Your notes on the name").fill("TEST fictional note about the name section.")
        await bar.get_by_role("button", name="Save note").click(); await pg.wait_for_timeout(500)
        ok("note saves against section:name with its label and the reviewer", sent[-1].get("kind") == "section_comment" and sent[-1].get("target") == "section:name" and sent[-1].get("target_label") == "The name" and sent[-1].get("reviewer") == "TEST Fictional Reviewer" and "name section" in sent[-1].get("comment",""), sent[-1])
        ok("success message shown and the box is cleared", "Saved" in await bar.locator(".fb-msg").inner_text() and await bar.locator("textarea").input_value() == "")
        v = pg.locator("#voice .fb"); await v.scroll_into_view_if_needed()
        ok("reviewer name carries to another section", await v.get_by_label("Your name").input_value() == "TEST Fictional Reviewer")
        await v.get_by_label("Your notes on personality and voice").fill("TEST fictional note about voice.")
        await v.get_by_role("button", name="Save note").click(); await pg.wait_for_timeout(500)
        ok("a note in another section is tied to THAT section", sent[-1].get("target") == "section:voice", sent[-1].get("target"))
        # empty note refused locally
        c = len(sent); await v.get_by_role("button", name="Save note").click(); await pg.wait_for_timeout(300)
        ok("an empty note is refused and nothing is sent", len(sent) == c and "write a note" in (await v.locator(".fb-msg").inner_text()).lower())
        # honest failure
        mode["fail"] = True; w = pg.locator("#stands .fb"); await w.scroll_into_view_if_needed()
        await w.get_by_role("button", name="Love this", exact=True).click(); await pg.wait_for_timeout(500)
        ok("failed heart save says 'Not saved' and does NOT stay pressed", "Not saved" in await w.locator(".fb-st").inner_text() and await w.get_by_role("button", name="Love this", exact=True).get_attribute("aria-pressed") == "false")
        await w.get_by_label("Your notes on what it stands for").fill("TEST note that will fail to save")
        await w.get_by_role("button", name="Save note").click(); await pg.wait_for_timeout(500)
        ok("failed note says it was not saved and KEEPS the text", "wrong" in (await w.locator(".fb-msg").inner_text()).lower() or "not saved" in (await w.locator(".fb-msg").inner_text()).lower())
        ok("failed note keeps what the reviewer typed", "will fail to save" in await w.locator("textarea").input_value())
        hb2 = pg.locator(".ncards").nth(1).locator(".ncard").first.locator(".nh-b"); await hb2.scroll_into_view_if_needed(); await hb2.click(); await pg.wait_for_timeout(500)
        ok("failed name heart reverts and says 'Not saved'", await hb2.get_attribute("aria-pressed") == "false" and "Not saved" in await pg.locator(".ncards").nth(1).locator(".ncard").first.locator(".nh-s").inner_text())
        # keyboard
        mode["fail"] = False; k = pg.locator(".ncards").nth(2).locator(".ncard").first.locator(".nh-b"); await k.scroll_into_view_if_needed(); await k.focus(); await pg.keyboard.press("Enter"); await pg.wait_for_timeout(500)
        ok("a heart works from the keyboard (Enter)", sent[-1].get("kind") == "name_heart" and sent[-1].get("level") == 1, sent[-1])
        ok("no page errors", not errs, errs[:2]); await b.close()
    bad = R.count(False); print(f"\n{len(R)-bad}/{len(R)} passed"); raise SystemExit(1 if bad else 0)
asyncio.run(main())
