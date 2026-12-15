# NUMBER QUEST — Internet and Web Technology Assignment 2

**Project:** NUMBER QUEST — The Ultimate Guessing Challenge  
**Submitted by:** [Student Name]  
**Roll number:** [Roll Number]  
**Course:** Internet and Web Technology (IWT)  
**Assignment:** 2  
**Department / College:** [Department and College]  
**Submitted to:** [Faculty Name]  
**Academic year:** [Academic Year]

## 1. Abstract

Number Quest is a browser-based number guessing game. A player chooses one of three difficulty levels and tries to find a hidden number using higher-or-lower clues. The application uses HTML5 for the page, CSS3 for its responsive visual design, and vanilla JavaScript for game interaction. A PHP and MySQL API can add server-managed games, verified scoring, a shared leaderboard, and player history. The game also works as a static website when no PHP server is configured.

## 2. Introduction

Small games can demonstrate how interactive websites accept input, validate it, update a user interface, and store results. Number Quest turns these concepts into a short logic game. The interface displays only clues during an active round; it reveals the answer when the round is over.

## 3. Problem Statement

Create a playable and responsive number guessing game with several difficulty settings, clear feedback, attempt and time tracking, score records, and a deployable web interface. When a backend is used, it must not trust a score calculated by the browser.

## 4. Project Objectives

1. Provide three balanced number ranges and attempt limits.
2. Give useful higher/lower feedback while hiding the answer during play.
3. Validate input, prevent duplicate guesses, and explain the scoring rule.
4. Provide a clear, keyboard-friendly interface for desktop and mobile.
5. Store personal records locally and support a PHP/MySQL leaderboard.
6. Verify server-mode results using server-held round state rather than a client-submitted score.

## 5. Proposed System

The user enters a display name and chooses a mode. JavaScript starts the round, updates the timer and attempt meter, validates input, and renders each clue. In static mode, browser storage keeps personal records. If an API URL is configured, PHP creates each round, stores its secret number, validates each guess, and persists the resulting score in MySQL. The same HTML/CSS/JavaScript frontend can therefore be published separately from the backend.

## 6. Hardware Requirements

- Computer, tablet, or smartphone capable of running a modern web browser.
- Internet access for the hosted website and optional remote API.
- PHP/MySQL host and database server for global scores (not required for local static play).

## 7. Software Requirements

- Modern browser with JavaScript and local storage enabled.
- HTML5, CSS3, and JavaScript support.
- Optional backend: PHP 7.4+, PDO MySQL extension, and MySQL 8.0.16+.
- Optional local static server: Python's built-in HTTP server or any equivalent web server.

## 8. Technologies Used

| Technology | Use in this project |
| --- | --- |
| HTML5 | Semantic screens, forms, input controls, game status and tables. |
| CSS3 | Dark neon appearance, responsive layouts, gradients, progress visuals, and motion. |
| Vanilla JavaScript | Random number generation in static mode, guesses, hints, timer, score, sound, and browser persistence. |
| PHP | JSON endpoints, validation, session ownership, server-generated secrets, and authoritative score calculation. |
| MySQL | Player, game result, and individual guess records. |
| Fetch API | Optional communication between the page and the PHP service. |

## 9. System Architecture

```text
                         STATIC MODE
Browser ── HTML/CSS/JavaScript ── localStorage
   │
   └── SERVER MODE (when API URL is configured)
       │  Fetch + PHP session cookie
       ▼
   PHP JSON API ── PDO prepared statements ── MySQL
   start-game.php       players
   guess.php            game_results
   save-score.php       guesses
   leaderboard.php
   history.php
```

GitHub Pages serves the static frontend only. A PHP-compatible HTTPS host and a MySQL database are required for server mode.

## 10. Game Rules

| Difficulty | Number range | Attempts | Multiplier |
| --- | ---: | ---: | ---: |
| Easy | 1–50 | 10 | 1 |
| Medium | 1–100 | 7 | 1.5 |
| Hard | 1–500 | 8 | 2 |

