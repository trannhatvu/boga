#!/usr/bin/env python3

import argparse
import io
import os
import shutil
import time
from pathlib import Path

from PIL import Image
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


DEFAULT_ROOT = Path(__file__).resolve().parents[4]


def find_firefox_binary():
    snap_binaries = sorted(Path("/snap/firefox").glob("*/usr/lib/firefox/firefox"), key=lambda p: p.stat().st_mtime)
    if snap_binaries:
        return str(snap_binaries[-1])
    path = shutil.which("firefox")
    return path if path and Path(path).is_file() else None


def find_geckodriver():
    path = shutil.which("geckodriver")
    return path if path and Path(path).is_file() else None


def find_chrome_binary():
    configured = os.environ.get("CHROME_BIN")
    if configured:
        path = Path(configured)
        if path.is_file():
            return str(path)
    for name in ("chromium", "chromium-browser", "google-chrome", "google-chrome-stable", "chrome"):
        path = shutil.which(name)
        if path and Path(path).is_file():
            return path

    candidates = list(Path.home().glob(".cache/ms-playwright/chromium-*/*/chrome"))
    candidates += list(Path("/ms-playwright").glob("chromium-*/*/chrome")) if Path("/ms-playwright").exists() else []
    if candidates:
        return str(sorted(candidates, key=lambda p: p.stat().st_mtime)[-1])
    return None


def firefox(width, height):
    options = Options()
    browser_path = find_firefox_binary()
    if browser_path:
        options.binary_location = browser_path
    options.add_argument("-headless")
    options.add_argument(f"-width={width}")
    options.add_argument(f"-height={height}")
    driver_path = find_geckodriver()
    service = Service(driver_path) if driver_path else Service()
    driver = webdriver.Firefox(service=service, options=options)
    driver.set_window_size(width, height)
    return driver


def chrome(width, height):
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options as ChromeOptions

    options = ChromeOptions()
    browser_path = find_chrome_binary()
    if browser_path:
        options.binary_location = browser_path
    options.add_argument("--headless=new")
    options.add_argument("--hide-scrollbars")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")

    driver = webdriver.Chrome(options=options)
    driver.execute_cdp_cmd(
        "Emulation.setDeviceMetricsOverride",
        {
            "width": width,
            "height": height,
            "deviceScaleFactor": 1,
            "mobile": width <= 900,
        },
    )
    return driver


def browser_driver(browser, width, height):
    if browser == "chrome":
        return chrome(width, height)
    if browser == "firefox":
        return firefox(width, height)

    chrome_path = find_chrome_binary()
    if chrome_path:
        return chrome(width, height)
    if find_firefox_binary():
        print(
            "Warning: Chromium/Chrome was not found. Firefox has a 500px "
            "headless minimum width and cannot verify exact phone viewports.",
            file=__import__("sys").stderr,
        )
        return firefox(width, height)
    raise RuntimeError("No Chrome/Chromium or Firefox browser binary was found.")


def wait(driver):
    return WebDriverWait(driver, 15)


def get_room_code(driver):
    element = wait(driver).until(
        EC.presence_of_element_located((By.CSS_SELECTOR, "[aria-label^='Room code']"))
    )
    return element.get_attribute("aria-label").split()[-1]


def start_room(driver, base, path, name, start_label="Start a new game", layout=None):
    suffix = f"?layout={layout}" if layout else ""
    driver.get(f"{base}/{path}/{suffix}")
    wait(driver).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder='Ann']")))
    name_input = driver.find_element(By.CSS_SELECTOR, "input[placeholder='Ann']")
    name_input.clear()
    name_input.send_keys(name)
    button = wait(driver).until(
        EC.element_to_be_clickable((By.XPATH, f"//button[normalize-space()='{start_label}']"))
    )
    button.click()
    wait(driver).until(EC.presence_of_element_located((By.CSS_SELECTOR, "[aria-label^='Room code']")))
    return get_room_code(driver)


def join_room(driver, base, path, name, code, layout=None):
    suffix = f"?layout={layout}" if layout else ""
    driver.get(f"{base}/{path}/{suffix}")
    wait(driver).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder='Ann']")))
    name_input = driver.find_element(By.CSS_SELECTOR, "input[placeholder='Ann']")
    name_input.clear()
    name_input.send_keys(name)
    code_inputs = driver.find_elements(By.CSS_SELECTOR, "input[aria-label='Game code']")
    if not code_inputs:
        code_inputs = driver.find_elements(By.CSS_SELECTOR, "input[placeholder='XKPQ']")
    code_input = code_inputs[0]
    code_input.clear()
    code_input.send_keys(code)
    button = wait(driver).until(
        EC.element_to_be_clickable((By.XPATH, "//button[normalize-space()='Join game']"))
    )
    button.click()
    wait(driver).until(
        EC.text_to_be_present_in_element((By.CSS_SELECTOR, "[aria-label^='Room code']"), code)
    )


