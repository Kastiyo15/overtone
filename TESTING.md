# REF-3/4 acceptance checklist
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
5. Serve Dashboard and Overtone under the same origin and register overtone. Open iframe; verify handshake and no duplicate safe-area padding. Standalone unaffected. Try invalid frame/origin/session messages; no widget snapshot should exist unless explicitly enabled. Actual Dashboard tile registration is not performed by this release.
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


## GTR-7 engagement acceptance (browser pending)
- Upgrade a disposable GTR-6 profile with existing practice/reviews. Confirm historical XP, completed sessions, streaks and achievements reflect stored activity. On a fresh profile, 0 XP and level 1 are valid, with accuracy unmeasured.
- Answer correctly, incorrectly, with a hint, and skip. Check XP for each distinct task per day (10/2/5/0); repeat a task, refresh, pause, resume and finish the session. Verify no inflated or duplicate rewards. Review a due card and observe +3 XP once for that card/day.
- Start the daily challenge. It configures a normal foundation practice session with all strings, frets 0–12, 10 questions. The challenge advances only for distinct unaided correct questions of the selected topic, including those from ordinary practice. Confirm an active session is preserved. Five distinct correct answers earn 25 XP once.
- Five distinct answered questions or rated flashcards qualify a streak day, irrespective of topic. A skipped question or repeated identical card cannot independently qualify another day. Verify yesterday's streak remains live until today ends; local midnight updates challenge and date strip. Use synthetic clock/date fixtures rather than modifying production data.
- Test daily goal preference 5/10/15/20 minutes. Time excludes hidden/pause periods and is capped per submitted question/rated review at two minutes. Unsubmitted time is not persisted; older GTR-6 reviews have unknown duration and contribute zero time. Change the goal and verify existing activity remains unchanged.
- Confirm Progress lifetime stats, 14-day daily study chart and achievement progress update after committed activity. Test focus, reduced motion, mobile 320/390px, actual iPhone PWA and embed. Test two tabs and offline reload; no duplicate XP should occur.
- The settings export still excludes practice/review data; engagement data is recalculated from source records. No MySpace live widget or cloud sync is enabled.


## GTR-8 game and personal library acceptance (browser pending)
- Play Note Rush, Fret Hunt and Interval Relay. Single tap submits; answers reveal immediately and Next advances. Triad Builder requires exactly three selected pitch classes and explicit submission. Games have ten rounds, no hint/timer, a correct-answer combo and derived score. Skip/incorrect resets combo; completed rounds alone update personal best. Pause, refresh and resume both question and feedback states. Test keyboard controls and left-handed fretboard.
- Verify game answers contribute once to the existing practice, XP, mastery, challenge and flashcard engines. Best scores survive reload and are separate from XP.
- Configure practice on Train, save a named exercise, load/edit/delete it and check guitar fret count changes clamp only loaded copies. No existing session is replaced.
- Build routines from saved exercises, reorder/remove steps, save, then start a run. Complete a step and advance; end a step early and retry. Refresh and check the run index derives from completed sessions. Edit/delete a saved routine or preset while a run exists; the run snapshot remains intact. Try stale step start in two tabs; it must refuse to repeat a completed step. End/finish the run without deleting practice history.
- On Learn, create/rename a collection, search/filter existing cards and toggle membership. Review due cards for that collection; clearing the filter restores the normal due queue. Inspect answers in the library without changing schedules. Removing/deleting a collection never deletes the underlying cards or their review history. Active queue remains a snapshot when membership changes.
- Test library stale-revision and quota failures (synthetic disposable profile), 320/390px, dark/light/system, reduced motion, offline reload and MySpace embed. Preferences-only backup does not include personal library items.


