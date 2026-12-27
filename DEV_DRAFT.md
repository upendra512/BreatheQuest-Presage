# BreatheQuest 2.0: an ocean that moves with you

> Archived submission outline. The final entry was [published on DEV on December 27, 2026](https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn). For exact final wording and prize categories, see the published article.

## What I Built

The ocean in BreatheQuest responds to a player's natural chest movement, not a target breathing rate. Explore five distinct original underwater biomes, discover 25 fictional lifeforms, and complete a persistent field journal. Every discovery is achievable using manual controls alone. No medical claims, no breath holding, no competition over biometric measurements.

## Prize Categories

Best Game or Interactive Experience (primary); Best Accessibility or Wellbeing Use (non-clinical design); also automatically considered for the overall award. No clinical or validated wellbeing benefit claimed.

## Demo

[Captioned 77-second genuine SmartSpectra webcam demo](https://github.com/upendra512/BreatheQuest-Presage/releases/download/v2.0.0/BreatheQuest_Live_Demo.mp4). The recorded game UI shows explicit consent, real SDK validation, 1,818 samples, actual ecosystem response, discoveries rising from 5/25 to 7/25, and Stop camera clearing the signal.

[Public source and setup](https://github.com/upendra512/BreatheQuest-Presage) · [Release CI](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/52117683921) · [Test results](https://github.com/upendra512/BreatheQuest-Presage/blob/main/TEST_RESULTS.md).

To run: install Node.js 20+, clone the repository, run `npm ci`, `npm test`, and `npm start`, then open http://127.0.0.1:4173. Practice mode needs no key. Live mode requires a consenting adult, a working webcam and your own free Presage developer key. The README explains a hidden PowerShell prompt that keeps the key out of source, browser and command arguments.

## How I Used the SmartSpectra SDK

The native Node SDK is pinned to version 3.5.0. After explicit consent, it obtains timestamped chest-motion measurements and validation data. The adapter decodes SDK protobuf packets; a rolling relative quantile scale maps the chest trace to a bounded signed game input. Water displacement, particle drift, creature sway and illumination respond to it. Bad or stale samples produce neutral effects. The manual controls retain priority; the game never rewards a particular breathing pattern.

Five biome maps unlock in order, and completed regions can be revisited. Text sonar, adjustable speed and effect strength, high contrast and reduced motion give control to the player. Ambient graphics in practice mode are never represented as biometric data.

46 automated tests passed independently on the Windows and Ubuntu GitHub runners; real Chromium additionally completed all five regions and checked all 25 discoveries, persistence, accessibility settings and the mobile layout. Official decoder compatibility was tested using a synthetic wire packet, not a live sensor. Real authenticated webcam streaming was demonstrated in the recorded Windows session; CI remains camera-free.

## Consent and Data Handling

Camera off by default; explicit opt-in before any SDK camera request; exclusive per-tab session with revocable consent; two-minute session limit and ten-second page heartbeat. Stop explicitly releases the camera and clears measurements. No app recordings, snapshots, raw signal logs, personal identifiers, analytics or cloud storage. Only the requested chest-motion metric is used. Up to 72 values remain temporarily in memory, along with the normalized game input and sample count. The field journal saves discovered IDs only and can be reset. No optional AI Insights are requested; SDK aggregate telemetry is disabled. SDK authentication contacts Presage and its privacy terms apply. See the [privacy documentation](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy) and [vendor privacy policy](https://presagetech.com/legal/privacy-policy). The game is non-medical.

## What I learned

Human sensing is most useful when it adds expression without becoming a gate to participation. Separating visual response from progression also made deterministic testing possible. The work uses original procedural graphics and AI-assisted coding and documentation. The final article was fully AI-generated and explicitly disclosed as such; the entrant supplied project direction and the actual webcam recording. No paid APIs or hosting were required.
