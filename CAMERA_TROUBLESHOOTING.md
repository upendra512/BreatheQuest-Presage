# Camera capture troubleshooting

Use a stationary webcam, even front lighting and a visible face/upper chest. Close other camera applications and pause screen recording while testing. The SDK requires sustained frame capture; its validation code 11 means frame rate too low. Code 5 means too dark. No signal is synthesized when either occurs.

From the same PowerShell terminal with your free developer key configured, stop the running server and optionally request the first enumerated camera and lower-resolution 30 fps capture:

```powershell
$env:BREATHEQUEST_CAMERA_INDEX = '0'
$env:BREATHEQUEST_CAMERA_PROFILE = 'low'
npm start
```

Camera indices come from `SmartSpectraSDK.availableCameras()`; use an index matching a known physical or already-available virtual camera. The `low` profile requests 640x480 at 30 fps; `720p` requests 1280x720 at 30 fps. Actual frame rate depends on hardware. Remove both environment variables to restore the SDK default. If a profile is rejected, choose another one; do not bypass measurement validation or purchase hardware solely for the challenge. Verify a genuinely validated session with increasing samples before recording. See https://presagetech.com/docs/smartspectra-sdk/measurement-quality.