## GTR-9 Shape Lab and guided learning browser acceptance (pending)
- Explore → Shapes: choose CAGED, C major, open C form. Check strings 6→1 are × 3 2 0 1 0 and only sounding chord notes initially appear. Change root and position; context switch adds surrounding major-scale tones, not extra simultaneous chord notes. Toggle shared notes and inspect adjacent positions. Check G and C forms as stretches, not mandatory fingers.
- Select A minor pentatonic and compare all five boxes, then C major pentatonic (relative same pitch classes). Change roots, positions and markers (notes/degrees/sequence). Select three-note-per-string major and modes; inspect chronological pitch sequence and 3 locations per string.
- For triads select each of four qualities, four adjacent string groups and three inversions; verify lowest note is the intended inversion. Try one/two-octave major/seventh arpeggio routes and inspect exact ascending order. Short neck may have fewer complete routes; empty state must be usable.
- Change guitar to 12, 22 and 24 frets and left-handed orientation. Verify fret bounds, visual mirroring, arrows/Home/End/Enter behavior, note inspection and scrolling at 320/390 px. Shape and context markers have distinct text legend and screen reader annotations.
- Learn → Guided learning: open each of eight lessons. Explore concept must select the appropriate workspace/configuration and display the correct board/harmony; related practice must configure a normal topic without destroying active sessions. Mastery status is existing topic evidence only.
  
## GTR-10 theory browser acceptance (pending)
- Explore → Theory: circle major/minor selector, clockwise/counterclockwise keys, alternate spellings at B/Cb, F#/Gb, Db/C#. Check C and A minor have no accidentals, F# has 6 sharps, Gb has 6 flats. Confirm keyboard arrow selection and focus, adjacent/parallel/relative names and no overlap at phone widths.
- Circle selection updates harmony root and major/natural-minor scale. Change harmony root, seven-note scale/mode, triad/seventh selector; verify C major seventh chords Cmaj7, Dm7, Em7, Fmaj7, G7, Am7, Bm7b5. Check unusual tertian sonorities show notes rather than fabricated chord names. Chord/scale drill-down must open the original fretboard map with the selected root/formula.
- Secondary dominants for C include A7 → Dm and B7 → Em. Borrowed chords from C minor include Eb, Fm, Ab and Bb. Compare A natural minor v with harmonic-minor V7 in example progressions. Key-extension panels should hide for non-major/natural-minor harmony modes. Formula reference: all supported scale/chord definitions and interval names/codes/semitones/target note; augmented fourth and diminished fifth remain distinct spellings.
- Revisit Train/Learn/Progress and resume an old practice/game/routine, confirm saved history and card schedules are unchanged, offline shell updates and no other apps' caches are affected. Test standalone, embedded, light/dark/system and reduced motion on a disposable profile.


## GTR-11–14 release checks (browser/device pending)
- Silent default: no sound on page load, fret selection, practice, or navigation. Enable sound, play selected notes (low E open = E2; high E open = E4), intervals, triads, pitch comparisons. Stop/replay, switch tabs, collapse listening panel, background app and toggle silent. Ensure no audio plays automatically. Complete a listening question; reload and verify accuracy persists separately.
- Full backup: generate a populated disposable profile with attempts, flashcards, review ratings, saved exercises, collections, a routine run, ear attempts. Export; change data; import preview; cancel, then restore. Confirm all data and settings return. Restore recovery copy. Try malformed, oversized, wrong-app and stale previews. Close other tabs before confirmed replacement.
- Widgets: zero snapshots before opt-in. Individually opt in and verify goal progress and due-card counts with the registered same-origin Dashboard. Disable and confirm snapshot removal; account change also removes opt-in. Check expiry and private viewer controls.
- Sync replaced the manual cloud copy in v1.22.0; see the last section.
- Check 320/390/768/desktop settings, ear-grid touch targets, keyboard focus, PWA updates and offline audio. Test iOS Safari installed PWA separately. No production data used.


## REF-3/4 acceptance (real browser checks pending)
- Open a fresh, disposable profile on GitHub Pages or localhost: Today recommends Open strings · low three, not an unfamiliar mixed quiz. Check three introduction steps, three guided choices with reference visible, independent steps with reference hidden. Incorrect answers return to guided learning. Reload after every phase; saved facts resume.
- Choose a different lesson freely; check a low E landmark and its inverse fret task, C major triad E/G, G major F♯ and C major I/IV/V. Verify physical string numbering and left-handed display. Complete a lesson and see the next recommendation; lesson progress is not permanent mastery. Check scheduled one-day review after time advances; correct due review advances retention, incorrect due review returns to guidance.
- Active lesson learning time updates the daily study goal only on saved steps, with two-minute cap and hidden-tab pause. Existing quiz XP/streak counts do not inflate from lessons. Check full backup preview includes learned facts, restore old v1.0 backup safely (with recovery), and new backup restores lesson progress and study time. Never run restore on production data during testing.
- Open Practice → Games directly from Today; Play each of the four existing games when no saved quiz is active. Pause, switch activities, resume or explicitly end the saved session; game launch must not silently discard progress. Check result screen, New practice, saved exercise Load and routine launch, flashcard review across tabs, collections → Review due cards, audio stop on switching tabs. 
- At 320/390/768/1280 widths check Graphite & Citron light/dark/system, navigation, course controls, paths, diagram labels, game grid, modal layout, keyboard focus, no unexpected page overflow, PWA safe areas. Re-test standalone/embedded and offline reload after new shell activates.
- Automated tests include engine correctness, stale-revision refusal, backup compatibility, timing integration, course-controller adapter interaction, and prior game/question/storage tests. Browser executables were unavailable; actual DOM rendering, iOS, native IndexedDB and live cloud remain to be verified.

