# The Living Tide — immersive expedition update

This review-branch upgrade keeps the existing SmartSpectra SDK adapter and the
camera ownership, validation and timeout contracts. It adds:

- Original WebGL submersible mesh, enhanced biome-specific landmark geometry,
  animated cinematic launch menu, region transitions, low-power graphics mode
  and immersive view (Escape or Exit View returns to the console). The 2D
  compatibility renderer remains fully playable.
- One optional sonar landmark in each of the five existing worlds. Map any
  landmark by approaching its depth and pulsing sonar; these are independent
  of the 25 collectible organisms and are never required to unlock regions.
  Landmark stamps are session-only; the saved journal still stores only
  discovery identifiers. Completing 25 discoveries unlocks a local PNG
  expedition card.
- Optional procedural non-musical ocean ambience and sonar/discovery sounds,
  muted by default, stopped when the tab is hidden; no remote assets.
- Optional stronger live steering. Only a fresh validated SmartSpectra tide
  can move the vessel; manual input overrides it and loss of signal returns
  to neutral. No breathing-rate goals, breath holding, pulse targets or
  clinical claims.
- Normalized tide-history chart from fresh validated SDK-derived game current,
  not a raw chest trace or vital measurement. A bounded transient in-memory
  history is cleared on invalid/stale status or stop; never written to disk,
  included in receipts or uploaded. Existing aggregate observation remains
  separately opt-in. Offline reviewer build has no live API or synthetic
  biometric input.

## Judge walkthrough
1. Open the offline reviewer HTML to try manual gameplay, sonar landmarks,
   3D/fallback settings, the atlas and expedition journal.
2. For live mode, locally install the pinned Node SDK, set your own free
   PRESAGE_API_KEY securely, and use the explicit consent flow. Observe
   validated samples, normalized tide and current. Breathe normally.
3. Optionally enable stronger live steering; manual input still overrides.
   Turn away briefly to check neutral signal fallback, then return to normal
   framing. Stop and verify the chart clears. A real webcam test must be
   performed by a consenting participant; synthetic tests validate only UI.
4. View the existing submitted live demonstration for its original version;
   do not claim it validates newly added features. Record a fresh consenting
   live test before replacing the submission video.

No paid APIs, hosting, fonts, art or audio services are required.
