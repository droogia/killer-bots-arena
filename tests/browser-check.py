import asyncio
from playwright.async_api import async_playwright
import os, sys
F="file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "killer-bots-arena.html"))
CHROME = sys.argv[1] if len(sys.argv) > 1 else "/usr/bin/google-chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1707, "height": 960}, device_scale_factor=1.5)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(F); await pg.wait_for_timeout(500)
        await pg.click("#btnRun")  # pause so the listing stays put
        tk = pg.locator("#mon0 .tk[data-tip='SCAN']").first
        await tk.hover(); await pg.mouse.move(*(lambda bb: (bb['x']+10, bb['y']+8))(await tk.bounding_box()))
        await pg.wait_for_timeout(200)
        await pg.screenshot(path="shot-tooltip.png")
        print("tip:", (await pg.inner_text("#tip"))[:120])
        rk = pg.locator("#mon1 .regs .k[data-tip='$BUMP']").first
        await rk.hover(); await pg.wait_for_timeout(150)
        print("reg tip:", (await pg.inner_text("#tip"))[:80])
        await pg.click("#btnTour"); await pg.wait_for_timeout(200)
        print("info:", await pg.inner_text("#tCount"))
        t0 = await pg.evaluate("performance.now()")
        await pg.click("#tRun")
        for i in range(300):
            await pg.wait_for_timeout(200)
            if not await pg.evaluate("tour.running"): break
        t1 = await pg.evaluate("performance.now()")
        print("done in", round((t1 - t0) / 1000, 1), "s:", await pg.inner_text("#tCount"))
        await pg.screenshot(path="shot-tournament.png")
        print("errors:", errs)
        await b.close()
asyncio.run(main())
