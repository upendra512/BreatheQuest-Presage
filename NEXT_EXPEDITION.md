# BreatheQuest — Next Expedition (merged December 28, 2026)

**Final update:** This was developed on a separate branch to protect the original v2.0.0 submission. The verified implementation was merged on December 28 before the contest deadline. The [new real live recording and release](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.1.0) supersede the earlier statements below that a fresh recording was still needed: four optional channels reported readiness, the live chest tide changed and the sample counter passed 2,000; the experimental blink trial failed (0/3 prompted hits) and camera switch control remained disabled. The recording also shows manual switch scanning and automatic expiry. It is not a medical or clinical accuracy evaluation. The [original v2.0.0 release](https://github.com/upendra512/BreatheQuest-Presage/releases/tag/v2.0.0) and old recording remain intact. Windows/Ubuntu tests and all seven browser smoke scripts passed on the [verified source commit](https://github.com/upendra512/BreatheQuest-Presage/actions/runs/52244699565).

## Development notes (historical context)
 
This branch is a later product iteration, **not evidence for the existing Presage contest submission**. Its optional live features remain experimental. The user reported that the expanded live mode worked on their laptop; the cockpit redesign does not independently establish fresh signal validity. The submitted main branch, earlier contest-polish branch, article and recorded demo are untouched. No paid service, new dependency, external hosting or biometric replay was added.

## What we learned from other public entries

| Entry | Design strength | Original BreatheQuest response |
|---|---|---|
| [Tidebreath](https://dev.to/ebrahemelmetwaly/tidebreath-a-submarine-you-steer-with-your-breath-2pfe) | Multiple live channels, honest camera-free mode, reported Windows cardio model provisioning issues | Chest-only remains the default; separately opted-in expanded profile adds four requested metric types and a reversible live current. If native startup fails, select Chest only and explicitly reconnect. |
| [Mercusuar](https://dev.to/kumazani_mashayaka/mercusuar-a-lighthouse-you-steer-with-your-breath-and-your-blinks-1gc2) | Distinct interactions for multiple signals, careful missing-data UX | Each optional channel has a distinct job: ripple texture, glow cadence, speaking-aware current assist, calibrated single-switch navigation. Unavailable is unavailable, not a fabricated reading. |
| [Roundelay](https://dev.to/vincentt/roundelay-a-balloon-puzzle-flown-by-your-breath-and-your-own-recorded-ghost-571n) | A central gameplay constraint beyond a sensor visualizer; honest replay vs live distinction | Five original acoustic cartography routes with unique relay order, 15 depth targets, connected luminous echo paths curved by the live current, no recorded biometric inputs. All routes remain playable manually, with optional dwell interaction. |
| [One Switch](https://dev.to/pawan003/one-switch-a-voice-and-a-call-bell-for-people-who-cant-move-or-speak-pressed-with-your-face-22c1) | Measures prompted hits and unintended activations, with adaptable scanning speed | Large keyboard/switch action target, 1.5–4 s scanning intervals, explicit 24-second camera-gesture trial requiring 3/3 hits and zero unintended events; manual control remains available. These are gameplay accessibility features, not a clinical assistive device. |

These are design observations from the authors' public accounts, not independently reproduced competitor test results or a claim of superiority. No competitor assets, code, levels or recordings were copied.

## Try the current branch

1. Start camera-free: open `review/BreatheQuest_Practice.html` locally, no key or network. Choose Launch Dive.
2. On the Dive tab, Echo route displays the three relay colors and depths. Navigate to each requested relay and select Chart echo. The connected echo map appears in the scene. Repeat across five regions. Enable optional auto-chart to trigger after 1.2 seconds at the correct depth.
3. On the Dive tab, select Enable switch scan. Choose the highlighted action with the large button or Space when the button or canvas is focused. Change the interval to suit your preference. The highlighted action can move, pulse sonar, pause/resume, advance, chart an echo, stop camera or end switch mode.
4. For genuine live testing use the local app (see existing README) and select Sensors or Live camera setup. Default profile is Chest only. Extra signal collection requires selecting Expanded and confirming camera consent before press Connect. Breathe normally; no score is tied to breathing speed, pulse or facial movement.

## Expanded profile (experimental)
 
The installed SmartSpectra 3.5.0 SDK's documented enum constants are CHEST_BREATHING, BREATHING_RATE, PULSE_RATE, BLINKING, TALKING. See [SDK documentation](https://smartspectra.presagetech.com/docs/nodejs/metrics). The adapter imports the documented protobuf decoder from the messages subpath. Native rate and pulse require stable observations with increasing timestamps. Facial detection also requires stable, fresh observations. Blink detection requires a continuous comfortable deliberate closure and release (420–1200 ms), an observed open state first, and a refractory interval. Ordinary, stuck, stale, or speaking-associated events are suppressed in software tests; a real person's unintended activations must still be measured.

- Chest trace → original normalized tide and optional depth assistance. Reverse current setting adjusts gameplay polarity without claiming inhale/exhale.
- Breathing rate → decorative ripple spacing, no target.
- Pulse → faint ocean glow cadence, not a health score or measurement readout.
- Talking → pauses automatic current assistance and camera switch activation, not manual play (camera detection, no microphone).
- Blink → optional experimental switch only after a rest/prompt trial and separate enable action. No emergency, communication or health use. A planned selection near a scan boundary is ignored, and a stale/missing camera signal disarms the switch. Keyboard switch remains functional.

The current in the echo path is only a game effect; no biometric history is kept. Raw fields are discarded in the loopback server after deriving bounded channels. Bounded rate/pulse-derived parameters are visible to the owning tab in memory, not recorded. Consent, no app-level uploads, SDK telemetry disabled, two-minute session and auto cleanup remain intact. The SDK still requires its documented online authentication/service usage and may process derived measurements under its own policies. If expanded mode fails, stop and manually reconnect with Chest only, rather than silently restarting or claiming signals are live.

## Evidence status
- Unit/protobuf tests: synthetic test messages and pure game rules; not live measurements.
- Browser tests: camera-free traversal, actual rendered WebGL where available, single-input navigation, all 15 relay positions and optional auto-chart. API fixture test routes simulated responses only within the test browser and does not open a camera, authenticate or generate live evidence.
- Real webcam: user-reported working expanded profile on the previous interface; no independent new camera capture or claim that all five signals work on that hardware. The previous submitted chest-trace recording remains separate.
- Cost: existing npm dependencies only; browser and testing tools are free; no paid API or billing change.


## Cockpit update

- A single persistent ocean viewport, instrument rail, keyboard-accessible Dive / Atlas / Journal / Sensors / Settings tabs, and always-available flight controls replace the stacked dashboard.
- Five atlas thumbnails are camera-free screenshots from this game's own WebGL worlds. Journal thumbnails use its original creature renderer, with no asset downloads.
- Active camera sessions can be stopped from the masthead, even outside the Sensors tab; immersive mode retains its separate stop button. Both invoke the existing consent-session stop logic.
- The offline HTML retains a network-blocking CSP and excludes live API code. It uses the same cockpit and original graphics without authentication or camera access.
- To update your existing Windows checkout: `git switch next-expedition`, `git pull --ff-only origin next-expedition`, `npm ci`, `npm test`, then start the local server as before. No key needs to be committed or pasted into chat.

## Recovery operations and cinematic renderer

The optional **Recovery ops** view in Dive adds five multi-stage sorties. It does not replace the original camera-free or breath-assisted life survey, echo cartography, or region unlocks. Use WASD / arrows or the directional helm (single-input scan also has Left and Right).

1. Follow the bearing/range readout to the first lost instrument, and pulse Sonar (Space when the ocean is focused) once it enters sonar range. Distant pulses do not reveal it.
2. The contact appears on the radar and in the ocean as an original 3D instrument. Approach it and release movement for one second to recover the data.
3. Recover three instruments in the indicated sequence, then navigate to the survey dock and hold position for the upload. No time limit, penalty, breath holding, or camera is required. Pilot movement and signal loss cannot fabricate recovery.
4. Repeat in the remaining four worlds after unlocking them through the existing life survey. Completed sorties receive an Atlas badge. Replay is optional; returning to Life survey preserves in-memory partial sortie state during that page session. The next visit can resume that state; refresh stores only completed sortie IDs. Reset journal also clears recovery completion.

The new underwater lighting and smooth-normal vehicle, specimen and instrument meshes are generated in `world3d.js`. Atlas thumbnails are actual camera-free engine captures. All gameplay is available if WebGL fails. See `GRAPHICS.md` for details.

Browser tests cover the five recovery routes via real keyboard movement, sonar, dwell, dock and journal reset. No user webcam or biometrics are simulated for evidence. The original contest repository branch, article and demo remain untouched.


## Perspective Explorer mode

**Explore 3D** is an optional world-space, third-person perspective survey across the five regions. It uses one WebGL depth buffer for terrain, vehicle, lifeforms and water particles. Original procedural meshes, lighting, caustics, volumetric-style fog, sonar sweep, positional markers and minimal HUD create an in-world view. Travel with W/S, turn A/D, rise/descend Q/E, Space to reveal nearby lifeforms; release controls near each target to survey. Five contacts per region; region selection and restart do not change the classic journal. Explorer progress is in memory only. Motion is bounded rather than full mesh collision physics.

Live camera sessions are started explicitly in the existing sensor console; entering Explorer does not start a camera. Fresh validated chest motion gently affects vertical drift and lighting when enabled, while optional validated rate texture and pulse tempo affect water and glow. Missing/disabled/reduced signals stay neutral; manual vertical motion always overrides drift. Stop camera inside Explorer or return to the console. No signal is required for discovery.

Visual inspiration, not copied designs or assets: [Underwater Game](https://dribbble.com/shots/24148285-Underwater-game), [Unity Underwater Game](https://dribbble.com/shots/1760017-Unity-Underwater-Game), and [Underwater Adventures](https://dribbble.com/shots/1147557-Underwater-Adventures-Select-Level). WebGL required for Explorer; return to classic compatibility mode if unavailable. The offline preview is camera-free only. Verify with `npm run check && npm test`, `node scripts/build_practice.mjs` and `python scripts/explorer_smoke.py`. A new live webcam recording from the entrant is still needed for upgraded demo evidence. No paid assets or APIs.
