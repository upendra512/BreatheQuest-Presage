"""Real camera-free UI traversal of all five recovery sorties. No API fixtures
or sensor data. Fixture unlocks existing atlas ONLY; all recovery progress is earned
through keyboard movement, sonar, proximity and dwell."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os,re,time
root=Path(__file__).resolve().parents[1]
routes=[
 ([(22,27),(71,44),(62,76)],(35,57)),
 ([(73,23),(26,49),(57,76)],(30,66)),
 ([(63,31),(26,72),(76,59)],(42,42)),
 ([(25,57),(70,77),(59,24)],(34,38)),
 ([(72,74),(23,32),(67,42)],(35,69)),
]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-webgl'])
    page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
    errors=[];network=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('http**/*',lambda r:(network.append(r.request.url),r.abort()))
    page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
    page.evaluate("localStorage.setItem('breathequest.journal.v1',JSON.stringify(Array.from({length:25},(_,i)=>Math.floor(i/5)+':'+i%5)))")
    page.reload()
    # Mechanics coverage is intentionally independent of GPU performance.
    page.locator('#tab-settings').click();page.locator('#graphics').uncheck()
    page.locator('#quickDive').click()
    def x():return int(re.search(r'\d+',page.locator('#pilotReadout').inner_text()).group())
    def depth():return float(re.search(r'top:\s*([0-9.]+)',page.locator('#pointer').get_attribute('style')).group(1))
    def aim_axis(read,goal,neg,pos):
        if abs(read()-goal)<1.5:return
        sign=1 if goal>read() else -1;key=pos if sign>0 else neg
        page.locator('#ocean').focus();page.keyboard.down(key)
        try:
            end=time.monotonic()+7
            while time.monotonic()<end:
                if (sign>0 and read()>=goal-1.2) or (sign<0 and read()<=goal+1.2):break
                page.wait_for_timeout(20)
            else:raise AssertionError((key,goal,read()))
        finally:page.keyboard.up(key)
    def aim(target):
        aim_axis(x,target[0],'ArrowLeft','ArrowRight')
        aim_axis(depth,target[1],'ArrowUp','ArrowDown')
    for region,(contacts,dock) in enumerate(routes):
        page.locator('#tab-atlas').click();page.locator('#worldMap button').nth(region).click();page.locator('#tab-mission').click()
        page.locator('#recoveryToggle').click()
        expect(page.locator('#recoveryPanel')).to_be_visible()
        expect(page.locator('#recoverySteps li[data-state=done]')).to_have_count(0)
        if region==0:
            # Start outside sonar range; the wrong pulse cannot reveal the target.
            page.locator('#ping').click();expect(page.locator('#recoveryAction')).to_have_text('Awaiting sonar')
            start=x();page.locator('#left').focus();page.locator('#left').press('Space');page.wait_for_timeout(100);assert x()<start
            start=x();page.locator('#pause').click();page.locator('#ocean').focus();page.keyboard.down('ArrowRight');page.wait_for_timeout(200);page.keyboard.up('ArrowRight');assert x()==start
            page.locator('#pause').click()
        for k,t in enumerate(contacts):
            aim(t)
            print('Contact approached:',region+1,k+1,flush=True)
            # The target in range still requires a real sonar pulse.
            expect(page.locator('#recoveryAction')).to_have_text('Awaiting sonar')
            page.locator('#ping').click()
            expect(page.locator('#recoverySteps li[data-state=done]')).to_have_count(k+1,timeout=6000)
            if region==0 and k==0:
                page.locator('#surveyMode').click();expect(page.locator('#recoveryPanel')).to_be_hidden()
                page.locator('#recoveryToggle').click();expect(page.locator('#recoverySteps li[data-state=done]')).to_have_count(1)
        expect(page.locator('#recoveryAction')).to_have_text('Return to dock')
        aim(dock)
        expect(page.locator('#recoveryAction')).to_have_text('Sortie complete',timeout=6000)
        expect(page.locator('#recoverySteps li[data-state=done]')).to_have_count(4)
        expect(page.locator('#recoveryCount')).to_have_text(f'{region+1} / 5')
        print('Recovery sortie completed:',region+1,flush=True)
        if os.getenv('BREATHEQUEST_RECOVERY_SCREENSHOT') and region==0:
            page.screenshot(path=os.environ['BREATHEQUEST_RECOVERY_SCREENSHOT'])
    assert page.evaluate("JSON.parse(localStorage.getItem('breathequest.recovery.v1')).join(',')")=='0,1,2,3,4'
    page.reload();page.locator('#tab-atlas').click();expect(page.locator('.recovered-mark')).to_have_count(5)
    page.locator('#tab-mission').click();page.locator('#recoveryToggle').click();expect(page.locator('#recoveryCount')).to_have_text('5 / 5')
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.locator('#tab-journal').click();page.locator('#clearJournal').click();page.locator('#tab-mission').click();page.locator('#recoveryToggle').click()
    expect(page.locator('#recoveryCount')).to_have_text('0 / 5')
    assert not network,network
    assert not errors,errors
    print('Five recovery sorties: 15 sonar contacts, five dock returns, lateral controls, pause, persistence, reset, mobile, zero network: PASS',flush=True)
    browser.close()
