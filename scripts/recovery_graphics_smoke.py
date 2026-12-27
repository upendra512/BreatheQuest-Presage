"""Real WebGL recovery contact, model draw and GPU error smoke; no camera."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
    errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('http**/*',lambda r:(requests.append(r.request.url),r.abort()))
    page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl',timeout=15000)
    page.locator('#recoveryToggle').click()
    expect(page.locator('#recoveryRange')).to_have_text('Distant')
    for _ in range(3):page.locator('#left').press('Space')
    expect(page.locator('#recoveryRange')).to_have_text('Sonar range',timeout=10000)
    page.locator('#ping').click();expect(page.locator('#recoveryAction')).to_have_text('Contact located')
    page.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl')
    assert page.locator('#world3d').evaluate("el=>el.getContext('webgl').getError()")==0
    if os.getenv('BREATHEQUEST_RECOVERY_CONTACT_SCREENSHOT'):page.screenshot(path=os.environ['BREATHEQUEST_RECOVERY_CONTACT_SCREENSHOT'])
    assert not errors,errors;assert not requests,requests
    print('Real WebGL recovery contact located, beacon rendered with no GL error, no network: PASS',flush=True)
    b.close()
