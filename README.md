# BreatheQuest — The Living Tide

New solo entry candidate for Presage SmartSpectra SDK Challenge: Round Two. A non-medical underwater exploration game. A live camera-derived chest-motion trace creates gentle tide movement in the world and vessel; manual steering is always available. Explore Lumen Reef and Midnight Garden and collect ten distinct lifeforms in your field journal. No rewards for reaching a particular breathing rate, holding breath, or performing breathing exercises.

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
3. Open the local page. Read the camera disclosure, explicitly check consent, then choose **Connect live SmartSpectra**. Center yourself with chest visible and normal lighting; breathe normally. Wait for VALIDATED and a count of live samples. The current visualization and ship motion respond to actual SDK data.
4. Move using keyboard or onscreen controls. Stop motion near a lifeform to scan (do not hold your breath). Observe live currents, loss-of-signal neutral behavior, and manual fallback. Stop at any time. Session cap: 2 minutes; page heartbeat lease: 10 seconds.
5. Record real live SDK behavior and the stop/clear state. A screenshot of practice mode is not live evidence. The contest requires a demo clearly showing the live Presage signal; public hosting is optional, but a public source repo and DEV post are required. Only publish after real verification.

## Design and architecture
- `server.mjs`: loopback-only Node server, real SmartSpectraSDK native camera input, validation events, protobuf decode, safety shutdown and explicit consent endpoint. `camera-session.mjs` enforces unique per-tab tokens, exclusive ownership, revocable consent, timed lease, and fail-closed cleanup. `sdk-adapter.mjs` requests only chest breathing metrics. No key embedded in client pages. Native SDK supports Windows x64, macOS Apple Silicon, and Linux x64/ARM64 subject to documented requirements.
- `signal.mjs`: short rolling chest-signal normalization, duplicate/out-of-order rejection, validation and staleness gate; no interpretation of normal/abnormal breathing or health status.
- `public/`: original hand-authored canvas graphics and interactive game, keyboard/pointer controls, visible source state, user-controlled reduced motion, optional tide assist, and a journal with two regions. `dive-engine.js` isolates deterministic game rules.
- Local camera authorization and SDK authentication are distinct; camera consent is revoked on explicit stop or loss of page contact.
- Practice mode uses only manual controls and ambient decorative animation; no generated biometric samples.

## Consent and data handling
Only a consenting adult user should test this project. The user must opt in before the native SDK requests camera access. The app records no video, images, raw measurement logs, names or persistent health data. Only the requested chest breathing metric is used (no pulse or other measurements requested). Only the latest 72 chest trace values are held in memory, plus non-identifying sample count and normalized game input; cleared when stopped. No app analytics or cloud storage. Aggregate SDK telemetry is explicitly disabled using `enableTelemetry: false`; accumulated output disabled; no AI Insights requested. SDK authentication contacts Presage, whose privacy policy applies and describes possible service-side processing of derived measurements for Insights. The app does not itself request Insights or send raw video externally. Do not claim the vendor backend is wholly offline. See https://presagetech.com/legal/privacy-policy and https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy. No medical advice, diagnosis, treatment or hidden monitoring.

## Verified so far
- Native SmartSpectra SDK 3.5.0 installs and loads.
- Official SDK protobuf wire-format decoder verified against an explicitly synthetic unit test packet. It is **not live camera evidence**.
- Node regression tests cover: consent/token, no-key fail closed, signal quality/reset, timestamps, SDK protobuf adapter, exclusive owner, lease expiry, cancellation during startup, SDK error cleanup, manual traversal, validated current and bounds.
- Desktop and mobile practice-mode interaction tested in real Chromium; see TEST_RESULTS.md. No camera or API key in the build environment; actual camera startup and real signal are still unverified.
- Practice screenshot marked CAMERA OFF / PRACTICE.

## Expedition improvements

The field journal saves only discovered lifeform identifiers in local browser storage, never camera frames, signals or keys. Reset it from the journal panel. Sonar provides text direction to the closest undiscovered lifeform; progress displays the full expedition. Pause stops movement and scanning, not the camera: use Stop camera to end the measurement session. Manual navigation never depends on biometric input.

## Submission
Deadline: 28 Dec 2026 13:29 IST. The separate public repository contains source/setup but no API keys, node_modules, or personal data. Publish one DEV post using #presagechallenge and the official template; select Best Game or Interactive Experience and only select Accessibility/Wellbeing if the final implementation warrants that category. One prize maximum. Include genuine live demo and consent/data handling section. No paid hosting needed. Disclose AI-assisted development and verify consent and public demo contents.

References: https://dev.to/challenges/presage-2026-12-09 and https://presagetech.com/docs/smartspectra-sdk/nodejs
