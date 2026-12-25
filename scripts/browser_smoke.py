"""Optional real browser practice test. pip install playwright; playwright install chromium.
Set CHROMIUM_PATH to a locally installed Chromium if desired. No key or camera used."""
import subprocess,os,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
def wait(pred, seconds=10):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if pred(): return
        time.sleep(.025)
    raise AssertionError("Condition not reached")
env={**os.environ,"PORT":"4191"};env.pop("PRESAGE_API_KEY",None)
s=subprocess.Popen(["node","server.mjs"],cwd=root,env=env,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
try:
    print(s.stdout.readline().decode().strip(),flush=True)
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--single-process","--no-proxy-server"])
        page=b.new_page(viewport={"width":1440,"height":1000})
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto("http://127.0.0.1:4191")
        page.get_by_role("button",name="Connect live SmartSpectra").click()
        assert "consent" in page.locator("#hint").inner_text().lower()
        page.locator("#consent").check();page.get_by_role("button",name="Connect live SmartSpectra").click()
        wait(lambda:"PRESAGE_API_KEY" in page.locator("#hint").inner_text())
        page.locator("#consent").uncheck()
        page.get_by_role("button",name="Play without camera").click()
        wait(lambda:page.locator("#mode").inner_text()=="PRACTICE")
        def count():return int(page.locator("#discoveries").inner_text().split("/")[0])
        def depth():return float(re.search(r"top:\s*([0-9.]+)",page.locator("#pointer").get_attribute("style")).group(1))
        def aim(goal,c):
            if abs(depth()-goal)>1.0:
                key="ArrowUp" if depth()>goal else "ArrowDown"
                page.keyboard.down(key)
                try:wait(lambda:depth()<=goal if key=="ArrowUp" else depth()>=goal,5)
                finally:page.keyboard.up(key)
            wait(lambda:count()>=c)
            print("Depth scan",c,flush=True)
        wait(lambda:count()==1)
        for goal,c in [(36,2),(25,3),(72,4),(84,5)]:aim(goal,c)
        assert count()==5
        page.locator("#next").click()
        assert "MIDNIGHT" in page.locator("#sector").inner_text()
        # At .5, the star colony is in scan range; then visit the other four.
        wait(lambda:count()>=1)
        for goal,c in [(39,2),(19,3),(64,4),(79,5)]:aim(goal,c)
        assert count()==5 and page.locator("#total").inner_text()=="10 / 10"
        assert page.locator("#source").inner_text()=="CAMERA OFF · PRACTICE"
        page.locator("#reduced").check()
        # Verify reload restores gameplay-only journal and pause stops scanning/movement.
        page.reload()
        wait(lambda:page.locator("#total").inner_text()=="10 / 10")
        page.get_by_role("button",name="Play without camera").click()
        page.locator("#pause").click()
        before=depth();page.keyboard.down("ArrowUp");page.wait_for_timeout(200);page.keyboard.up("ArrowUp")
        assert abs(depth()-before)<.01,"paused navigation moved"
        page.locator("#pause").click()
        page.locator("#clearJournal").click()
        assert page.locator("#total").inner_text()=="0 / 10"
        page.reload()
        assert page.locator("#total").inner_text()=="0 / 10"
        assert not errors,errors
        page.set_viewport_size({"width":390,"height":844});page.wait_for_timeout(250)
        assert page.evaluate("() => document.documentElement.scrollWidth<=window.innerWidth"),"mobile overflow"
        print("Browser smoke: both regions, 10 discoveries, consent/no-key checks, reduced motion, mobile width; no page errors",flush=True)
        b.close()
finally:
    s.terminate();s.wait(timeout=5)
