# Camera-free reviewer edition

This optional artifact is separate from the original SmartSpectra-powered submission. It does not demonstrate live chest-motion control. The live integration is documented in the [submitted demo](https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn).

## Try it

1. Download [BreatheQuest_Practice.html](./BreatheQuest_Practice.html) using GitHub's Download raw file button.
2. Open the downloaded file in a modern browser. No Node.js, API key, webcam, or server is needed.
3. Choose **Explore 3D** for a full-screen free-roam survey. Use W/S to move, A/D to turn, Q/E for depth, Space for sonar. Approach a contact and release controls to survey. Choose any region; Escape returns to the cockpit.
4. Choose **Classic dive** or **Start expedition** for the original game. Use W/S, the arrow keys, or the console buttons. Release near a lifeform and wait for the scan. Complete the reef to unlock the next world.
5. Try reduced motion, gentle steering, or high contrast in Settings. The journal contains discovery IDs only (browser storage availability can vary for local files).

## Optional reviewer feedback

If you actually tried the game, which movement or scan interaction was unclear? Was the first discovery easy to make? Did accessibility settings help? What would you change first?

If you only watched the submitted live demo, please distinguish that from playing the offline edition. Honest negative feedback is useful. No votes, likes, or favorable reviews are requested. Report reproducible problems via the repository's issue tracker or directly to the project owner. Include your browser, steps and expected versus observed behavior, but never API keys, webcam footage, biometrics or private personal information.

## Reproduce

`node scripts/build_practice.mjs` generates the HTML from the unchanged game sources. The camera/network code is intentionally excluded and the preview has a restrictive Content Security Policy. `python scripts/practice_smoke.py` tests the generated local file; it requires Playwright and Chromium.
