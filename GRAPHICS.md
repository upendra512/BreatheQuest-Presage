# Cinematic 3D ocean layer

The original 2D dive rules are unchanged. The new renderer supplies real depth-tested WebGL meshes for terrain, rock formations, coral/kelp, crystals, submerged architecture and abyssal vents. Five deterministic palettes and geometry sets, directional lighting, caustics, fog and a depth-following camera give each scene its own character. The vessel and lifeform scan interface remain a 2D overlay for precise play: this is a hybrid 2.5D exploration game, not a six-axis simulator.

- 3D scenery uses the browser's WebGL implementation and no external dependencies or assets. The settings toggle or an unavailable/lost context selects the existing Canvas2D fallback.
- The game consumes the same validated live effect as previously. It does not store frames or send sensor measurements to the renderer. No new server routes other than a static JS asset; consent and API behavior are unchanged.
- Reduced motion freezes procedural animation and camera parallax. Focus Dive expands the play surface without hiding Stop Camera.
- Run `npm ci && npm test && npm run check`. Build the offline reviewer version with `node scripts/build_practice.mjs`; it never requests a camera or makes network requests.
- Run `python scripts/graphics_smoke.py` with Playwright and Chromium (including SwiftShader), and `python scripts/practice_smoke.py` for the full camera-free expedition.

A genuine consenting webcam check of the upgraded review branch is still required before replacing the previously demonstrated live version.