def screenshot(driver, path, width=None, height=None):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    if width is not None and height is not None:
        actual = driver.execute_script(
            "return [visualViewport.width, visualViewport.height, "
            "window.innerWidth, window.innerHeight]"
        )
        if actual[:2] != [width, height]:
            raise RuntimeError(
                f"Viewport mismatch before capture: requested {width}x{height}, "
                f"visual viewport received {actual[0]}x{actual[1]}, "
                f"layout viewport received {actual[2]}x{actual[3]}"
            )
    if width is not None and height is not None and (width, height) != (1440, 900):
        path = path.with_name(f"{path.stem}-{width}x{height}{path.suffix}")
    driver.execute_script("window.scrollTo(0, 0)")
    time.sleep(0.1)
    png = driver.get_screenshot_as_png()
    image = Image.open(io.BytesIO(png)).convert("RGB")
    if width is not None and height is not None and image.size != (width, height):
        raise RuntimeError(
            f"Screenshot dimension mismatch: requested {width}x{height}, "
            f"received {image.size[0]}x{image.size[1]}"
        )
    image.save(path, "WEBP", quality=92, method=6)


def redact_demo_players(driver, code):
    driver.execute_script(
        """
        const replacements = new Map(arguments[0] ? [
          [arguments[0], '••••'],
          ['Alice', 'Host'],
          ['Bob', 'Guest'],
        ] : []);
        for (const element of document.querySelectorAll('body *')) {
          if (element.childElementCount !== 0) continue;
          const text = element.textContent.trim();
          if (replacements.has(text)) element.textContent = replacements.get(text);
        }
        """,
        code,
    )


def capture_catan(root, base, width, height, browser):
    host = browser_driver(browser, width, height)
    guest = None
    try:
        code = start_room(host, base, "catan", "Alice")
        guest = browser_driver(browser, width, height)
        join_room(guest, base, "catan", "Bob", code)
        screenshot(host, root / "apps/catan/docs/screenshots/lobby.webp", width, height)

        deal = wait(host).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(), 'Deal the board')]"))
        )
        deal.click()
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "[aria-label='Catan board']")))
        time.sleep(1)
        screenshot(host, root / "apps/catan/docs/screenshots/game-opening-2d.webp", width, height)

        switches = host.find_elements(By.CSS_SELECTOR, "button[aria-label='Switch board view']")
        if switches and switches[0].is_displayed():
            switches[0].click()
            time.sleep(2)
            screenshot(host, root / "apps/catan/docs/screenshots/game-opening-3d.webp", width, height)

        host.get(f"{base}/catan/")
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "body")))
        host.execute_script("localStorage.clear(); sessionStorage.clear();")
        host.get(f"{base}/catan/")
        time.sleep(1)
        screenshot(host, root / "apps/catan/docs/screenshots/main-menu.webp", width, height)
    finally:
        host.quit()
        if guest:
            guest.quit()


def capture_rails(root, base, width, height, browser):
    host = browser_driver(browser, width, height)
    guest = None
    try:
        code = start_room(host, base, "rails", "Alice")
        guest = browser_driver(browser, width, height)
        join_room(guest, base, "rails", "Bob", code)
        time.sleep(1)
        screenshot(host, root / "apps/rails/docs/screenshots/lobby.webp", width, height)

        deal = wait(host).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(), 'Deal the cards')]"))
        )
        deal.click()
        time.sleep(3)
        screenshot(host, root / "apps/rails/docs/screenshots/game-desktop.webp", width, height)

        host.get(f"{base}/rails/")
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "body")))
        host.execute_script("localStorage.clear(); sessionStorage.clear();")
        host.get(f"{base}/rails/")
        time.sleep(1)
        screenshot(host, root / "apps/rails/docs/screenshots/entrance.webp", width, height)
    finally:
        host.quit()
        if guest:
            guest.quit()


def capture_sixnimmt(root, base, width, height, browser):
    host = browser_driver(browser, width, height)
    guest = None
    layout = 'compact' if (width, height) == (844, 390) else 'desktop' if (width, height) == (390, 844) else None
    try:
        code = start_room(host, base, "sixnimmt", "Alice", layout=layout)
        guest = browser_driver(browser, width, height)
        join_room(guest, base, "sixnimmt", "Bob", code, layout=layout)
        time.sleep(1)
        screenshot(host, root / "apps/sixnimmt/docs/screenshots/lobby.webp", width, height)

        deal = wait(host).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(), 'Deal cards')]"))
        )
        deal.click()
        time.sleep(2)
        screenshot(host, root / "apps/sixnimmt/docs/screenshots/game-desktop.webp", width, height)

        host.get(f"{base}/sixnimmt/")
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "body")))
        host.execute_script("localStorage.clear(); sessionStorage.clear();")
        host.get(f"{base}/sixnimmt/")
        time.sleep(1)
        screenshot(host, root / "apps/sixnimmt/docs/screenshots/entrance.webp", width, height)
    finally:
        host.quit()
        if guest:
            guest.quit()


