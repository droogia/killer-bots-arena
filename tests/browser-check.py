import asyncio
from playwright.async_api import async_playwright
import os, sys, subprocess
F="file://" + os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "killer-bots-arena.html"))
CHROME = sys.argv[1] if len(sys.argv) > 1 else "/usr/bin/google-chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page(viewport={"width": 1707, "height": 960}, device_scale_factor=1.5)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(F); await pg.wait_for_timeout(500)
        # sound: the first click unlocks the AudioContext; measure that something reaches the output
        await pg.mouse.click(5, 5); await pg.wait_for_timeout(200)
        print("audio:", await pg.evaluate("snd.ctx && snd.ctx.state"))
        await pg.evaluate("""() => { const a = snd.ctx.createAnalyser(); snd.master.connect(a); window._pk = 0;
          setInterval(() => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); for (const v of d) _pk = Math.max(_pk, Math.abs(v)); }, 20); }""")
        await pg.wait_for_timeout(6000)
        print("sound peak after 6 s of fighting:", round(await pg.evaluate("_pk"), 3))
        # sudden death: fast-forward idle bots to 100 s and look at the closing walls
        await pg.evaluate("""() => { ui.cfg[0].source = SCRIPTS.Idle; ui.cfg[1].source = SCRIPTS.Idle; newMatch(); setRunning(false);
          for (let i = 0; i < 3000; i++) stepAndObserve(); ui.sdFlash = 0; setRunning(true); }""")
        await pg.wait_for_timeout(500)
        print("sudden death inset:", round(await pg.evaluate("ui.world.inset"), 1), "| info:", await pg.inner_text("#info"))
        await pg.screenshot(path="shot-sudden-death.png")
        await pg.evaluate("() => { loadCfg(); ui.cfg = [cfgFromPreset('Scout'), cfgFromPreset('Tank')]; newMatch(); }")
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
        # cross-engine determinism: the same 120 games in Chrome and in Node must end identically
        GAMES = """const P = Object.keys(PRESETS), out = [];
          for (const map of Object.keys(MAPS)) for (let seed = 1; seed <= 2; seed++) for (const a of P) for (const b of P) if (a !== b) {
            const cfg = n => ({ ...specFromPreset(n), source: SCRIPTS[DEFAULT_SCRIPT[n]] });
            const r = runGame(cfg(a), cfg(b), seed, map, 1 + seed % 2, true); out.push(r.ticks + ':' + r.winner); }
          return out.join(',');"""
        chrome = await pg.evaluate("() => {" + GAMES + "}")
        node = subprocess.run(["node", "-e", "const fs = require('fs'), src = fs.readFileSync(process.argv[1], 'utf8');"
            "const sim = src.split('// ==SIM START==')[1].split('\\n').slice(1).join('\\n').split('// ==SIM END==')[0];"
            "console.log(new Function(sim + '\\n' + process.argv[2])());", F[7:], GAMES], capture_output=True, text=True).stdout.strip()
        print("Chrome and Node give the same 120 games:", chrome == node, "" if chrome == node else (node[:80] or "(node failed)"))
        print("errors:", errs)
        await b.close()
asyncio.run(main())
