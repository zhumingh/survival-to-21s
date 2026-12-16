# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A browser-based dodge/survival game with a Node.js backend providing user auth and a global leaderboard.

## Running the Project

```bash
npm install          # first time only
npm start            # start server at http://localhost:3000
node --watch server.js  # dev mode with auto-restart
```

The server serves static files from `public/` and exposes the REST API.

## Project Structure

```
server.js            # Express server — auth, scores API, static file serving
game.db              # SQLite database (auto-created on first run)
package.json
public/
  index.html         # Entry point — auth screen, leaderboard overlay, game area
  css/style.css      # All styles
  js/fx.js           # Presentation only: jokes, emoji sprites, particles, heartbeat, sound effects (loaded first)
  js/game.js         # All other frontend logic: auth, leaderboard, game rules and loop
```

## Backend Architecture

**Database** (`better-sqlite3`, synchronous):
- `users(id, username COLLATE NOCASE, password_hash, created_at)`
- `scores(id, user_id, score_ms, steps, played_at)`

**Auth**: session-based (`express-session`), passwords hashed with `bcryptjs` (cost 10).

**API endpoints**:
- `POST /api/auth/register` / `POST /api/auth/login` / `POST /api/auth/logout`
- `GET /api/auth/me` — returns `{ user }` or `{ user: null }`
- `POST /api/scores` — `{ scoreMs, steps }`, requires auth
- `GET /api/leaderboard` — top 20, one best score per user
- `GET /api/scores/me` — current user's top 10 scores, requires auth

## Frontend Architecture (`public/js/game.js`)

All state is module-level. Key variables:
- `currentUser` — `{ username }` or `null`
- `gameRunning` — guards `endGame()` from double-firing
- `currentElapsedMs` — the simulation clock and the score. Advances only by frame time (max 50ms per frame) and slows during a clutch. Every `...At` / `...Until` value is a point on this clock; don't use `setTimeout`/`Date.now()` for game rules
- `enemies[]` — `{ type, emoji, x, y, size, xSpeed, ySpeed, ... }`, `type` is `email | call | meeting | deadline | replyall | boss`
- `playerPath[]` — `{ x, y }` snapshots every 50ms, drawn as bezier curve on game over

**Auth flow**: `checkAuth()` runs on load → calls `/api/auth/me` → shows auth screen or game instructions.

**Game loop** (`gameLoop`): one `requestAnimationFrame` loop. On the simulation clock it spawns an enemy every 100ms (up to `MAX_ENEMIES = 200`), a decoy "intern" every 5s that lures 30% of enemies for 3s, and runs `runEvents()`.

**Difficulty**: one more `deadline` enemy every 5 seconds (max 12). Deadlines lock on (red line, 700ms), then charge in a straight line.

**Mechanics**:
- Heartbeat: `updateEnemies()` returns danger 0..1, which drives BPM, thump, vignette, ECG and music tempo
- Near misses build a combo, refund dash cooldown and fill the coffee meter; a full meter + `E` = 3.5s rampage
- Clutch: the first lethal hit becomes 1.1s of slow motion, survived by a fresh Space press. Refilled at 21s and each Friday
- Events every 8s from 7s: Wi-Fi outage (enemies freeze), Reply-All (ring with a gap)
- Boss from 27s: MON → THU, 10s per day, faster each day; Friday clears the board, then the week repeats faster

**Score submission**: called from `endGame()` via `fetch('/api/scores', ...)` — fire-and-forget.

## Key Behaviors to Preserve

- `gameRunning` flag prevents `endGame()` from being called multiple times in one tick
- Diagonal movement normalized by `/ Math.sqrt(2)`
- Enemy spawn: random angle from center, distance 1/4–1/2 of max game dimension
- Mobile: initial enemy count 10 (vs 40 desktop)
- Never spawn within 140px of the player; anything fast must be telegraphed first
- Touch: player follows the finger; a second finger dashes (or rampages when the coffee is full)
- Movement must feel nimble: 16px/tick walk with a 1.45× burst for 110ms on setting off or turning; `animatePlayer()` squash/tilt is visual only
- Dash: 35px/tick for 180ms (last heading if no key is held), 2s cooldown shown as cyan bar at bottom center
- Danger flashes stay under 3 per second and respect `prefers-reduced-motion`
