# BreatheQuest 2.1 — The Living Tide Expedition

## December 28, 2026 — final 2.1 expedition update

[Final narrated and captioned demo (2 minutes)](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.1.0) · [Existing DEV entry](https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn) · [Expansion guide](NEXT_EXPEDITION.md) · [Passing Windows, Ubuntu and browser checks](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/52244699565)

This release expands the original game with original perspective WebGL exploration, sonar, acoustic cartography, optional recovery sorties, a redesigned cockpit and accessible single-input scan controls. All 25 discoveries across five regions remain available without camera access. The actual fresh Windows recording shows consent, validated changing live chest-motion tide, all four optional readiness channels (breathing rate, pulse, talking and blink) and more than 2,000 live samples; the experimental blink trial did not pass (0/3 prompted hits), so camera switch activation remained disabled. Manual switch scanning and automatic camera session expiry are shown separately. Readiness is not proof of clinical accuracy or reliable blink control. The practice HTML is camera-free; free API key access is needed only for live mode. No paid assets or API subscription were used.

The 84-test unit suite passed on Windows and Ubuntu, and all seven browser smoke scripts passed. The original 77-second v2.0.0 release, observations and checklist below are retained as historical evidence.


Solo entry for Presage SmartSpectra SDK Challenge: Round Two. A non-medical underwater exploration game. A live camera-derived chest-motion trace creates gentle tide movement in the world and vessel; manual steering is always available. Explore five sequentially unlocked worlds and collect 25 distinct fictional lifeforms in your field journal. No rewards for reaching a particular breathing rate, holding breath, or performing breathing exercises.

## Judge review — 77 seconds

