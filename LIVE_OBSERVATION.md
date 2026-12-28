# Live SmartSpectra integration observation

This is optional and separate from camera consent. It measures the game's integration behavior, not physiological accuracy. The camera-free reviewer build has no receipt feature and cannot claim to demonstrate the SDK.

## Run a real, consenting session

1. Set your free Presage developer key in the local terminal (never in a commit or screen recording), then run `npm ci`, `npm test`, and `npm start`.
2. Open http://127.0.0.1:4173. Set the camera consent checkbox and the separate optional session-summary checkbox.
3. Sit comfortably in even front lighting and breathe normally. Connect live SmartSpectra. Show the live source, validated sample count, and game effects; steer manually if desired. Do not deliberately change breathing to obtain a result.
4. Explore for 45–75 seconds, within the two-minute lease. Show the optional session panel, then click Stop camera & clear signal. The UI should show camera off and neutral effects.
5. If you wish, download the JSON summary and review it before sharing. A successful stop should be recorded as `stop-confirmed`, or an automatic reported end as `server-idle`. If no validated signal was observed, do not present the receipt as proof of live integration. Discard the summary when finished.

## What is (and is not) measured

- Accepted sample count is the last observed monotonically increasing SDK adapter count; it can include calibration samples, and can omit data after the last status poll.
- Observed validated seconds are conservative: only adjacent validated status polls at most 1.2 seconds apart contribute time. It is not SDK frame-rate, accuracy, or continuous uptime.
- Time to first validated means elapsed time until the first poll with a validated SDK status, not sensor latency.
- Current changes count rendered game-current category changes observed at polls, not physiological cycles. Reduced motion or zero effect strength can yield zero.
- Neutral fallback transitions count observed valid-to-invalid changes or failed status polls, not the deliberate stop.
- Summary is a local, self-reported UI observation, not independently signed evidence. A real uncut demo should accompany it.

No raw signal samples, camera frames, identity, wall-clock date, API key, or session token enter the JSON. The optional summary is held in memory until discarded, a new session begins, or the page closes. Nothing is automatically saved or uploaded; downloading creates a local file only. The native SDK and original privacy/lease policy remain unchanged. The browser fixture in CI uses synthetic status objects strictly to test software behavior, not to claim live camera validation.