## REF-5–7 manual acceptance
- Upgrade over v1.1.0 with existing course progress, quiz cards and a custom collection. Verify old facts still carry their stages and all 57 lessons appear; check the group progress counters.
- On mobile and desktop, select a fretboard landmark lesson, introduce and guide, tap the correct fret directly (left/right handed), check and retry after revealing. For C major triad, confirm independent third/fifth prompts do not expose the target in the diagram; scale degrees and key Roman numerals should be labelled.
- In Practice → Games launch each teaching game, including a never-started lesson. Confirm guided and independent steps, wrong-answer repair, completion, combo reset and replay of a completed not-due lesson without advancing its date. Open Classic quiz challenges and verify original launches and saved quiz behavior.
- In Practice → Flashcards choose a topic, review due/unfinished facts and learn new cards. Check answer choices are concealed until requested during independent recall; Show answer sends a fact back to guidance. Switch to Learn or Games and verify same fact state. Open/close quiz flashcards and custom collections; verify legacy cards remain functional and adaptive timing is paused.
- Test cross-tab updates while a round is open, tab background/time, full export/restore, offline reload and opt-in review widget due counts. Check smallest phone width, keyboard navigation, large text, light theme and silent practice. No real-browser test is provided by the synthetic DOM adapter.

## First fretboard lesson (v1.3.0)
- iPhone, installed PWA: start the lesson from Today. Check that the close button clears the status bar, the main button clears the home indicator, and every fret responds to a thumb tap.
- During the memory step, tap one wrong fret. The step should repeat from an empty neck. Finish, reload and open C major triad from Learn: it should start at the empty neck.
- Repeat left-handed, in light theme and with reduced motion. Go offline, reopen the app and start the lesson.

## Today, Path and sessions (v1.4.0)
- iPhone, installed PWA: Today shows Start above the navigation without scrolling. Run a full session with one thumb, including one wrong answer, then close another session halfway and check that Path kept the finished facts.
- With existing progress: learned lessons still show as Learned, due facts appear in Warm up, and old quiz history, collections and XP remain under Path → More practice and Progress.
- Open old links `#train` and `#progress`. Check the MySpace tile and widgets. Repeat left-handed, in light theme and offline.

## First changes (v1.11.0, Batch 2)
- On a disposable v1.10.0 profile with Unit 1 completed, export a backup, update and confirm Today recommends D major. Existing facts, XP, bests and review dates should be unchanged. The new Unit 2 should precede the original notes unit.
- On Path complete D, A and E; compare the six-string chord boxes to the diagrams in docs/FIRST-CHANGES.md. Check left/right handed layout, muted string labels, fret taps, mistakes, help, independent recall and later review cards.
- Complete Counting beats, Up strums and Your first progression. Verify the visible count/arrow strips and that recall doesn't display the four-bar answer. Repeat silently; no real guitar task should block reaching the notes unit.
- In Guitar time before learning Up strums, verify no down-up drill appears; after learning it, verify four count-in beats followed by 1 & 2 & 3 & 4 & over four bars on one chord. Test 50/60/80 BPM, muted and audible, stop/restart, backgrounding, repeat and finish. In the first progression, verify A, D, E, A twice with one bar per chord and the correct chord diagram.
- Play the one-minute changes drill and save a new A–D best. Verify an old Em–Am best survives export/restore. Repeat the same drill on the same day and verify no extra XP; skip Guitar time and finish through the silent game.
- On real iPhone at small widths and in MySpace, check legible cue slots, one-thumb navigation, safe areas, mute switch, wake lock, offline launch and PWA update/reload. These device/browser checks are pending.

