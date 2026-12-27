# Verification — BreatheQuest

- `npm test`: **16 passing**, including official SDK protobuf decoder (synthetic fixture, not live), exclusive camera owner, startup cancellation, heartbeat and absolute lease, fail-closed SDK error, signal validation, timestamp monotonicity, stale/flat/invalid signals, reset, manual traversal, optional tide assist and bounds.
- `npm run check`: passed; Node syntax validation.
- Native SDK 3.5.0 loaded successfully; its enum for chest breathing is available. Native camera enumeration returned zero cameras on the build machine. No key used, no paid services called.
- Actual Chromium browser smoke: consent required, missing key rejected, practice source labeled CAMERA OFF, ten discoveries across two regions, field journal 10/10, reduced-motion toggle, no horizontal overflow at 390px, zero uncaught page errors. See `scripts/browser_smoke.py` and `practice-proof.png` (practice, not biometric data).
- Actual camera startup, authenticated data stream, live tide and quality-loss/reacquisition need a free API key and a consenting adult with webcam. Unit tests use injected adapter events solely to verify lifecycle; no simulated signals appear as a product live mode. No paid registration, checkout, upgrade, or cloud hosting needed.

## December 25 expansion
- 30 dependency-independent tests passed locally on Node 24, including new exact-boundary signal, malformed payload, cleanup, late lease, resource privacy, and journal tests.
- The 31st test imports the official SDK decoder. The fresh workspace could not install the SDK from its offline npm cache; the full suite is delegated to the public GitHub CI matrix. No real webcam measurement has been performed.
- The browser smoke test now checks persistent discovery-only storage, pause and reset. Local Chromium could not start because its executable was missing; GitHub's Ubuntu browser job provides fresh Chromium.

## December 26 — Expedition 2.0
- Local dependency-independent suite: 41 passing; added five-region traversal and unlocks, adaptive offset/scale invariance, 1,800-packet bounded buffer, independent visual effects, malformed/invalid input neutrality, reduced motion and manual control priority.
- Official SDK decoder and desktop/mobile Chromium suite run in the public CI matrix; the real camera and authenticated stream remain unverified until a consenting human runs the application.
- Browser regression checks 25 discoveries, sequential atlas locks, revisit, completion, local persistence/reset, high contrast, effect strength, speed, pause and mobile layout. The older practice screenshot is historical, not an image of 2.0.

## December 27 release audit
- [Final 2.0 Actions run](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/51929023935) for commit `fb245d856e5ccc49078ad8cea84e5e2f8d799002`: Windows and Ubuntu both passed all **42 tests**, including the actual SDK decoder with a synthetic packet; Chromium browser job passed. The 25-item exploration and mobile-width regression were exercised with the camera off.
- A fresh local syntax check passed on December 27. The scratch machine does not contain the vendor SDK package; the local re-run therefore cannot pass its SDK import test, despite the preceding successful official CI run. No live camera validation is implied.

## December 27 — verified live gameplay and visual release
- [UI and SDK CI](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/52117683921) at commit `d98c50626062a152d6f90b3f33e4a59002c0f410`: 46 automated tests on Windows and Ubuntu, plus Chromium browser regression. This supersedes the earlier 42-test milestone.
- Separate real Windows camera recording: consent checked, real SDK 3.5.0 connection, VALIDATED telemetry rising from 0 to 1,818 samples, upward/downward current, live lighting and creature sway, two lifeform discoveries (5/25 to 7/25), reduced motion and high contrast, explicit camera stop and empty counter. No raw camera view or API key is visible in the recording.
- Demo evidence does not demonstrate every synthetic test failure mode, nor does it establish a medical or wellbeing outcome. [Release and captioned demo](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0).