The player submits unique whole-number guesses inside the selected range. A guess above the answer receives a “Too high” clue; a lower guess receives “Too low.” Correct guesses win immediately. A round ends when the player wins or uses the final attempt. The answer is shown only after the round has ended.

## 11. Game Flowchart

```text
       ┌──────────────┐
       │ Open welcome │
       └──────┬───────┘
              ▼
       ┌──────────────┐
       │ Enter name & │
       │ select mode  │
       └──────┬───────┘
              ▼
       ┌──────────────┐
       │ Start round; │
       │ set timer    │
       └──────┬───────┘
              ▼
       ┌──────────────┐      Invalid/duplicate
  ┌───►│ Validate     │──────────────────┐
  │    │ guess        │                  │
  │    └──────┬───────┘                  │
  │           ▼                          │
  │    ┌──────────────┐                  │
  │    │ Compare with │                  │
  │    │ hidden value │                  │
  │    └───┬──────┬───┘                  │
  │  high/ │      │ correct              │
  │  low   │      ▼                      │
  │        │  ┌──────────────┐           │
  │        │  │ Calculate &  │           │
  │        │  │ show victory │           │
  │        │  └──────────────┘           │
  │        ▼                             │
  │  ┌──────────────┐                    │
  │  │ Attempts     │                    │
  │  │ remaining?   │                    │
  │  └──┬────────┬──┘                    │
  │ yes │        │ no                    │
  └─────┘        ▼                       │
             ┌──────────────┐            │
             │ Reveal value │            │
             │ and game over│            │
             └──────────────┘            │
```

## 12. Implementation Details

The HTML contains welcome, setup, game, result, leaderboard, and history views. JavaScript switches between views without reloading the page. The CSS defines shared colors and typography, card and button styles, accessible focus states, reduced-motion support, and mobile breakpoints.

Local mode uses `Math.random()` for the hidden number and `localStorage` for preferences, personal best, streak, score list, and up to 20 history records. In server mode the client waits for the server to create a round, disables guessing until the server confirms, and sends guesses to the API. Server mode does not generate its own answer or submit a score.

## 13. JavaScript Algorithms

### Starting a round

1. Validate the player name and mode.
2. Set the maximum range and allowed attempts for that mode.
3. In local mode, select an integer from 1 to the mode maximum. In server mode, request a server-created round.
4. Start the elapsed-time display and clear prior guesses.

### Processing a guess

1. Require a whole number within range and reject duplicates.
2. Compare the number to the secret locally, or send it to the server.
3. Display the matching hint, add the guess to the trail, and reduce remaining attempts.
4. Finish on a correct answer or when no attempts remain.

### Scoring

```text
score = round(
  (1,000 + 100 × attempts_remaining
   + max(0, 300 − 5 × elapsed_seconds)
   + 50 × winning_streak)
  × difficulty_multiplier
)
```

The multiplier is 1 for Easy, 1.5 for Medium, and 2 for Hard. A loss scores zero and resets the streak. Server mode calculates elapsed time, streak, and score on PHP from stored data and the server clock.

## 14. PHP Backend Explanation

`start-game.php` validates the name and mode, creates or finds a player, generates an unpredictable number with PHP `random_int()`, and saves a session-owned round. `guess.php` validates the session, round, range, and duplicate guesses in a database transaction; it returns only a high/low clue while the game is active. When a round ends, it calculates and stores its result and score. `save-score.php` accepts a round identifier, not a score, and only reads the already-verified winning result. The leaderboard and history endpoints use prepared statements. `db.php` centralizes JSON responses, session setup, database configuration, and exact-origin CORS checks.

## 15. Database Design

### `players`

Stores a numeric player ID, display name, case-insensitive lookup key, and creation time.

### `game_results`

