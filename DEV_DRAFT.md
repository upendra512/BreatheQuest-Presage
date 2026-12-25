# BreatheQuest: a reef that moves with you

**Draft only — live camera demonstration pending.**

A gentle exploration game where the world responds to a consenting player's natural breathing-related chest movement using the Presage SmartSpectra SDK. No breath targets, no medical assessment and no pressure to change breathing. Discover ten lifeforms across two regions and complete a field journal, with manual navigation and practice mode available to everyone.

**Prize categories:** Best Game or Interactive Experience; all entries also considered for the overall awards.

**SDK integration:** Pinned SmartSpectra Node SDK 3.5.0; native local camera, chest breathing metric only, validation status, timestamped protobuf measurement packets, rolling normalized chest motion mapped to a tide input. Invalid quality becomes neutral immediately and stale signals become neutral after four seconds. The player retains manual control. Actual SDK import and synthetic protobuf decode regression test verified; live camera evidence remains required.

**Consent and data handling:** Explicit opt-in, camera off by default, exclusive per-tab local session only, no raw camera recording or persistent biometric storage. Up to 72 recent chest-signal values in memory and a normalized game control; cleared on stop. No optional AI Insights; aggregate SDK telemetry disabled. The SDK contacts Presage to authenticate; vendor privacy policy applies. Session expires at two minutes or after ten seconds without page contact. The practice mode uses no camera or synthetic biometric data. This is not a medical device.

**Demo to record after validation:** Start in camera-off practice; show consent and actual camera start; show validated metric count and a live tide moving the craft; adjust position using manual controls; show real loss/reacquisition handling if it occurs naturally; stop and show cleared input. Do not stage or fabricate sensor values. Include link to public source repository and setup instructions. Disclose AI assistance and review source before submission.

### Latest gameplay polish

Text sonar guides the player toward undiscovered lifeforms, with a persistent local field journal and an expedition progress bar. The journal stores only discovery identifiers and can be reset; it stores no measurement data. Pause freezes movement and scanning, while Stop camera explicitly releases the measurement session. The live demonstration remains pending and must be recorded with actual SmartSpectra input.
