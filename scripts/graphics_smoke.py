"""Actual WebGL browser test, camera-free; Chromium uses its software GL adapter."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chromium' if not os.getenv('CHROMIUM_PATH') else None,executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport={'width':1440,'height':960})
    errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print('Browser console:',m.text,flush=True) if m.type in ('warning','error') else None)
    page.route('http**/*',lambda route:(requests.append(route.request.url),route.abort()))
    page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    renderer=page.evaluate("""()=>{const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl');return gl?gl.getParameter(gl.VERSION):null}""")
    print('WebGL probe:',renderer,'game errors:',errors,flush=True)
    assert renderer, 'CI browser does not expose WebGL'
    if os.getenv('BREATHEQUEST_VISUAL_DIR'):
        directory=Path(os.environ['BREATHEQUEST_VISUAL_DIR']);directory.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(directory/'initial-diagnostic.png'))
    expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl',timeout=15000)
    expect(page.locator('#rendererState')).to_contain_text('WEBGL')
    assert page.locator('#world3d').evaluate("el=>el.getContext('webgl').getParameter(el.getContext('webgl').VERSION)").startswith('WebGL')
    page.evaluate('document.fonts.ready')
    if os.getenv('BREATHEQUEST_VISUAL_DIR'):
        directory=Path(os.environ['BREATHEQUEST_VISUAL_DIR']);directory.mkdir(parents=True,exist_ok=True)
        page.screenshot(path=str(directory/'landing.png'))
    page.locator('#quickDive').click()
    expect(page.locator('#mode')).to_have_text('PRACTICE')
    page.locator('#focusDive').click()
    expect(page.locator('#focusDive')).to_have_attribute('aria-pressed','true')
    expect(page.locator('body')).to_have_class('focus-dive')
    if os.getenv('BREATHEQUEST_VISUAL_DIR'):page.screenshot(path=str(directory/'focus-dive.png'))
    page.locator('#graphics').uncheck()
    expect(page.locator('.scene')).to_have_attribute('data-graphics','compatibility')
    expect(page.locator('#rendererState')).to_contain_text('COMPATIBILITY')
    page.locator('#graphics').check()
    expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl')
    page.locator('#reduced').check()
    expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl')
    # A GPU loss must leave manual gameplay running; restoration can resume 3D.
    supported=page.locator('#world3d').evaluate("el=>{const ext=el.getContext('webgl').getExtension('WEBGL_lose_context');if(ext){ext.loseContext();return true}return false}")
    if supported:
        expect(page.locator('.scene')).to_have_attribute('data-graphics','compatibility')
    page.locator('#focusDive').click()
    expect(page.locator('#focusDive')).to_have_attribute('aria-pressed','false')
    page.set_viewport_size({'width':390,'height':844})
    page.evaluate('window.scrollTo(0,0)')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    if os.getenv('BREATHEQUEST_VISUAL_DIR'):page.screenshot(path=str(directory/'mobile.png'))
    assert not requests,requests
    assert not errors,errors
    print('WebGL rendered, focus dive, manual 2D fallback, reduced motion, context loss, mobile viewport, no API requests: PASS')
    browser.close()