[Published DEV entry](https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn) · [Watch/download captioned live demo](https://github.com/upendra512/BreatheQuest-Presage/releases/download/v2.0.0/BreatheQuest_Live_Demo.mp4) · [Release and subtitles](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0)

| Video time | Observable evidence |
|---|---|
| 0:00–0:13 | Expedition atlas and journal; camera off |
| 0:13–0:24 | Explicit consent followed by connection and validation |
| 0:24–0:44 | VALIDATED live sample counter and changing current, lighting and creature movement |
| 0:44–1:01 | Midnight Garden exploration, sonar and journal progress from 5 to 7 lifeforms |
| 1:01–1:07 | Reduced-motion and high-contrast options |
| 1:07–1:17 | Explicit camera stop, cleared session and manual play remains available |

**Why optional sensing matters:** the chest-motion signal changes several ecosystem effects and can assist navigation, but a person is never required to achieve a target breathing rate or provide camera access to complete the game. The [live recording](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0) proves actual sensing; the [automated test results](TEST_RESULTS.md) establish camera-free progression, bounded signal handling, consent and cleanup independently. Neither is a medical or wellness outcome study.

## Demo and live verification

Recorded on a Windows laptop on December 27, 2026 using the real SmartSpectra SDK 3.5.0. The camera-off state transitions through explicit consent, connection, and validation; the actual in-game live sample count reaches 1,818, the displayed current changes direction, and the journal advances from 5 to 7 discoveries in Midnight Garden. The final camera-stop state shows OFF, no samples, and the clear-buffer message. The recording was edited for length, narration, captions and legibility; no sensor values were recreated. See the [2.0 release](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0) for the demo video.

## Run free on your own Windows laptop

Prerequisites: Node.js 20 or newer, a browser, and (only for live mode) a webcam and a free Presage developer API key.
```powershell
npm ci
npm test
npm start
```
Open http://127.0.0.1:4173. Choose **Play without camera**. No account is used in practice mode. The actual platform SDK is pinned at 3.5.0 and supported native packages are downloaded by npm; they are not bundled in this source archive.

For genuine live mode:
1. Register for a free API key at https://physiology.presagetech.com/. Use free access only; do not upgrade to a paid plan or enter billing details. Verify the available free credits. If there is no free capacity, stop and contact the organizer.
2. Stop the server, then in the same local PowerShell:
   ```powershell
   $env:PRESAGE_API_KEY = [System.Net.NetworkCredential]::new("", (Read-Host "Paste your Presage API key" -AsSecureString)).Password
   try { npm start } finally { Remove-Item Env:PRESAGE_API_KEY -ErrorAction SilentlyContinue }
   ```
   Copy the key from your developer dashboard directly into the hidden prompt; never put it in chat, source code, screenshots, or command-line arguments. After stopping the server, clear your clipboard if you copied the key and check that the environment variable is gone.
3. Open the local page. Read the camera disclosure, explicitly check consent, then choose **Connect live SmartSpectra**. Center yourself with chest visible and normal lighting; breathe normally. Wait for VALIDATED and a count of live samples. The world-effect panel, creature sway, lighting, particles and water current respond to actual SDK data. Calibration is rolling and relative to each session, not a health or breathing score.
4. Move using keyboard or onscreen controls. Stop motion near a lifeform to scan (do not hold your breath). Observe live currents, loss-of-signal neutral behavior, and manual fallback. Stop at any time. Session cap: 2 minutes; page heartbeat lease: 10 seconds.
5. Record real live SDK behavior and the stop/clear state. A screenshot of practice mode is not live evidence. The contest requires a demo clearly showing the live Presage signal; public hosting is optional, but a public source repo and DEV post are required. Only publish after real verification. Follow [the live demo checklist](LIVE_DEMO_CHECKLIST.md) and [submission handoff](SUBMISSION_CHECKLIST.md).

## Design and architecture
- `server.mjs`: loopback-only Node server, real SmartSpectraSDK native camera input, validation events, protobuf decode, safety shutdown and explicit consent endpoint. `camera-session.mjs` enforces unique per-tab tokens, exclusive ownership, revocable consent, timed lease, and fail-closed cleanup. `sdk-adapter.mjs` requests only chest breathing metrics. No key embedded in client pages. Native SDK supports Windows x64, macOS Apple Silicon, and Linux x64/ARM64 subject to documented requirements.
- `signal.mjs`: short rolling chest-signal normalization, duplicate/out-of-order rejection, validation and staleness gate; no interpretation of normal/abnormal breathing or health status.
- `public/`: original hand-authored canvas graphics and interactive game, keyboard/pointer controls, visible source state, user-controlled reduced motion, optional tide assist, and a journal with five regions. `dive-engine.js` isolates deterministic game rules.
- Local camera authorization and SDK authentication are distinct; camera consent is revoked on explicit stop or loss of page contact.
- Practice mode uses only manual controls and ambient decorative animation; no generated biometric samples.

## Consent and data handling
Only a consenting adult user should test this project. The user must opt in before the native SDK requests camera access. The app records no video, images, raw measurement logs, names or persistent health data. Only the requested chest breathing metric is used (no pulse or other measurements requested). Only the latest 72 chest trace values are held in memory, plus non-identifying sample count and normalized game input; cleared when stopped. No app analytics or cloud storage. Aggregate SDK telemetry is explicitly disabled using `enableTelemetry: false`; accumulated output disabled; no AI Insights requested. SDK authentication contacts Presage, whose privacy policy applies and describes possible service-side processing of derived measurements for Insights. The app does not itself request Insights or send raw video externally. Do not claim the vendor backend is wholly offline. See https://presagetech.com/legal/privacy-policy and https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy. No medical advice, diagnosis, treatment or hidden monitoring.

## Verified so far
- Native SmartSpectra SDK 3.5.0 installs and loads.
- Official SDK protobuf wire-format decoder verified against an explicitly synthetic unit test packet. It is **not live camera evidence**.
- Node regression tests cover: consent/token, no-key fail closed, signal quality/reset, timestamps, SDK protobuf adapter, exclusive owner, lease expiry, cancellation during startup, SDK error cleanup, manual traversal, validated current and bounds.
- [Latest UI and SDK CI](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/52117683921): **46 tests passed on Windows and Ubuntu**, plus desktop/mobile Chromium regression covering all 25 discoveries, atlas unlocking, accessibility settings and persistence; see TEST_RESULTS.md. CI does not use a camera or API key; live validation is separately demonstrated in the recorded desktop session.
- Historical 1.x practice screenshot marked CAMERA OFF / PRACTICE; not current 2.0 or live-camera evidence.

## Expedition 2.0

| World | Survey |
|---|---|
| Lumen Reef | Sunlit reef nursery |
| Midnight Garden | Bioluminescent garden |
| Crystal Caverns | Crystal chambers |
| Lost Sanctuary | Submerged ruins |
| Abyssal Kingdom | Deep-ocean refuge |

The atlas unlocks worlds sequentially, retains completed surveys after reload, and allows revisiting unlocked worlds. All 25 discoveries are attainable without a camera. The game uses original procedural scenery; its ambient animation never represents fake measurements.

### Ecosystem response

`signal.mjs` calculates a rolling quantile-based adaptive relative input from validated chest-motion packets. `public/ecosystem.js` translates the signed bounded input to water displacement, particle drift, creature sway and light intensity. Stale, unvalidated and malformed input yields neutral effects. Manual steering takes precedence over tide drift, and discoveries never depend on the signal magnitude or breathing performance. Reduced motion suppresses sensor-driven animation, while the separately adjustable effect strength can turn it off.

Controls: arrows or W/S, onscreen buttons, adjustable steering speed, sonar text, pause, high contrast, and a resettable discovery-only journal. The setup guide shows whether the server has a configured key but never exposes the key.

## Expedition improvements

The field journal saves only discovered lifeform identifiers in local browser storage, never camera frames, signals or keys. Reset it from the journal panel. Sonar provides text direction to the closest undiscovered lifeform; progress displays the full expedition. Pause stops movement and scanning, not the camera: use Stop camera to end the measurement session. Manual navigation never depends on biometric input.

## Submission
**[Published DEV challenge entry — December 27, 2026](https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn)** · [Release and demo video](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0)

Deadline: 28 Dec 2026 13:29 IST. The separate public repository contains source/setup but no API keys, node_modules, or personal data. The challenge uses a single DEV post with #presagechallenge and the official template. Primary category: Best Game or Interactive Experience; accessibility and wellbeing design is intentionally non-clinical. One prize maximum. Include genuine live demo and consent/data handling section. No paid hosting needed. Disclose AI-assisted development and verify consent and public demo contents.

References: https://dev.to/challenges/presage-2026-12-09 and https://presagetech.com/docs/smartspectra-sdk/nodejs
