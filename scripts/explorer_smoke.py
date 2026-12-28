"""Camera-free browser tests: actual WebGL, free roam, sonar, region selection and fallback."""
import os,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
def wait(predicate,seconds=60):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if predicate():return
        time.sleep(.05)
    raise AssertionError('Flight condition not reached')
with sync_playwright() as p:
    path=os.getenv('CHROMIUM_PATH')
    args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist']
    browser=p.chromium.launch(executable_path=path or None,args=args)
    page=browser.new_page(viewport={'width':1100,'height':720})
    errors=[];requests=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:print('console',m.text,flush=True) if m.type=='error' else None)
    page.route('http**/*',lambda route:(requests.append(route.request.url),route.abort()))
    page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    page.evaluate("document.querySelector('#graphicsQuality').value='low'")
    page.locator('#explorerLaunch').click()
    expect(page.locator('#explorerScreen')).to_have_attribute('data-renderer','webgl',timeout=30000)
    expect(page.locator('#explorerSignal')).to_contain_text('CAMERA OFF')
    pos=lambda:list(map(float,page.locator('#explorerCanvas').get_attribute('data-position').split(',')))
    start=pos()
    page.keyboard.press('Space')
    expect(page.locator('#explorerTarget')).to_contain_text('Moon jelly',timeout=30000)
    print('Sonar contact identified',flush=True)
    page.keyboard.down('w')
    wait(lambda:pos()[2]<-5.1)
    page.keyboard.up('w')
    expect(page.locator('#explorerCount')).to_have_text('1 / 5',timeout=60000)
    assert pos()[2]<start[2]
    print('First lifeform surveyed',flush=True)
    page.keyboard.down('d');wait(lambda:int(page.locator('#explorerHeading').inner_text().rstrip('°'))>32);page.keyboard.up('d')
    page.keyboard.down('w');wait(lambda:pos()[0]>1);page.keyboard.up('w')
    page.keyboard.down('q');wait(lambda:pos()[1]>1.2);page.keyboard.up('q')
    page.locator('#explorerPause').click();paused=pos();page.wait_for_timeout(600);assert pos()==paused
    page.locator('#explorerPause').click()
    page.evaluate("document.querySelector('#graphicsQuality').value='auto'")
    for i,name in enumerate(['Lumen Reef','Midnight Garden','Crystal Caverns','Lost Sanctuary','Abyssal Kingdom']):
        page.locator('#explorerRegion').select_option(str(i))
        expect(page.locator('#explorerTitle')).to_have_text(name)
        expect(page.locator('#explorerScreen')).to_have_attribute('data-renderer','webgl')
        page.wait_for_timeout(400)
        assert page.locator('#explorerCanvas').evaluate("el=>el.getContext('webgl').getError()")==0
        if os.getenv('BREATHEQUEST_VISUAL_DIR'):
            folder=Path(os.environ['BREATHEQUEST_VISUAL_DIR']);folder.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(folder/f'explorer-{i}.png'))
        print('Verified 3D region:',name,flush=True)
    page.keyboard.press('Escape');expect(page.locator('#explorerScreen')).to_be_hidden()
    page.locator('#quickDive').click();expect(page.locator('#mode')).to_have_text('PRACTICE')
    assert not errors,errors
    assert not requests,requests
    print('PASS: actual WebGL, x/y/z movement, sonar, survey, pause, all five worlds, no network.',flush=True)
    browser.close()
    browser=p.chromium.launch(executable_path=path or None,args=['--no-sandbox','--disable-dev-shm-usage','--disable-webgl'])
    page=browser.new_page(viewport={'width':900,'height':700});page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    page.locator('#explorerLaunch').click();expect(page.locator('#explorerScreen')).to_have_attribute('data-renderer','unavailable')
    expect(page.locator('#explorerMessage')).to_contain_text('Return to cockpit')
    page.locator('#explorerExit').click();expect(page.locator('#explorerScreen')).to_be_hidden()
    page.locator('#quickDive').click();expect(page.locator('#mode')).to_have_text('PRACTICE')
    print('PASS: safe compatibility fallback.',flush=True);browser.close()