## The eight chords (v1.12.0, Batch 3)
- Upgrade a disposable v1.11.0 profile. Verify Unit 3 is between First changes and Find your way, and existing lesson progress, rewards, bests and review dates are unchanged.
- In Unit 3 complete C, G and Dm; verify the exact frets/finger labels from docs/EIGHT-CHORDS.md. Confirm missed recall requires another attempt, diagrams mirror with handedness, and old chord lessons/flashcards still work.
- Read tab on a phone: high E on top, open 0, numbers are frets, left-to-right columns and stacked notes. Tap the two tab examples on the neck (including same fret on wrong string). Verify a wrong string counts as a recall miss, the same tab appears on due-question/flashcard prompts, and the tab itself stays left-to-right when the neck mirrors.
- Learn the common strum pattern: down, air, down, up, air, up, down, up. In Guitar time, check all eight visual half-beats and metronome clicks at several speeds, with sound on/off and after a stop/restart. Air strokes should be identifiable even when muted.
- Complete G–D–Em–C. On guitar, check the finale defaults to four downstrums per bar; with the common pattern learned select Six strums, verify the two four-bar loops, next-chord preview, finish, and no repeat XP. The previous A progression remains selectable as an earlier round; skipping either practical task still permits daily progress.
- Real iPhone Safari/PWA, browser layout at 320/390px, MySpace embedding, sound/silent switch, wake lock and actual offline update remain pending.

## Power chords and playing in a key (v1.13.0, Batch 4)
- Upgrade a disposable v1.12.0 profile. Check old fact progress, XP, review dates and backup restore. Finish the two power-chord lessons; on the mirrored and standard neck, identify roots and fifths, make a wrong recall tap, and verify silent completion and later review.
- In Guitar time verify Open chords is still selectable. Learn just the low-E power lesson: Power chords offers G5 (6:3, 5:5), A5 (6:5, 5:7). After the A-string lesson it also offers C5 (5:3, 4:5), D5 (5:5, 4:7). Verify a four-beat count-in, current shape and next preview, four downstrums per shape and two passes.
- In each key, finish both scale halves; verify the same eight positions as the lesson, ascending and descending over sixteen beats including the repeated top note. After both key-chord lessons, check two I–V–vi–IV loops using only the top three strings. Verify the focus selector, silent and audible modes, start/stop, completion and no same-day repeat XP.
- Real iPhone Safari/PWA, visual layout, metronome/audio, silent switch, wake lock, MySpace and a real offline update remain pending. Physical guitar performance is self-assessed; there is no microphone check.

## First solo + advanced path (v1.15.0, Batches 5–6)
- Upgrade a disposable v1.13.0 profile; export and restore a full backup. Confirm previous facts, rewards, history and bests are preserved.
- On a new profile, inspect Path and Play. First solo should be Unit 8, with no guided CAGED, arpeggio, seventh or modal lessons or new advanced flashcards before all five solo lessons are learned. On completion, Units 9–11 should appear. Once advanced facts are started, a missed solo review must not hide them.
- Confirm exact box positions in docs/FIRST-SOLO.md. Complete both boxes and the connection silently, with a wrong recall tap and help; verify later reviews. In Guitar time select First solo, check 4-beat count-in and one active note on each beat, stop/restart, 50/60/80 BPM, both hands, backing beat on/off, free play and shared finish. Repeat for zero additional XP on the same day.
- Check five CAGED forms of G and F / Bm barre shapes. Inspect C/Am arpeggios and Cmaj7/Am7/G7 voicings. For every modal lesson, check tonic, distinctive interval, ordered scale notes and optional Hear notes. The existing silent toggle should stop previews, as should leaving or backgrounding the activity.
- After all advanced lessons are learned, open Ear training from Path or Play. Check the pitch, major/minor and interval examples; answer five questions, replay, mute/close/background mid-sound, open a silent game instead, check feedback, XP and retained existing ear history. Repeating an answer type on the same day must not pay again. Ear training never blocks the path or daily routine.
- Check real iPhone Safari/PWA, phone sizes (320/390px), visual cue clarity, actual guitar fingering/playability, sound and beat timing, silent switch, screen wake lock, MySpace embed and real offline updates. Automated controller simulations cannot verify these.

## Batch 7 — final physical-device acceptance (v1.16.0)

