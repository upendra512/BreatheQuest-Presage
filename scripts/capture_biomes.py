"""Regenerate atlas art from actual camera-free WebGL renders. Run the offline build first."""
from pathlib import Path
import base64, os
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist'])
 page=b.new_page(viewport={'width':1440,'height':960},reduced_motion='reduce')
 page.route('http**/*',lambda r:r.abort())
 page.goto((root/'review/BreatheQuest_Practice.html').as_uri())
 page.evaluate("localStorage.setItem('breathequest.journal.v1',JSON.stringify(Array.from({length:25},(_,i)=>Math.floor(i/5)+':'+i%5)))")
 page.reload()
 expect(page.locator('.scene')).to_have_attribute('data-graphics','webgl',timeout=15000)
 page.locator('#tab-atlas').click()
 # Capture only the actual procedural world, excluding all UI/labels. No external assets.
 page.add_style_tag(content=".scene{width:384px!important;height:208px!important;min-height:208px!important;max-height:208px!important;border:0!important;border-radius:0!important}.scene>*:not(#world3d){visibility:hidden!important}.scene:after{display:none!important}")
 css=['/* Actual game-engine renders captured at 384 × 208, not external artwork. */']
 for i in range(5):
  page.locator('#worldMap button').nth(i).click()
  page.wait_for_timeout(450)
  path=page.locator('.scene').screenshot(animations='disabled',type='jpeg',quality=76)
  css.append('.world-tile[data-region="'+str(i)+'"] .world-thumb{background-image:url("data:image/jpeg;base64,'+base64.b64encode(path).decode()+'")}')
  print('Captured original biome',i,flush=True)
 (root/'public'/'biome-art.css').write_text('\n'.join(css)+'\n')
 b.close()