Stores the unguessable round ID, owner, mode/range, server secret, attempts, status, server-measured duration, streak, verified score, and timestamps.

### `guesses`

Stores each guess, its order, and whether it was high, low, or correct. Unique constraints prevent duplicate guesses and repeated guess order in a round.

Foreign keys relate each result to a player and each guess to a game result. Supporting indexes serve leaderboard and history queries. The schema is in `database/number_quest.sql`.

## 16. Testing and Test Cases

| Test | Expected result |
| --- | --- |
| Select each of Easy, Medium, and Hard | Correct range and attempt count appear. |
| Submit an empty or decimal value | Input is rejected with a clear message. |
| Submit a number outside the selected range | Guess is rejected; attempts are unchanged. |
| Repeat an earlier guess | Duplicate is rejected; attempts are unchanged. |
| Guess below the hidden value | “Too low” clue appears and attempts decrease once. |
| Guess above the hidden value | “Too high” clue appears and attempts decrease once. |
| Guess correctly | Victory screen shows number, score, time, tries, and streak. |
| Exhaust all attempts | Game-over screen reveals the number and awards zero points. |
| Restart after a round | A new round begins with cleared guesses and a new secret. |
| Inspect local history / best score | Finished round and best score persist after reload. |
| Enable PHP API and alter a client score | No client score is accepted; score comes from the PHP round. |
| Change viewport to phone width | Controls and game cards remain readable and usable. |

Run the checklist in `README.md` in the target browser/hosting environment and record the actual results before submission. The PHP integration requires a configured PHP/MySQL host; static local mode does not require the database.

## 17. Screenshots

Insert genuine screenshots captured from the running project before submitting:

1. **Welcome screen:** `assets/images/welcome-screen.png`
2. **Difficulty selection:** `assets/images/difficulty-selection.png`
3. **Active round with hint and attempts:** `assets/images/gameplay.png`
4. **Victory or game-over result:** `assets/images/result-screen.png`
5. **Leaderboard and history:** `assets/images/leaderboard-history.png`

Do not represent mockups as test evidence. Capture the page in your own browser after running the project.

## 18. Results

The completed project provides a responsive, playable number guessing game and a separate PHP/MySQL service for verified scores. In static mode, local persistence is per browser. In server mode, the PHP service controls the secret, checks guesses, and provides a global leaderboard. GitHub Pages can host the frontend but cannot run the PHP API.

## 19. Limitations

- Static-mode history and scores are local to one browser and can be altered by its user.
- Global scores require separate PHP hosting, a configured MySQL server, HTTPS, and an allowed browser origin.
- External Google Fonts require network access; system font fallbacks remain available.
- The game does not require a registered account; server identity is based on the submitted display name and PHP session.

## 20. Future Scope

- Add registered accounts and stronger player identity.
- Add rate limiting, abuse monitoring, and administrative moderation.
- Add additional number ranges, daily challenges, and accessibility settings.
- Add automated API integration tests and deployment checks.
- Add optional user-selected sound packs and more detailed statistics.

## 21. Conclusion

Number Quest applies core web technologies to a complete interactive game. The browser handles the user interface and local-play mode, while PHP and MySQL provide an optional authoritative path for shared scores. Separating the static frontend from the backend makes the project suitable for GitHub Pages while accurately accounting for its inability to execute PHP.

## 22. References

1. WHATWG, *HTML Living Standard*, https://html.spec.whatwg.org/
2. MDN Web Docs, *CSS*, https://developer.mozilla.org/docs/Web/CSS
3. MDN Web Docs, *JavaScript*, https://developer.mozilla.org/docs/Web/JavaScript
4. PHP Documentation, *PDO and Sessions*, https://www.php.net/manual/
5. MySQL Documentation, *MySQL 8.0 Reference Manual*, https://dev.mysql.com/doc/refman/8.0/en/
6. GitHub Docs, *GitHub Pages*, https://docs.github.com/pages
