# Tests the single-submission feedback model. The endpoint is intercepted, so NO real record or email is made.
import asyncio, os, json
from playwright.async_api import async_playwright
URL = os.environ.get("URL", "http://localhost:4405/ai-dietitians-discovery/")
R = []
def ok(n, c, d=""): R.append(c); print(("PASS " if c else "FAIL ") + n + (" | " + str(d)[:260] if d and not c else ""))
async def wake(pg):
    for y in range(0, 36000, 500): await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(30)
    await pg.wait_for_timeout(800)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); ctx = await b.new_context(viewport={"width": 1440, "height": 900}); pg = await ctx.new_page()
        sent = []; mode = {"fail": False, "mail": True}
        async def route(r):
            if r.request.method == "OPTIONS": await r.fulfill(status=204, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*"}); return
            body = json.loads(r.request.post_data or "{}"); sent.append(body)
            h = {"access-control-allow-origin": "*"}
            if mode["fail"]: await r.fulfill(status=500, content_type="application/json", headers=h, body='{"success":false,"error":"Something went wrong and your feedback was not sent. Your notes are still saved on this device. Please try again."}')
            else: await r.fulfill(status=200, content_type="application/json", headers=h, body=json.dumps({"success": True, "stored": True, "emailed": mode["mail"]}))
        await pg.route("**/functions/aidFeedbackSubmit", route)
        await pg.route("**/functions/aidReaction", lambda r: sent.append({"OLD_ENDPOINT": True}) or r.abort())
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until="domcontentloaded"); await pg.wait_for_timeout(1200); await wake(pg)
        # presence
        ids = await pg.evaluate("[...document.querySelectorAll('.fb')].map(e=>e.closest('section').id)")
        ok("7 section bars, one per working section", ids == ["who","stands","voice","serves","voices","name","colour"], ids)
        ok("21 name hearts, one per name", await pg.evaluate("document.querySelectorAll('.nh').length") == 21)
        ok("no name field inside any section bar (name is optional and only at the end)", await pg.evaluate("document.querySelectorAll('.fb input[type=text]').length") == 0)
        ok("colour chapter has NO Send button of its own", await pg.evaluate("!document.querySelector('#review .rv-send, #review button[type=submit]')"))
        ok("one final Send button in the Send panel", await pg.evaluate("document.querySelectorAll('.sf-send').length") == 1)
        # interact: hearts + notes + colour
        await pg.locator(".ncards.big .ncard").first.locator(".nh-b").click()
        await pg.locator(".dir").nth(1).locator(".nh-b").click()
        await pg.locator(".sn").nth(7).locator(".nh-b").click()
        bar = pg.locator("#name .fb"); await bar.scroll_into_view_if_needed()
        await bar.get_by_role("button", name="Really love this").click()
        await bar.get_by_label("Your notes on the name").fill("TEST note about the names.")
        v = pg.locator("#voice .fb"); await v.get_by_role("button", name="Love this", exact=True).click(); await v.get_by_label("Your notes on personality and voice").fill("TEST note about voice.")
        rv = pg.locator("#review"); await rv.scroll_into_view_if_needed()
        await rv.get_by_label("Approve direction").nth(0).check(); await rv.get_by_label("Not approved / revise").nth(1).check()
        await rv.locator("textarea").nth(2).fill("TEST colour comment on the two together.")
        await pg.wait_for_timeout(300)
        ok("NOTHING has been sent while the client is hearting and writing", len(sent) == 0, sent)
        ok("old per-tap endpoint is never called", not any(s.get("OLD_ENDPOINT") for s in sent))
        # persistence across a reload
        await pg.reload(wait_until="domcontentloaded"); await pg.wait_for_timeout(1200); await wake(pg)
        ok("a heart survives a reload (HAILO)", await pg.locator(".ncards.big .ncard").first.locator(".nh-b").get_attribute("aria-pressed") == "true")
        ok("Diaita/Daita and ORVIO hearts survive a reload", await pg.locator(".dir").nth(1).locator(".nh-b").get_attribute("aria-pressed") == "true" and await pg.locator(".sn").nth(7).locator(".nh-b").get_attribute("aria-pressed") == "true")
        ok("section heart level survives a reload", await pg.locator("#name .fb-h").nth(1).get_attribute("aria-pressed") == "true" and await pg.locator("#voice .fb-h").nth(0).get_attribute("aria-pressed") == "true")
        ok("notes survive a reload", await pg.locator("#fb-c-name").input_value() == "TEST note about the names." and await pg.locator("#fb-c-voice").input_value() == "TEST note about voice.")
        ok("colour choices and comment survive a reload", await pg.locator("#review input[type=radio]").evaluate_all("els=>els.filter(e=>e.checked).map(e=>e.name+':'+e.value)") == ["v-independent:approve","v-corporate:revise"] and "two together" in await pg.locator("#review textarea").nth(2).input_value())
        # summary is truthful
        await pg.locator("#send").scroll_into_view_if_needed(); await pg.wait_for_timeout(500)
        sm = await pg.locator(".sf-sum b").all_inner_texts()
        ok("summary counts match what was given (2 section hearts, 3 names, 2 notes, 3 colour answers)", sm == ["2","3","2","3"], sm)
        nt = await pg.locator(".sf-names").inner_text()
        ok("hearted names are listed", all(n in nt for n in ["HAILO","DAITA","ORVIO"]), nt)
        # failure keeps the draft
        mode["fail"] = True
        await pg.get_by_role("button", name="Send my feedback").click(); await pg.wait_for_timeout(700)
        ok("a failed send says so plainly", "not sent" in (await pg.locator(".sf-err").inner_text()).lower() or "could not send" in (await pg.locator(".sf-err").inner_text()).lower(), await pg.locator(".sf-err").inner_text())
        ok("a failed send does NOT clear the draft or show the thank-you", await pg.locator("#fb-c-name").input_value() == "TEST note about the names." and await pg.locator(".sf-done").count() == 0)
        # the real send, with an empty name
        mode["fail"] = False; n0 = len(sent)
        await pg.get_by_role("button", name="Send my feedback").click(); await pg.wait_for_timeout(900)
        s = sent[-1] if len(sent) > n0 else {}
        ok("exactly ONE submission is made", len(sent) - n0 == 1, len(sent) - n0)
        ok("name left blank is sent blank and the send still works", s.get("reviewer", None) == "" and await pg.locator(".sf-done").count() == 1)
        ok("section hearts carried (name=2, voice=1)", s.get("section_hearts") == {"name": 2, "voice": 1}, s.get("section_hearts"))
        ok("name hearts carried (hailo, daita, orvio)", sorted(s.get("name_hearts", [])) == ["daita","hailo","orvio"], s.get("name_hearts"))
        ok("notes carried, each against its own section", s.get("section_notes") == {"name": "TEST note about the names.", "voice": "TEST note about voice."}, s.get("section_notes"))
        cv = s.get("colour_verdicts", {})
        ok("colour answers carried", cv.get("independent", {}).get("verdict") == "approve" and cv.get("corporate", {}).get("verdict") == "revise" and "two together" in cv.get("together", {}).get("comment", ""), cv)
        ok("success page shown, no raw error", "Thank you" in await pg.locator(".sf-done").inner_text())
        # after success the draft is cleared on this device
        await pg.reload(wait_until="domcontentloaded"); await pg.wait_for_timeout(1000); await wake(pg)
        ok("after a successful send the saved draft is cleared", await pg.locator("#fb-c-name").input_value() == "" and await pg.locator(".ncards.big .ncard").first.locator(".nh-b").get_attribute("aria-pressed") == "false")
        # empty send refused locally
        c = len(sent); await pg.locator("#send").scroll_into_view_if_needed(); await pg.get_by_role("button", name="Send my feedback").click(); await pg.wait_for_timeout(400)
        ok("sending with nothing added is refused and nothing is posted", len(sent) == c and "nothing to send" in (await pg.locator(".sf-err").inner_text()).lower())
        # REGRESSION: a name typed straight after a reload must stick and be sent
        await pg.reload(wait_until="domcontentloaded"); await pg.wait_for_timeout(900); await wake(pg)
        await pg.locator(".ncards.big .ncard").first.locator(".nh-b").click()
        await pg.reload(wait_until="domcontentloaded"); await pg.wait_for_timeout(500); await wake(pg)
        await pg.locator("#sf-name").fill("TEST After Reload"); await pg.wait_for_timeout(300)
        ok("a name typed right after a reload is kept", await pg.locator("#sf-name").input_value() == "TEST After Reload")
        # a name given is sent, and mail-delayed wording is honest
        await pg.locator("#sf-name").fill("TEST Reviewer"); await pg.locator("#sf-all").fill("TEST closing note")
        mode["mail"] = False; await pg.get_by_role("button", name="Send my feedback").click(); await pg.wait_for_timeout(900)
        ok("a typed name and closing note are sent", sent[-1].get("reviewer") == "TEST Reviewer" and sent[-1].get("overall_note") == "TEST closing note")
        ok("if the email was delayed the page says so honestly", "delayed" in await pg.locator(".sf-done").inner_text())
        # keyboard and errors
        ok("no page errors", not errs, errs[:2]); await b.close()
    bad = R.count(False); print(f"\n{len(R)-bad}/{len(R)} passed"); raise SystemExit(1 if bad else 0)
asyncio.run(main())
