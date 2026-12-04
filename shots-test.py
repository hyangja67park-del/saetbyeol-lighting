import asyncio, sys, os
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://hyangja67park-del.github.io/saetbyeol-lighting/"
OUT = "/workspace/work/saetbyeol-lighting/screenshots"
KEY = os.environ.get("GEMINI_TEST_KEY", "")
os.makedirs(OUT, exist_ok=True)


async def settle(pg):
    await pg.evaluate("document.fonts.ready")
    await pg.wait_for_timeout(700)
    h = await pg.evaluate("document.body.scrollHeight")
    y = 0
    while y < h:
        y += 700
        await pg.evaluate(f"window.scrollTo(0,{y})")
        await pg.wait_for_timeout(90)
    await pg.evaluate("window.scrollTo(0,0)")
    await pg.wait_for_timeout(600)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errors = []
        pg = await b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        pg.on("console", lambda m: errors.append(f"console {m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        resp = await pg.goto(URL, wait_until="networkidle")
        print("status", resp.status)
        await settle(pg)
        await pg.screenshot(path=f"{OUT}/pc-hero.png")

        await pg.evaluate("document.querySelector('#preview').scrollIntoView({block:'start'})")
        await pg.wait_for_timeout(800)
        ai_hidden = await pg.evaluate("document.getElementById('studio-ai').hidden")
        keybox_hidden = await pg.evaluate("document.getElementById('gemini-key-box').hidden")
        availability = await pg.evaluate("document.getElementById('ai-availability').textContent")
        print("studio-ai hidden:", ai_hidden, "| keybox hidden:", keybox_hidden, "| availability:", availability.strip())
        await pg.screenshot(path=f"{OUT}/pc-studio.png")

        if KEY:
            await pg.fill("#gemini-key-input", KEY)
            await pg.click("#gemini-key-save")
            await pg.wait_for_timeout(300)
            print("after save note:", (await pg.inner_text("#gemini-key-note")).strip())
            await pg.click("#use-example")
            await pg.wait_for_timeout(500)
            await pg.check("#ai-photo-consent")
            await pg.click("#show-ai-result")
            for _ in range(60):
                await pg.wait_for_timeout(2000)
                status = (await pg.inner_text("#ai-status")).strip()
                if status and ("만들" in status or "키" in status or "한도" in status or "연결" in status
                               or "완성" in status or "지원" in status or "시간" in status or "등급" in status):
                    break
            print("AI status:", status)
            print("result hidden:", await pg.evaluate("document.getElementById('ai-result').hidden"))
            await pg.screenshot(path=f"{OUT}/pc-studio-result.png")
            await pg.evaluate("document.getElementById('studio-controls')?.scrollIntoView({block:'center'})")
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{OUT}/pc-studio-key.png")
            # clear the key afterwards so nothing stays in the test profile
            await pg.evaluate("localStorage.removeItem('saetbyeol_gemini_api_key')")

        broken = await pg.evaluate("[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.currentSrc)")
        print("broken images:", broken)
        w = await pg.evaluate("document.documentElement.scrollWidth")
        print("desktop scrollWidth", w)

        m = await b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
        m.on("console", lambda msg: errors.append(f"mobile console {msg.type}: {msg.text}") if msg.type == "error" else None)
        await m.goto(URL, wait_until="networkidle")
        await settle(m)
        await m.evaluate("document.querySelector('#preview').scrollIntoView({block:'start'})")
        await m.wait_for_timeout(900)
        await m.evaluate("document.querySelector('.studio-controls').scrollIntoView({block:'center'})")
        await m.wait_for_timeout(700)
        await m.screenshot(path=f"{OUT}/mobile-studio.png")
        w2 = await m.evaluate("document.documentElement.scrollWidth")
        print("mobile scrollWidth", w2)
        print("errors:", errors)
        await b.close()


asyncio.run(main())
