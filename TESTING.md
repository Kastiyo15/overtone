# GTR-3 acceptance checklist
## Automated verification
- npm run check: deterministic assets, app manifest and offline fingerprint.
- npm test: manifest, settings defaults/validation, backup privacy and stale restores, route allowlist, viewer validation, transaction doubles, service-worker scope and request allowlist.
- GTR-3: theory fixtures, all supported roots across formula definitions, inversion/voicing validation, MIDI spelling roundtrips, scale/chord positions, harmony, arpeggios, malformed inputs.
- No production data was used. Chromium launch was attempted but its installed wrapper points to a missing executable; all live browser tests below remain pending.

## Browser and device checks (disposable profile)
1. Serve the parent directory at localhost and open /overtone/. Confirm Home shows the configured 10 minutes, 24 frets and silent mode, with no practice numbers. Switch each nav item, test refresh/deep link/back, inspect console.
2. Settings: change theme dark/light/system, fret count, handedness, goal and silent mode. Refresh. Verify persisted values and mobile layout at 320, 390, 768 and desktop widths; no page overflow. Test keyboard focus, modal close/Escape and return focus, reduced motion, safe areas, actual iPhone PWA.
3. Open two tabs and change different settings; ensure both changes persist, events/focus refresh other tabs. Export settings, edit, preview backup, cancel, preview again and restore. Verify recovery, malformed and wrong-app rejection, stale-preview rejection. Use a disposable profile only.
4. Wait for offline shell readiness, reload offline, change settings, refresh and check. Reconnect. Build a changed version; close old app documents and reopen. Other app caches must remain unchanged. Verify install on iOS independently.
5. Serve Dashboard and Overtone under the same origin and register overtone. Open iframe; verify handshake and no duplicate safe-area padding. Standalone unaffected. Try invalid frame/origin/session messages; no widget snapshot should exist. Actual Dashboard tile registration is not performed by this release.
6. Confirm no private exports, tokens or synthetic records inside repo. On a failed screen capture console and reproduce. No production deployment until reviewed.

## Rollback
Retain a copy/commit of the full ZIP. Revert source via GitHub when needed, rebuild coherent shell, close app tabs; do not clear browser storage or other apps' caches.
