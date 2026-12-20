"""QC + screenshots via Playwright (chromium headless shell)."""
import os, sys, json
from playwright.sync_api import sync_playwright

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/tc/flight/screenshots"
os.makedirs(OUT, exist_ok=True)

s = None
def state(page):
    return page.evaluate("""() => window.__game ? {
        state: window.__game.state,
        z: Math.round(window.__game.plane.z),
        y: Math.round(window.__game.plane.y),
        speed: Math.round(window.__game.plane.speed),
        air: window.__game.plane.airborne,
        ringsPassed: window.__game.world.rings.filter(r=>r.passed).length,
        score: window.__game.score } : 'no __game'""")

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path="/home/agentuser/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell",
        args=["--no-sandbox", "--force-device-scale-factor=1"])
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)

    page.goto("http://localhost:8410/index.html")
    page.wait_for_timeout(1200)
    page.screenshot(path=f"{OUT}/1_title.png"); print("shot 1_title")

    # Takeoff: throttle up until airborne.
    page.keyboard.press("ShiftLeft")
    page.wait_for_timeout(400)
    page.keyboard.down("ShiftLeft")
    for _ in range(40):
        page.wait_for_timeout(250)
        s = state(page)
        if s.get("air"):
            break
    page.keyboard.up("ShiftLeft")
    page.wait_for_timeout(600)
    page.screenshot(path=f"{OUT}/2_takeoff.png"); print("shot 2_takeoff", s)

    # Climb and cruise toward first ring.
    page.keyboard.down("ArrowUp")
    page.wait_for_timeout(1600)
    page.keyboard.up("ArrowUp")
    page.keyboard.down("ShiftLeft")
    page.wait_for_timeout(2600)
    page.keyboard.up("ShiftLeft")
    for _ in range(30):
        page.wait_for_timeout(250)
        s = state(page)
        if s.get("ringsPassed", 0) >= 1:
            break
    page.screenshot(path=f"{OUT}/3_flight.png"); print("shot 3_flight", s)

    # Continue toward rings; final shot shows flight over the city, HUD lit.
    page.keyboard.down("ShiftLeft")
    page.wait_for_timeout(3200)
    page.keyboard.up("ShiftLeft")
    for _ in range(20):
        page.wait_for_timeout(250)
        s = state(page)
        if s.get("ringsPassed", 0) >= 2:
            break
    page.screenshot(path=f"{OUT}/4_landing.png"); print("shot 4_landing", s)

    print("errors:", errors if errors else "none")
    browser.close()
    sys.exit(1 if errors else 0)