After updating GitHub Pages, close all Overtone tabs/home-screen instances when the footer reports an update. Reopen and check the footer version. Back up learning data before manual tests.

- iPhone Safari and home-screen PWA: look at Today, Path, Play, Fretboard, and Settings in portrait and landscape. Confirm the four tabs remain reachable, no clipping occurs under the notch or home indicator, and keyboard/screen-reader focus follows the activity.
- Complete a narrow barre/shape diagram and a wide fretboard exercise; check that strings stay aligned and wide answer boards scroll. With VoiceOver, inspect a read-only diagram and use an interactive question (including left-handed settings).
- Quickly dismiss one lesson finish screen while a save is pending; re-open Today and verify the completed step and total XP, then start a different activity. Check repeat rewards are still zero.
- In Guitar time, test tuning through the speaker and headphones, mute in the app, change strings, stop the timed beat and background the app. Check the silent switch, beat timing at different BPMs and the screen staying awake during a timed exercise. The timer should reset when backgrounded and there should be no lingering clicks.
- Open the installed app in airplane mode and run a lesson, cards and Guitar time without a network connection. Reopen and check saved progress. Return online and verify the update only swaps shells after closing the old clients.
- Register the current manifest in the live MySpace dashboard; open Overtone embedded, navigate through the hub, check settings, opt into each private widget, verify updates, disable each and verify removal. Also open Overtone standalone; confirm navigation and widget privacy still work.
- Export a full backup, then on a disposable browser profile restore it (including older v1.15 or earlier backups). Confirm progress, XP, history and bests, and repeat the operation with a lower best to check that stale cached bests are not restored accidentally.

These are manual acceptance checks, not reported as passed by automated tests.

## v1.17.0 learner audit (device checks pending)
- Miss a flashcard from a finished lesson. Today should still offer the next new lesson, Guitar time should keep that chord, and the Path should show "1 to refresh". Open that lesson, answer from memory, and check it returns to "Learned".
- Answer a multiple-choice question one-handed. The buttons should be within thumb reach and should not move when the result appears.
- In Guitar time, First solo: speed buttons before the start, and beat dots during it, should be visible without scrolling.
- Open the F barre lesson and check the chord box and its bar, right- and left-handed.

## v1.19.0 look-back checks
- After a few lessons, start the next one. Confirm three "Look back" questions appear before the first "from memory" question, each naming its lesson.
- Tap Show me on a "from memory" question. Confirm other questions come first and it then returns with "Once more from memory."
- Close a lesson during a look-back question and reopen it. Confirm earlier answers are kept.

## v1.20.0 advanced practice (device checks pending)
- In Guitar time, pick Barre chords, Arpeggios and Modes from the Practice focus list. Check the iPhone picker opens and closes cleanly.
- Play F to B minor at Slow. The chord box should change on beat 1 of every second bar.
- Play one pair of modes with sound on through the speaker. The low note should be audible and should change at the halfway point.
- On a small iPhone, check the speed buttons and fret numbers are visible while holding the guitar.

## v1.21.0 phone menus (device checks pending)
- Path: switch Units, Extra practice and Theory; open a unit and a lesson; Continue opens the next lesson.
- Play: each of the five tiles; Back returns to Play; a locked Guitar time row says which unit opens it.
- Fretboard: hide and show a string, step the frets, Whole neck, each tab, tap a chord in Keys.
- Custom quiz: pick several strings, save the quiz, load it again.
- On the iPhone: safe areas, the bottom bar, swiping the whole neck.

## v1.22.0 phone and PC sync
- Export a full backup on both devices first. Sign in on the phone, then the PC; both should show the same level, XP and lessons.
- Turn on aeroplane mode on the phone, finish a lesson, and do a different lesson on the PC. Reconnect, reopen both and check that both lessons and their XP are on each.
- Keep a lesson open on the PC while practising on the phone: the lesson is not interrupted, and the phone's progress appears after closing it.
- Close and reopen the app: it is still signed in. Turn off on this device: progress stays. Theme and sound stay separate.

## v1.23.0 better questions

- From Play, finish a game and a flashcard round: the big button is Play again or More cards, with no next lesson.
- From Today, finish Flashcards: the big button is Today's next step.
- Name That Note never lights an open string.
- The up strums and progression lessons have no questions, and finishing them moves the Path on.
