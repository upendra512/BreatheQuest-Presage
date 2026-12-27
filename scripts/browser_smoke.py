"""Optional real browser practice test. pip install playwright; playwright install chromium.
Set CHROMIUM_PATH to a locally installed Chromium if desired. No key or camera used."""
import subprocess,os,time,re,json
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
        b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--disable-webgl","--single-process","--no-proxy-server"])
        page=b.new_page(viewport={"width":1440,"height":1000})
        errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto("http://127.0.0.1:4191")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.fonts.check('700 24px Barlow')")
        assert page.evaluate("document.fonts.check('400 14px Space')")
        assert page.locator(".effects").evaluate("el => getComputedStyle(el).display") == "block"
        assert page.locator("#launchCount").inner_text() == "00 / 25"
        assert page.locator("#ping").is_disabled()
        assert page.locator("#objectiveTitle").inner_text()=="BEGIN YOUR SURVEY"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if os.getenv("BREATHEQUEST_LANDING_SCREENSHOT"): page.screenshot(path=os.environ["BREATHEQUEST_LANDING_SCREENSHOT"],full_page=True)

        page.locator("#liveSetup").click()
        page.locator("#camera").click()
        assert "consent" in page.locator("#hint").inner_text().lower()
        page.locator("#consent").check();page.locator("#camera").click()
        wait(lambda:"PRESAGE_API_KEY" in page.locator("#hint").inner_text())
        page.locator("#consent").uncheck()
        # Synthetic browser integration fixture ONLY. The live adapter remains off.
        # This validates the receipt UX and cannot be presented as live webcam evidence.
        mock=page
        mock_errors=[];mock.on("pageerror",lambda e:mock_errors.append(str(e)))
        mock.goto("http://127.0.0.1:4191")
        wait(lambda:"not configured" in mock.locator("#keyStatus").inner_text())
        mock.locator("#tab-sensors").click()
        mock.locator("#consent").check()
        mock.locator("#receiptOpt").check()
        mock.route("**/api/start",lambda route:route.fulfill(json={"state":"measuring"}))
        mock.route("**/api/stop",lambda route:route.fulfill(json={"state":"idle"}))
        observed=[0]
        def status_fixture(route):
            observed[0]+=1
            i=observed[0]
            ready=i<=4
            route.fulfill(json={"live":ready,"tide":.5 if i%2 else -.5,"samples":i*10,"quality":"live" if ready else "reposition","state":"measuring","hint":"Synthetic UI test fixture","secondsRemaining":100,"sdkVersion":"TEST"})
        mock.route("**/api/status",status_fixture)
        mock.locator("#camera").click()
        wait(lambda:mock.locator("#quality").inner_text()=="VALIDATED")
        assert int(mock.locator("#tideChart").get_attribute("data-samples"))>=1
        wait(lambda:int(mock.locator("#receiptChanges").inner_text())>=1)
        wait(lambda:mock.locator("#quality").inner_text()=="REPOSITION")
        wait(lambda:mock.locator("#flowEffect").inner_text()=="Neutral")
        assert mock.locator("#tideChart").get_attribute("data-samples")=="0"
        mock.locator("#stop").click()
        wait(lambda:mock.locator("#receiptDownload").is_enabled())
        with mock.expect_download() as info:mock.locator("#receiptDownload").click()
        report=json.loads(info.value.path().read_text())
        assert report["source"].startswith("local UI observation")
        assert report["completed"] and report["endReason"]=="stop-confirmed"
        assert report["validatedPolls"]>=1 and report["renderedCurrentChangesObserved"]>=1
        assert report["neutralFallbackTransitionsObserved"]==1
        assert not {"token","tide","sdkVersion","hint"}.intersection(report)
        mock.locator("#receiptClear").click()
        assert not mock.locator("#receiptPanel").is_visible()
        assert not mock_errors,mock_errors
        for endpoint in ("start","stop","status"):mock.unroute("**/api/"+endpoint)
        mock.reload()
        wait(lambda:"not configured" in mock.locator("#keyStatus").inner_text())
        print("Synthetic fixture only: optional receipt, validated-to-neutral transition, explicit download and discard passed",flush=True)
        page.locator("#quickDive").click()
        wait(lambda:page.locator("#mode").inner_text()=="PRACTICE")
        wait(lambda:page.locator("#ping").is_enabled())
        page.locator("#ping").click()
        assert "Reef beacon mapped" in page.locator("#sceneMsg").inner_text()
        assert page.locator("#landmarkCount").inner_text()=="1 / 5 mapped"
        page.locator("#ping").click()
        assert "Sonar contact" in page.locator("#sceneMsg").inner_text()
        assert page.locator("#quality").inner_text()=="OFF"
        assert page.locator("#scanProgress").evaluate("el => el.max")==100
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
        assert page.locator("#worldMap button").count()==5
        assert page.locator("#worldMap button:disabled").count()==4
        assert page.locator("#flowEffect").inner_text()=="Neutral"
        page.locator("#immersive").click()
        assert page.locator("body").evaluate("el=>el.classList.contains('immersive-dive')")
        page.keyboard.press("Escape")
        assert not page.locator("body").evaluate("el=>el.classList.contains('immersive-dive')")
        for region, name in enumerate(["LUMEN REEF","MIDNIGHT GARDEN","CRYSTAL CAVERNS","LOST SANCTUARY","ABYSSAL KINGDOM"]):
            assert name in page.locator("#sector").inner_text()
            wait(lambda:count()>=1)
            goals=[39,19,64,79] if region==1 else [36,25,72,84]
            for goal,c in zip(goals,range(2,6)):aim(goal,c)
            assert count()==5
            assert page.locator("#total").inner_text()==f"{(region+1)*5} / 25"
            if region<4:
                assert page.locator("#worldMap button:disabled").count()==3-region
                page.locator("#next").click()
        assert "Expedition complete" in page.locator("#expeditionStatus").inner_text()
        assert page.locator("#worldCount").inner_text()=="5 / 5 surveyed"
        wait(lambda:page.locator("#objectiveTitle").inner_text()=="SECTOR SURVEYED")
        assert page.locator("#scanPercent").inner_text()=="100%"
        assert page.locator("#launchCount").inner_text()=="25 / 25"
        page.locator("#tab-journal").click()
        assert page.locator("#certificate").is_enabled()
        with page.expect_download() as cert:page.locator("#certificate").click()
        assert cert.value.path().read_bytes().startswith(bytes.fromhex("89504e470d0a1a0a"))
        assert page.locator("#worldMap button:disabled").count()==0
        page.locator("#tab-atlas").click()
        page.locator("#worldMap button").nth(2).click()
        assert "CRYSTAL" in page.locator("#sector").inner_text()
        assert count()==5
        page.locator("#tab-settings").click()
        page.locator("#contrast").check()
        assert page.locator("body").evaluate("(el) => el.classList.contains('high-contrast')")
        page.locator("#speed").select_option(".5")
        page.locator("#strength").select_option("0")
        assert page.locator("#flowEffect").inner_text()=="Neutral"
        assert page.locator("#source").inner_text()=="CAMERA OFF · PRACTICE"
        page.locator("#reduced").check()
        if os.getenv("BREATHEQUEST_PRACTICE_SCREENSHOT"):page.screenshot(path=os.environ["BREATHEQUEST_PRACTICE_SCREENSHOT"],full_page=True)
        # Verify reload restores gameplay-only journal and pause stops scanning/movement.
        page.reload()
        wait(lambda:page.locator("#total").inner_text()=="25 / 25")
        page.locator("#quickDive").click()
        page.locator("#pause").click()
        before=depth();page.keyboard.down("ArrowUp");page.wait_for_timeout(200);page.keyboard.up("ArrowUp")
        assert abs(depth()-before)<.01,"paused navigation moved"
        page.locator("#pause").click()
        page.locator("#tab-journal").click()
        page.locator("#clearJournal").click()
        assert page.locator("#total").inner_text()=="0 / 25"
        page.reload()
        assert page.locator("#total").inner_text()=="0 / 25"
        assert not errors,errors
        page.set_viewport_size({"width":390,"height":844});page.wait_for_timeout(250)
        overflow=page.evaluate("""() => ({width:window.innerWidth,scroll:document.documentElement.scrollWidth, elements:[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,id:e.id,classes:String(e.className),right:e.getBoundingClientRect().right,left:e.getBoundingClientRect().left})).filter(e=>e.right>window.innerWidth+1||e.left< -1).slice(0,12)})""")
        assert overflow["scroll"]<=overflow["width"],f"mobile overflow: {overflow}"
        print("Browser smoke: five regions, 25 discoveries, atlas unlocks, privacy/no-key, reduced motion, high contrast, speed, persistence, mobile width; no page errors",flush=True)
        b.close()
finally:
    s.terminate();s.wait(timeout=5)