def capture_love_letter(root, base, width, height, browser):
    host = browser_driver(browser, width, height)
    guest = None
    try:
        code = start_room(host, base, "love-letter", "Alice", "Deal the letters")
        guest = browser_driver(browser, width, height)
        join_room(guest, base, "love-letter", "Bob", code)
        time.sleep(1)
        redact_demo_players(host, code)
        screenshot(host, root / "apps/love-letter/docs/screenshots/lobby.webp", width, height)

        start = wait(host).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(), 'Start (2/4)')]"))
        )
        start.click()
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, ".love-table")))
        time.sleep(2)
        redact_demo_players(host, code)
        screenshot(host, root / "apps/love-letter/docs/screenshots/game-desktop.webp", width, height)

        host.get(f"{base}/love-letter/")
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "body")))
        host.execute_script("localStorage.clear(); sessionStorage.clear();")
        host.get(f"{base}/love-letter/")
        time.sleep(1)
        screenshot(host, root / "apps/love-letter/docs/screenshots/entrance.webp", width, height)
    finally:
        host.quit()
        if guest:
            guest.quit()


def capture_bang(root, base, width, height, browser):
    host = browser_driver(browser, width, height)
    guests = []
    try:
        code = start_room(host, base, "bang", "Alice", "Deal the cards")
        for name in ("Bob", "Carol", "Dave"):
            guest = browser_driver(browser, width, height)
            guests.append(guest)
            join_room(guest, base, "bang", name, code)
        time.sleep(1)
        redact_demo_players(host, code)
        screenshot(host, root / "apps/bang/docs/screenshots/lobby.webp", width, height)

        start = wait(host).until(
            EC.element_to_be_clickable((By.XPATH, "//button[contains(normalize-space(), 'Deal the cards')]"))
        )
        start.click()
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, ".bang-board")))
        time.sleep(2)
        redact_demo_players(host, code)
        screenshot(host, root / "apps/bang/docs/screenshots/game-desktop.webp", width, height)

        host.get(f"{base}/bang/")
        wait(host).until(EC.presence_of_element_located((By.CSS_SELECTOR, "body")))
        host.execute_script("localStorage.clear(); sessionStorage.clear();")
        host.get(f"{base}/bang/")
        time.sleep(1)
        screenshot(host, root / "apps/bang/docs/screenshots/entrance.webp", width, height)
    finally:
        host.quit()
        for guest in guests:
            guest.quit()


def parse_viewport(value):
    width, height = value.lower().split("x", 1)
    return int(width), int(height)


def main():
    parser = argparse.ArgumentParser(description="Capture Boga documentation screenshots")
    parser.add_argument("--base", default="http://localhost:8080")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT)
    parser.add_argument("--viewport", default="1440x900")
    parser.add_argument(
        "--browser",
        choices=["auto", "chrome", "firefox"],
        default="auto",
        help="Browser used for exact viewport emulation (Chrome is preferred)",
    )
    parser.add_argument("--game", choices=["bang", "catan", "love-letter", "rails", "sixnimmt"], action="append")
    parser.add_argument("games", nargs="*")
    args = parser.parse_args()
    width, height = parse_viewport(args.viewport)
    valid_games = {"bang", "catan", "love-letter", "rails", "sixnimmt"}
    invalid = [game for game in args.games if game not in valid_games]
    if invalid:
        parser.error(f"unknown game: {', '.join(invalid)}")
    games = args.game or args.games or ["bang", "catan", "love-letter", "rails", "sixnimmt"]

    for game in games:
        if game == "bang":
            capture_bang(args.root.resolve(), args.base.rstrip("/"), width, height, args.browser)
        elif game == "catan":
            capture_catan(args.root.resolve(), args.base.rstrip("/"), width, height, args.browser)
        elif game == "love-letter":
            capture_love_letter(args.root.resolve(), args.base.rstrip("/"), width, height, args.browser)
        elif game == "rails":
            capture_rails(args.root.resolve(), args.base.rstrip("/"), width, height, args.browser)
        else:
            capture_sixnimmt(args.root.resolve(), args.base.rstrip("/"), width, height, args.browser)


if __name__ == "__main__":
    main()
