# BreatheQuest — cinematic ocean renderer

The renderer is original WebGL 1 geometry with a 2D gameplay/HUD layer. It is a stylized hybrid 2.5D exploration game with two-axis piloting, **not** an unrestricted six-axis simulator.

## Graphics

- Five deterministic environments have textured seabeds, smooth-normal irregular rocks, regional vegetation, sea fans, crystals, ancient architecture and vent chimneys. The shader computes procedural caustics, directional lighting, underwater extinction, highlights and a distance-aware fog color; animated light shafts are generated in the water background.
- The pressure vessel features a smooth convex hull, metal rings, viewport fasteners, skids, thruster shroud, vents, antennas and flood lamps. It turns and banks with manual piloting. All five creature families are true shaded triangle meshes with animated appendages and distinct biome colors; the recovery instruments have their own model. The HUD and optional journal illustrations are still Canvas/HTML.
- Schools of fish move as decorative 3D geometry, and the world pans gently as the player moves horizontally or vertically. Existing validated SmartSpectra channels still only alter bounded game effects; no biometric data is retained or used as a gameplay score.
- Static meshes are uploaded once per region, not regenerated each frame. Seven reusable actor meshes share the lighting shader. Low graphics quality reduces framebuffer resolution and shader texture detail. Reduced motion freezes ambient animation and visual banking; manual world position still changes with pilot movement. WebGL loss or disabling the graphics toggle selects the original Canvas2D compatibility renderer.
- All meshes, shaders and art are produced locally using original code. No paid assets, dependencies, downloads, proprietary game assets or third-party rendering service.

## Play and test

`npm ci && npm run check && npm test`. Run `npm start` and open the local URL, or open `review/BreatheQuest_Practice.html` without camera, key or network. Rebuild that file with `node scripts/build_practice.mjs`.

`python scripts/graphics_smoke.py` runs all five scenes in Chromium with actual WebGL and checks fallback/context loss. `python scripts/capture_biomes.py` regenerates the atlas JPEGs from the actual WebGL canvas; rebuild the offline file afterward. The other browser smoke tests intentionally use the compatibility renderer for reliable gameplay timing, and recovery rules have independent unit coverage. `python scripts/recovery_graphics_smoke.py` checks an actual WebGL sonar contact and instrument drawing with no GPU errors. These are not GPU frame-rate benchmarks or new webcam observations.

The native SmartSpectra session, consent, 2-minute lease, and validated signal path remain unchanged. A new consenting webcam run on the user's Windows hardware is still required before calling this branch's final combination of graphics and live mode independently verified.

The optional audio setting also drives local non-musical sound effects: sonar returns, recovery and docking cues, a depth-filtered ocean ambience and a steering-responsive motor hum. No sound is played before opt-in; mute and tab visibility stop both continuous sources.
