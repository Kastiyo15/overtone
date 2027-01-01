# GTR-6 acceptance checklist
## Automated verification
- npm run check: deterministic assets, app manifest and offline fingerprint.
- npm test: manifest, settings defaults/validation, backup privacy and stale restores, route allowlist, viewer validation, transaction doubles, service-worker scope and request allowlist.
- GTR-3: theory fixtures, all supported roots across formula definitions, inversion/voicing validation, MIDI spelling roundtrips, scale/chord positions, harmony, arpeggios, malformed inputs.
- No production data was used. Chromium launch was attempted but its installed wrapper points to a missing executable; all live browser tests below remain pending.

## Browser and device checks (disposable profile)
1. Serve the parent directory at localhost and open /overtone/. Confirm Home shows the configured 10 minutes, 24 frets and silent mode, with no fabricated practice numbers. Switch each nav item, test refresh/deep link/back, inspect console.
2. Settings: change theme dark/light/system, fret count, handedness, goal and silent mode. Refresh. Verify persisted values and mobile layout at 320, 390, 768 and desktop widths; no page overflow. Test keyboard focus, modal close/Escape and return focus, reduced motion, safe areas, actual iPhone PWA.
3. Open two tabs and change different settings; ensure both changes persist, events/focus refresh other tabs. Export settings, edit, preview backup, cancel, preview again and restore. Verify recovery, malformed and wrong-app rejection, stale-preview rejection. Use a disposable profile only.
4. Wait for offline shell readiness, reload offline, change settings, refresh and check. Reconnect. Build a changed version; close old app documents and reopen. Other app caches must remain unchanged. Verify install on iOS independently.
5. Serve Dashboard and Overtone under the same origin and register overtone. Open iframe; verify handshake and no duplicate safe-area padding. Standalone unaffected. Try invalid frame/origin/session messages; no widget snapshot should exist. Actual Dashboard tile registration is not performed by this release.
6. Confirm no private exports, tokens or synthetic records inside repo. On a failed screen capture console and reproduce. No production deployment until reviewed.

## Rollback
Retain a copy/commit of the full ZIP. Revert source via GitHub when needed, rebuild coherent shell, close app tabs; do not clear browser storage or other apps' caches.

## GTR-4 Explore browser acceptance (pending)
- Open Explore with standard 24 frets. Verify the default C major notes, root and C/E/G triad marks; choose F# major and check E#.
- Switch Notes/Scales/Chords/Arpeggios, select degrees/intervals/pattern and change root/pattern. Verify formula and pattern update; chord/arpeggio overlays show possible tone locations rather than guaranteed voicings.
- At a phone viewport (320 and 390 pixels), verify Auto shows five fret positions, first/last windows, start selector, 7-position and full-neck horizontal scroll, without page overflow. Rotate/re-size and confirm usable controls.
- Filter to strings 1–3; toggle each string, retain at least one, reset. Tap a highlighted and outside note; confirm note/octave and matching pitch classes; clear.
- Use keyboard Tab into the board, Arrow keys/Home/End and Space/Enter. Confirm visible focus and screen reader labels. In Settings change handedness/12/22/24 frets; check visual mirroring, absolute numbering and range clamping without changing physical string identities.
- Navigate away/back, change appearance and reload offline; verify current settings remain. Explorer filter choices intentionally last for the current page session only; no learning results are recorded.


## GTR-5 Train browser acceptance (pending)
- Configure each topic, difficulty and session length. Narrow to one string/fret; verify note and find-note tasks remain solvable, including accidentals. Test left-handed visual order.
- In a mixed session answer correctly, incorrectly, request a hint, skip, pause and resume, and reload during question and feedback states. Verify no solution labels before feedback; select all notes for multi-answer questions, and accept any correct position in a locate question.
- Check session result counts, skipped exclusion from accuracy, missed-question feedback and recent session history. End a partially completed session and check the retained attempts; a session with no answers should show no accuracy.
- Open two tabs and attempt to answer the same question; ensure only one write succeeds, the other tab refreshes and the stored count remains correct.
- With a disposable profile, test offline practice after shell install and reload, storage failure, navigation away from Train and resume. Validate at 320/390px, keyboard and screen-reader behavior. Practice timer is elapsed visible question time, not session wall-clock time, and unsubmitted time may be lost on reload.
- Confirm preferences-only backup never claims to contain attempts. No XP, mastery, daily goal enforcement, review scheduling or cloud sync is implemented by this batch.


## GTR-6 learning acceptance (browser pending)
- On a profile with prior GTR-5 practice, compare history before and after upgrading. Confirm that due cards and seven topic mastery rows populate once (refresh, pause/resume, end and archive). On a fresh profile, accuracy remains unmeasured; add starter cards once and confirm 14 cards, no fabricated attempts.
- Open Learn, filter topic, choose 5/10/20 cards, reveal each answer, rate Again/Hard/Good/Easy, and verify the displayed next interval and immediate due-count changes. Pause, reload, resume the remaining due cards. Check no answer text is in the visible/accessible DOM before reveal.
- Rate the same due card in two tabs. Only the first grade should commit; the other tab should refresh and not duplicate the event. Complete interactive practice and verify new cards and unaided mastery update. Hints, skips and incorrect responses lower unaided recall; self-ratings do not change mastery.
- Test recommendations from Home, Train and Progress. They configure topic and difficulty, not auto-start. A saved active practice session is never discarded.
- Check the 320/390px mobile layout, dark/light/system, keyboard and screen reader, reduced motion, PWA offline review and persistence after reconnect. With synthetic corrupt data or storage failure, confirm no prior records are overwritten and errors are visible.
- Preferences export still excludes practice and review data. Keep the existing local storage and close older tabs when updating.
