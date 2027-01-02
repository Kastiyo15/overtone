# Phone and PC sync (v1.22.0)

Sign in once per device in Settings → Phone and PC sync. Progress from every signed-in device is combined, including practice done offline. Practising never needs a connection or an account.

- **Account:** the same email and password as the Film Review App, which shares the Supabase project. The password is never stored; the device keeps a renewable sign-in, which is left out of backups.
- **When:** on opening, a few seconds after an answer is saved, when the app is hidden or comes back, when the connection returns, and with Sync now. Progress from the other device waits while a lesson, game or quiz is open.
- **Stays per device:** theme, sound and MySpace widget choices.

## How it combines (js/sync/merge.js)
Each device remembers the last copy it agreed on with the cloud and adds only what each side did since. Lesson actions, study time, quiz answers and listening attempts add up. The same fact, game item or daily bonus earned on both devices on one day pays once; where both sides paid, the lowest known value is taken off, so a total can be a few XP generous but never falls. For one fact, the further progress stands unless a known fact was missed more recently. Only one custom quiz can be open: the older one is ended with its answers kept.

A device joining for the first time, or after restoring a backup, can't tell copied history from separate history, so overlapping totals take the larger side. The device's earlier data is kept as its recovery copy.

## Why interruptions are safe (js/sync/engine.js)
The combined progress and its agreed copy are saved in one transaction. Each upload is numbered and written down before it is sent, and the cloud row keeps the last number from each device, so an upload whose reply was lost is recognised. Uploads only replace the exact revision last seen. A synced copy from a newer Overtone is refused and nothing changes.

## Database
supabase/overtone.sql is already applied to the Film Review App project (2027-01-02). It adds only public.overtone_sync, with row level security: signed-in people reach their own row, and nobody else's. js/sync/project.js holds the project address and publishable key, which are public by design. The manual cloud preview from v1.0.0 is replaced; its overtone_snapshots table was never created there.

## Tested
tests/sync.test.js covers ordering, lost replies, late arrivals, restored backups and random histories. The app was also run as a phone and a PC in Chrome against a local PostgreSQL and PostgREST with a stand-in for sign-in. Not yet tested: a real sign-in to the live project, and a real iPhone.
