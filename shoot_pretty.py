"""Jud-focused screenshots: cover with gameplay teaser, mid-action ring shot,
low city pass, runway approach. Real game renders, state nudged via __game."""
import sys
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tc/flight/screenshots"

errors = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path="/home/agentuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
        args=["--no-sandbox", "--force-device-scale-factor=1"])
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.goto("http://localhost:8410/index.html")
    page.wait_for_timeout(1500)

    def state():
        return page.evaluate("""() => window.__game ? {
            state: window.__game.state, z: Math.round(window.__game.plane.z),
            y: Math.round(window.__game.plane.y), speed: Math.round(window.__game.plane.speed),
            air: window.__game.plane.airborne } : null""")

    # ---- 1: cover — title card over live world (city + sun visible) ----
    page.screenshot(path=f"{OUT}/1_cover.png")
    print("shot 1_cover", state())

    # ---- take off for real ----
    page.keyboard.down("ShiftLeft")
    page.wait_for_timeout(3500)
    page.keyboard.up("ShiftLeft")

    # ---- 2: mid-action near ring 1 (ring z=1400, x~89, y~97) ----
    page.evaluate("""() => { const p = window.__game.plane;
        p.x = 50; p.z = 1330; p.y = 95; p.heading = 0; p.roll = 0;
        p.speed = 60; p.pitch = 0; window.__game.plane.airborne = true;
        p.fuel = 90; window.__game.score = 0;
        window.__game.world.clouds = window.__game.world.clouds.filter(c => Math.abs(c.z - 1360) > 500);
        window.__game.world.buildings = window.__game.world.buildings.filter(b => Math.abs(b.z - 1400) > 260 || Math.abs(b.x) > 220); }""")
    page.wait_for_timeout(350)
    page.screenshot(path=f"{OUT}/2_flight.png")
    print("shot 2_flight", state())

    # ---- 3: low pass over the city, buildings + parallax max ----
    page.evaluate("""() => { const p = window.__game.plane;
        p.x = -120; p.y = 42; p.heading = 0; p.speed = 64; p.pitch = 0;
        p.airborne = true; p.fuel = 80; }""")
    page.keyboard.down("ShiftLeft")
    page.wait_for_timeout(900)
    page.keyboard.up("ShiftLeft")
    page.screenshot(path=f"{OUT}/3_low_pass.png")
    print("shot 3_low_pass", state())

    # ---- 4: runway approach, dashes clear, touchdown angle ----
    page.evaluate("""() => { const p = window.__game.plane;
        p.x = 0; p.z = 60; p.y = 16; p.heading = 0; p.roll = 0;
        p.speed = 48; p.pitch = -0.05; p.airborne = true; p.vSpeed = -4;
        p.fuel = 55; window.__game.score = 300; }""")
    page.wait_for_timeout(120)
    page.screenshot(path=f"{OUT}/4_landing.png")
    print("shot 4_landing", state())

    print("errors:", errors if errors else "none")
    browser.close()
    sys.exit(1 if errors else 0)
