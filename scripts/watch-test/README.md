# Two-screen test for "watch a student live"

Runs a pretend student room and a pretend watch screen side by side, joined by a pretend live
connection, and checks the watch screen keeps showing the game through reloads, lost messages,
internet drops, a second open room page, Mr Ken's Preview page and quick stop/start.

1. Copy `pages/room.page.tsx.txt` to `src/app/games/hx/room/page.tsx` and
   `pages/watch.page.tsx.txt` to `src/app/games/hx/watch/page.tsx` (never commit `hx`).
2. `npm i ws playwright` somewhere, then `node fakert.js` (pretend live connection, ports 4012/4013).
3. Start the app with `NEXT_PUBLIC_SUPABASE_URL=http://localhost:4012` (other keys can be `x`) on port 3999.
4. `node two.js` — every line should say PASS.

## Spot the Difference online
Also copy `pages/tutor.page.tsx.txt` to `src/app/games/hx/tutor/page.tsx`, then `node spot-versus.js`:
a pretend student hosts a match in her room, a pretend Mr Ken joins from the lesson page, and it
checks both see the same puzzle, scores agree (even when both tap the same difference), rematches,
a reload of Mr Ken's page (rejoin) and a lost message.
