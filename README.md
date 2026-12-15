# NUMBER QUEST

A responsive, browser-based number-hunting game made with HTML, CSS, vanilla JavaScript, PHP, and MySQL. The static game works on its own; connecting a PHP API adds server-generated rounds, verified scores, a global leaderboard, and account history.

## What is included

- Three modes: Easy (1–50, 10 attempts), Medium (1–100, 7), and Hard (1–500, 8).
- Hints, duplicate/range validation, attempt progress, elapsed timer, guess trail, win/loss screens, streaks, sound toggle, and light/dark theme.
- Local mode: personal best, leaderboard, and the last 20 games are saved in this browser.
- Server mode: PHP generates the secret and records each guess. PHP calculates and persists scores; the browser never submits a score value.
- Prepared SQL statements, strict input checks, session-scoped game rounds, a MySQL schema, and JSON errors.

## Run the static game

Open `index.html` in a modern browser. For the most reliable experience, serve the folder over HTTP:

```powershell
cd C:\path\to\number-quest
python -m http.server 8000
```

Visit `http://localhost:8000`. Static mode requires no dependencies, account, database, or build step.

## Configure the PHP and MySQL API

Requires PHP 7.4 or newer with PDO MySQL enabled, and MySQL 8.0.16 or newer.

1. Import `database/number_quest.sql` into the MySQL server.
2. Set these environment variables in the PHP hosting environment. Do not put credentials in the repository:
   - `NUMBER_QUEST_DB_HOST`
   - `NUMBER_QUEST_DB_PORT` (usually `3306`)
   - `NUMBER_QUEST_DB_NAME` (usually `number_quest`)
   - `NUMBER_QUEST_DB_USER`
   - `NUMBER_QUEST_DB_PASSWORD`
   - `NUMBER_QUEST_ALLOWED_ORIGIN` (the exact browser origin, e.g. `https://your-name.github.io`; no trailing slash)
3. Upload the `php/` directory to PHP-compatible hosting with HTTPS and a MySQL database. The database user needs only the rights required by the supplied schema and game APIs.
4. Open `js/config.js` and set `window.NUMBER_QUEST_API_BASE` to the complete public URL of that directory, for example `https://api.example.com/number-quest/php`. Do not add a trailing slash.
5. Upload the updated static files to GitHub Pages and test a new round. The header should show **SERVER MODE** and change to **SERVER ROUND** after the server creates a round.

The API keeps the secret number in MySQL until the round is finished. Each guess is checked against that secret on the server. `guess.php` records completed results and computes the score; `save-score.php` only returns the already-persisted result for its owned round and never accepts a score from the browser. The PHP session cookie must be allowed by the host; cross-origin production use requires HTTPS and the exact allowed origin above.

### API endpoints

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `start-game.php` | POST | Validate player/mode, generate a secret, and create a session-owned round. |
| `guess.php` | POST | Validate and record a guess, return only the hint until the round ends, and persist the verified result. |
| `save-score.php` | POST | Retrieve the score already verified and saved for the caller's winning round. |
| `leaderboard.php` | GET | Return the 20 highest verified wins. |
| `history.php` | GET | Return the session player's last 20 finished games. |

JSON request examples:

```json
{"playerName":"Sam","difficulty":"medium"}
```

```json
{"roundId":"32-lowercase-hexadecimal-characters","guess":42}
```

Score lookup accepts only a round ID:

```json
{"roundId":"32-lowercase-hexadecimal-characters"}
```

## Publish the public frontend on GitHub Pages

GitHub Pages serves static files only. The PHP APIs and MySQL database must be hosted separately as described above; Pages cannot execute PHP.

1. Sign in to GitHub and create a **public** repository named `number-quest`.
2. Upload the contents of this folder (make sure `index.html` is at the repository root) or push them with Git.
3. On the repository, open **Settings → Pages**. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
4. Wait for the Pages deployment to finish. The public URL is normally `https://YOUR-USERNAME.github.io/number-quest/`.
5. Test the public link on both desktop and mobile widths. Until `js/config.js` points to a separately hosted API, leaderboard and history remain local to each visitor's browser.

For a user/organization site, the repository must instead be named `YOUR-USERNAME.github.io`; follow GitHub's displayed Pages URL.

## Project layout

```text
number-quest/
├── index.html
├── css/style.css
├── js/config.js
├── js/game.js
├── php/
│   ├── db.php
│   ├── start-game.php
│   ├── guess.php
│   ├── save-score.php
│   ├── leaderboard.php
│   └── history.php
├── database/number_quest.sql
├── assets/
│   ├── images/
│   └── sounds/
├── README.md
└── REPORT.md
```

Sound effects are generated with the browser Web Audio API, so no downloaded audio files are needed. Google Fonts are an optional network-loaded enhancement; system font fallbacks are included.

## Scoring formula

```text
score = round(
  (1,000 + 100 × attempts_remaining
   + max(0, 300 − 5 × elapsed_seconds)
   + 50 × consecutive_winning_streak)
  × difficulty_multiplier
)
```

The difficulty multipliers are Easy `1`, Medium `1.5`, and Hard `2`. A loss scores zero and resets the streak. In server mode the PHP API calculates all values from the stored round, guesses, and server clock; the browser never supplies a score.

## Test checklist

- [ ] Start and win a round in each difficulty.
- [ ] Use every attempt without finding the number; confirm game over reveals it.
- [ ] Submit blank, decimal, out-of-range, and duplicate guesses.
- [ ] Check timer and remaining-attempt progress after each guess.
- [ ] Win two rounds in a row, then lose; verify the streak increment and reset.
- [ ] Restart and inspect local game history, personal best, and leaderboard.
- [ ] Toggle sound and theme; reload and check that preferences persist.
- [ ] Test at a narrow mobile viewport.
- [ ] With the API configured, verify server hints, leaderboard, history, and rejected invalid requests.

## Assignment report

See [REPORT.md](REPORT.md). Replace its student/college placeholders and add genuine screenshots from your own run before submitting.
