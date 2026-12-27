"""Capture a real, labelled camera-free 3D walkthrough. No reconstructed live data."""
import os, re, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get("BREATHEQUEST_VIDEO_DIR","visual-review/video"))
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel="chromium",args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--enable-webgl","--ignore-gpu-blocklist"])
    ctx=browser.new_context(viewport={"width":1440,"height":900},record_video_dir=str(out),record_video_size={"width":1440,"height":900})
    page=ctx.new_page();errors=[];requests=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("http**/*",lambda route:(requests.append(route.request.url),route.abort()))
    page.goto((root/"review/BreatheQuest_Practice.html").as_uri())
    expect(page.locator(".scene")).to_have_attribute("data-graphics","webgl",timeout=15000)
    def caption(message,ms=2200):
        page.evaluate("""message=>{let c=document.getElementById('record-caption');if(!c){c=document.createElement('div');c.id='record-caption';c.style.cssText='position:fixed;bottom:14px;left:50%;transform:translateX(-50%);max-width:90vw;z-index:99999;background:#071526ed;border:1px solid #75d8d3;color:#eafaff;font:600 20px system-ui;padding:12px 20px;border-radius:8px;text-align:center;pointer-events:none';document.body.append(c)}c.textContent='CAMERA-FREE DEMO  |  '+message;}""",message)
        page.wait_for_timeout(ms)
    caption("Five underwater worlds. 25 discoverable organisms.")
    page.locator("#quickDive").click()
    expect(page.locator("#mode")).to_have_text("PRACTICE")
    page.locator("#focusDive").click()
    caption("A real 3D research submersible, keyboard steering, no biometric input.")
    page.locator("#ping").click()
    expect(page.locator("#landmarkCount")).to_have_text("1 / 5 mapped")
    caption("Map optional expedition landmarks with sonar.")
    def count():return int(page.locator("#discoveries").inner_text().split("/")[0])
    def depth():return float(re.search(r"top:\s*([0-9.]+)",page.locator("#pointer").get_attribute("style")).group(1))
    def wait(pred,timeout=12):
        end=time.monotonic()+timeout
        while time.monotonic()<end:
            if pred():return
            page.wait_for_timeout(40)
        raise AssertionError("Gameplay did not reach expected state")
    def aim(goal,c):
        if abs(depth()-goal)>1:
            key="ArrowUp" if depth()>goal else "ArrowDown"
            page.keyboard.down(key)
            try:wait(lambda:depth()<=goal if key=="ArrowUp" else depth()>=goal,7)
            finally:page.keyboard.up(key)
        wait(lambda:count()>=c)
    caption("Steer toward lifeforms, release the controls to scan.",1200)
    wait(lambda:count()>=1)
    for goal,c in zip([36,25,72,84],range(2,6)):aim(goal,c)
    expect(page.locator("#total")).to_have_text("5 / 25")
    caption("Five discoveries unlock the next region.")
    page.locator("#focusDive").click()
    page.locator("#next").click()
    expect(page.locator("#sector")).to_contain_text("MIDNIGHT GARDEN")
    expect(page.locator("#worldTransition")).to_be_hidden(timeout=4000)
    caption("New worlds have distinct creatures, colors and landmarks.")
    page.locator("#immersive").click()
    expect(page.locator("body")).to_have_class(re.compile("immersive-dive"))
    caption("Immersive view. Live SmartSpectra mode is separate and requires consent.")
    page.keyboard.press("Escape")
    assert not errors,errors
    assert not requests,requests
    video=page.video
    ctx.close()
    video.save_as(str(out/"BreatheQuest_Camera_Free_3D_Walkthrough.webm"))
    original=Path(video.path())
    if original.exists() and original.name!="BreatheQuest_Camera_Free_3D_Walkthrough.webm":original.unlink()
    browser.close()
    print("Recorded verified browser gameplay, no synthetic/real biometric data or network requests.")
