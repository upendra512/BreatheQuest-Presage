# Verification — BreatheQuest

- `npm test`: **16 passing**, including official SDK protobuf decoder (synthetic fixture, not live), exclusive camera owner, startup cancellation, heartbeat and absolute lease, fail-closed SDK error, signal validation, timestamp monotonicity, stale/flat/invalid signals, reset, manual traversal, optional tide assist and bounds.
- `npm run check`: passed; Node syntax validation.
- Native SDK 3.5.0 loaded successfully; its enum for chest breathing is available. Native camera enumeration returned zero cameras on the build machine. No key used, no paid services called.
- Actual Chromium browser smoke: consent required, missing key rejected, practice source labeled CAMERA OFF, ten discoveries across two regions, field journal 10/10, reduced-motion toggle, no horizontal overflow at 390px, zero uncaught page errors. See `scripts/browser_smoke.py` and `practice-proof.png` (practice, not biometric data).
- Actual camera startup, authenticated data stream, live tide and quality-loss/reacquisition need a free API key and a consenting adult with webcam. Unit tests use injected adapter events solely to verify lifecycle; no simulated signals appear as a product live mode. No paid registration, checkout, upgrade, or cloud hosting needed.
