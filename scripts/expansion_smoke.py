"""Browser verification of post-contest mechanics. No real or simulated camera
is opened: the optional SDK UI test injects explicitly labelled fixture responses."""
from pathlib import Path
import os,re,time,subprocess
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-webgl'])
    page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    errors=[];network=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('http**/*',lambda route:(network.append(route.request.url),route.abort()))
    page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    expect(page.locator('#echoCount')).to_have_text('0 / 5 routes')
    expect(page.locator('#expandedPanel')).to_be_hidden()
    # Fixture only unlocks regions. Relay puzzles must be solved through real UI.
    page.evaluate("localStorage.setItem('breathequest.journal.v1',JSON.stringify(Array.from({length:25},(_,i)=>Math.floor(i/5)+':'+i%5)))")
    page.reload()
    page.locator('#quickDive').click()
    def depth():return float(re.search(r"top:\s*([0-9.]+)",page.locator('#pointer').get_attribute('style')).group(1))
    def aim(target):
        diff=target-depth()
        if abs(diff)<3:return
        key='ArrowDown' if diff>0 else 'ArrowUp'
        page.locator('#ocean').focus()
        page.keyboard.down(key)
        try:
            end=time.monotonic()+5
            while time.monotonic()<end:
                d=depth()
                if (diff>0 and d>=target-1.3) or (diff<0 and d<=target+1.3):break
                page.wait_for_timeout(25)
            else:raise AssertionError(('depth did not move',target,depth()))
        finally:page.keyboard.up(key)
    for region in range(5):
        page.locator('#tab-atlas').click()
        page.locator('#worldMap button').nth(region).click()
        page.locator('#tab-mission').click()
        for relay in range(3):
            tag=page.locator('.echo-target').inner_text()
            target=int(re.search(r'(\d+)%',tag).group(1))
            aim(target)
            page.locator('#echoPulse').click()
            expect(page.locator('.echo-done')).to_have_count(relay+1)
        expect(page.locator('#echoCount')).to_have_text(f'{region+1} / 5 routes')
        if region==0 and os.getenv('BREATHEQUEST_EXPANSION_SCREENSHOT'):page.locator('.echo-panel').screenshot(path=os.environ['BREATHEQUEST_EXPANSION_SCREENSHOT'])
    page.locator('#switchToggle').click()
    expect(page.locator('#switchActivate')).to_contain_text('Up')
    before=depth()
    page.locator('#switchActivate').click()
    # The switch changes the model immediately; the pointer is rendered by requestAnimationFrame.
    # Wait for that visible change rather than racing the next paint.
    page.wait_for_function("before => parseFloat(document.querySelector('#pointer').style.top) < before", arg=before, timeout=1200)
    page.locator('#switchInterval').select_option('1500')
    expect(page.locator('#switchActivate')).to_contain_text('Down',timeout=2500)
    before=depth()
    page.locator('#switchActivate').press('Space')
    page.wait_for_function("before => parseFloat(document.querySelector('#pointer').style.top) > before", arg=before, timeout=1200)
    page.locator('#switchToggle').click()
    expect(page.locator('#switchDeck')).to_be_hidden()
    page.locator('#tab-journal').click()
    page.locator('#clearJournal').click()
    page.locator('#tab-mission').click()
    expect(page.locator('#echoCount')).to_have_text('0 / 5 routes')
    page.locator('#autoEcho').check()
    expect(page.locator('.echo-done')).to_have_count(1,timeout=8000)
    page.locator('#autoEcho').uncheck()
    assert not errors,errors
    assert not network,network
    print('Camera-free: 15 relays / 5 complete puzzles; optional dwell; one-button and Space switch; zero network requests: PASS',flush=True)
    page.close()
    # Loopback API responses are fixtures. Never use them as live evidence.
    env={**os.environ,'PORT':'4191'};env.pop('PRESAGE_API_KEY',None)
    with subprocess.Popen(['node','server.mjs'],cwd=root,env=env,stdout=subprocess.PIPE,text=True) as server:
        try:
            assert '127.0.0.1:4191' in server.stdout.readline()
            page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
            errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            model={'active':False,'valid':True,'start':None}
            def fixture(route):
                path=route.request.url.rsplit('/',1)[-1]
                if path=='session': data={'token':'fixture-only','ready':True,'state':'idle'}
                elif path=='start':
                    model['start']=route.request.headers
                    model['active']=True;data={'state':'measuring'}
                elif path=='stop':model['active']=False;data={'state':'idle'}
                else:
                    data={'state':'measuring' if model['active'] else 'idle','profile':'ecosystem','quality':'live' if model['valid'] else 'reposition','live':model['valid'],'tide':.5,'samples':12,'hint':'EXPLICIT AUTOMATED FIXTURE — not live evidence','secondsRemaining':60,'sdkVersion':'fixture','expanded':{'rateTexture':.35,'pulseTempo':1.2,'talking':False,'gestureReady':True,'gesture':None}}
                route.fulfill(json=data)
            page.route('**/api/**',fixture)
            page.goto('http://127.0.0.1:4191')
            # Tab navigation is keyboard-accessible and selecting a tab cannot start a camera.
            page.locator('#tab-mission').focus()
            page.keyboard.press('ArrowRight')
            expect(page.locator('#tab-atlas')).to_have_attribute('aria-selected','true')
            expect(page.locator('#deck-mission')).to_be_hidden()
            page.keyboard.press('End')
            expect(page.locator('#deck-settings')).to_be_visible()
            assert model['start'] is None
            page.locator('#liveSetup').click()
            page.locator('#sensorProfile').select_option('ecosystem')
            page.locator('#camera').click()
            assert model['start'] is None
            page.locator('#consent').check()
            page.locator('#camera').click()
            expect(page.locator('#rateChannel')).to_contain_text('Live')
            expect(page.locator('#pulseChannel')).to_contain_text('Live')
            expect(page.locator('#blinkChannel')).to_contain_text('Live')
            assert model['start']['x-sensor-profile']=='ecosystem'
            assert model['start']['x-camera-consent']=='yes'
            expect(page.locator('#gestureArm')).to_be_disabled()
            page.set_viewport_size({'width':390,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            expect(page.locator('#headerStop')).to_be_visible()
            page.set_viewport_size({'width':1440,'height':1000})
            model['valid']=False
            expect(page.locator('#rateChannel')).to_have_text('Unavailable')
            expect(page.locator('#pulseChannel')).to_have_text('Unavailable')
            page.locator('#tab-atlas').click()
            expect(page.locator('#headerStop')).to_be_visible()
            page.locator('#headerStop').click()
            expect(page.locator('#headerStop')).to_be_hidden()
            page.locator('#tab-sensors').click()
            expect(page.locator('#source')).to_have_text('CAMERA OFF')
            expect(page.locator('#sensorProfile')).to_be_enabled()
            assert not model['active']
            assert not errors,errors
            print('Injected API fixture only: opt-in profile, consent header, availability, gesture interlock, signal-loss/stop clearing: PASS',flush=True)
        finally:server.terminate()
    browser.close()
