(function () {
  "use strict";

  const MODES = {
    easy: { label: "EASY", max: 50, attempts: 10, multiplier: 1 },
    medium: { label: "MEDIUM", max: 100, attempts: 7, multiplier: 1.5 },
    hard: { label: "HARD", max: 500, attempts: 8, multiplier: 2 }
  };
  const KEYS = { scores: "numberQuest.scores", history: "numberQuest.history", best: "numberQuest.best", streak: "numberQuest.streak", name: "numberQuest.name", theme: "numberQuest.theme", sound: "numberQuest.sound" };
  const $ = (selector) => document.querySelector(selector);
  const apiBase = (window.NUMBER_QUEST_API_BASE || "").replace(/\/+$/, "");
  const state = { name: "", mode: "medium", secret: 0, remaining: 0, guesses: [], startedAt: 0, timer: null, finished: false, sound: true, serverRound: false, currentRoundId: null, historyOrigin: "welcome-screen", toastTimer: null };
  const messages = ["The signal is getting clearer.", "A sharp read. Keep going.", "You’re narrowing the field.", "Good instinct. Trust it.", "Every clue moves you closer."];

  function read(key, fallback) {
    try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
    catch (error) { console.warn("Number Quest could not read local storage.", error); return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.warn("Number Quest could not save local data.", error); toast("Browser storage is unavailable. This result may not be saved."); return false; }
  }
  function escapeText(value) {
    const node = document.createElement("span");
    node.textContent = String(value);
    return node.innerHTML;
  }
  async function api(path, body) {
    const response = await fetch(apiBase + path, { method: body ? "POST" : "GET", credentials: "include", headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "The game server could not complete that request.");
    return data;
  }
  function showScreen(id) {
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("hidden", view.id !== id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function toast(message) {
    const node = $("#toast");
    node.textContent = message;
    node.classList.add("visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => node.classList.remove("visible"), 3200);
  }
  function setConnection() {
    $("#connection-label").textContent = apiBase ? "SERVER MODE" : "LOCAL MODE";
    $("#connection-status").classList.toggle("server", Boolean(apiBase));
    $("#leaderboard-mode").textContent = apiBase ? "GLOBAL SCORES" : "YOUR DEVICE";
  }
  function elapsedSeconds() { return Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)); }
  function formatTime(seconds) { return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"); }
  function updateTimer() { $("#timer-stat").textContent = formatTime(elapsedSeconds()); }
  function updateMeter() {
    const total = MODES[state.mode].attempts;
    const meter = $("#attempt-meter");
    meter.setAttribute("aria-valuemax", total);
    meter.setAttribute("aria-valuenow", state.remaining);
    meter.querySelector("span").style.width = (state.remaining / total * 100) + "%";
    $("#attempt-stat").innerHTML = String(state.remaining).padStart(2, "0") + " <small>/ " + String(total).padStart(2, "0") + "</small>";
    $("#attempt-caption").textContent = state.remaining + " OF " + total;
  }
  function updatePersonalBest() { $("#setup-best").innerHTML = Number(read(KEYS.best, 0)).toLocaleString() + " <small>PTS</small>"; }
  function audio(frequency, duration, type) {
    if (!state.sound) return;
    try {
      const context = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type || "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(); oscillator.stop(context.currentTime + duration);
      oscillator.onended = () => context.close();
    } catch (error) { console.info("Audio is unavailable in this browser.", error); }
  }
  function beginRound(name, difficulty) {
    state.name = name;
    state.mode = difficulty;
    state.remaining = MODES[difficulty].attempts;
    state.guesses = [];
    state.finished = false;
    state.startedAt = Date.now();
    state.serverRound = false;
    state.currentRoundId = null;
    state.secret = Math.floor(Math.random() * MODES[difficulty].max) + 1;
    $("#game-difficulty").textContent = MODES[difficulty].label;
    $("#range-stat").textContent = "001 — " + String(MODES[difficulty].max).padStart(3, "0");
    $("#range-low").textContent = "001";
    $("#range-high").textContent = String(MODES[difficulty].max).padStart(3, "0");
    $("#guess-prompt").textContent = "What’s your first instinct?";
    $("#guess-feedback").textContent = "A good hunch can change everything.";
    $("#guess-feedback").className = "guess-feedback";
    $("#hint-text").textContent = "Every guess gets you closer. Make it count.";
    $("#guess-list").innerHTML = '<li class="empty-guess">Your first guess goes here.</li>';
    $("#guess-count").textContent = "00";
    $("#guess-input").disabled = Boolean(apiBase);
    $("#guess-input").max = MODES[difficulty].max;
    $("#guess-input").min = "1";
    $("#guess-input").value = "";
    $("#guess-input").setAttribute("aria-describedby", "guess-feedback");
    updateMeter();
    showScreen("game-screen");
    $("#guess-input").focus();
    updateTimer();
    window.clearInterval(state.timer);
    state.timer = window.setInterval(updateTimer, 1000);
    if (apiBase) {
      api("/start-game.php", { playerName: name, difficulty }).then((data) => {
        if (state.finished) return;
        state.serverRound = true;
        state.currentRoundId = data.roundId;
        state.secret = null;
        state.startedAt = Date.now();
        $("#connection-label").textContent = "SERVER ROUND";
        $("#guess-input").disabled = false;
        $("#guess-input").focus();
      }).catch((error) => { state.finished = true; window.clearInterval(state.timer); toast(error.message); showScreen("setup-screen"); });
    } else {
      $("#guess-input").disabled = false;
    }
  }
  function renderGuesses() {
    const list = $("#guess-list");
    $("#guess-count").textContent = String(state.guesses.length).padStart(2, "0");
    if (!state.guesses.length) { list.innerHTML = '<li class="empty-guess">Your first guess goes here.</li>'; return; }
    list.innerHTML = state.guesses.slice().reverse().map((entry, index) => {
      const status = entry.result === "correct" ? "correct" : entry.result === "high" ? "high" : "low";
      const message = entry.result === "correct" ? "SIGNAL FOUND" : entry.result === "high" ? "TOO HIGH ↓" : "TOO LOW ↑";
      return '<li class="guess-row ' + status + '"><span class="guess-order">' + String(state.guesses.length - index).padStart(2, "0") + '</span><strong>' + entry.value + '</strong><span class="guess-direction">' + message + '</span></li>';
    }).join("");
  }
  async function submitGuess(event) {
    event.preventDefault();
    if (state.finished) return;
    const input = $("#guess-input");
    const raw = input.value.trim();
    if (!raw || !Number.isInteger(Number(raw))) { $("#guess-feedback").textContent = "Enter a whole number to make your guess."; $("#guess-feedback").className = "guess-feedback error"; input.focus(); return; }
    const value = Number(raw);
    if (value < 1 || value > MODES[state.mode].max) { $("#guess-feedback").textContent = "Keep your guess between 1 and " + MODES[state.mode].max + "."; $("#guess-feedback").className = "guess-feedback error"; input.focus(); return; }
    if (state.guesses.some((guess) => guess.value === value)) { $("#guess-feedback").textContent = "You’ve already tried that number. Choose a new one."; $("#guess-feedback").className = "guess-feedback error"; input.select(); return; }
    input.disabled = true;
    try {
      let result;
      if (state.serverRound) {
        const reply = await api("/guess.php", { roundId: state.currentRoundId, guess: value });
        result = { result: reply.result, remaining: reply.remaining, finished: reply.finished, score: reply.score, streak: reply.streak, secretNumber: reply.secretNumber };
        if (result.finished && Number.isInteger(result.secretNumber)) state.secret = result.secretNumber;
      } else {
        result = { result: value === state.secret ? "correct" : value > state.secret ? "high" : "low", remaining: state.remaining - 1, finished: value === state.secret || state.remaining <= 1 };
        if (value === state.secret) result.score = calculateScore(result.remaining, elapsedSeconds(), Number(read(KEYS.streak, 0)) + 1, MODES[state.mode].multiplier);
      }
      state.remaining = result.remaining;
      state.guesses.push({ value, result: result.result });
      renderGuesses();
      updateMeter();
      input.value = "";
      if (result.result === "correct") {
        $("#guess-feedback").textContent = "Signal acquired. Beautifully played.";
        $("#guess-feedback").className = "guess-feedback success";
        $("#hint-text").textContent = "You found the number in " + state.guesses.length + " " + (state.guesses.length === 1 ? "guess." : "guesses.");
        audio(760, 0.32, "triangle"); audio(1040, 0.45, "sine");
        finishRound(true, result.score, result.streak);
      } else {
        const high = result.result === "high";
        $("#guess-feedback").textContent = high ? "Too high. Try a smaller number." : "Too low. Try a bigger number.";
        $("#guess-feedback").className = "guess-feedback " + (high ? "high-hint" : "low-hint");
        $("#hint-text").textContent = messages[Math.floor(Math.random() * messages.length)];
        audio(high ? 190 : 320, 0.13, "sine");
        if (result.finished) {
          $("#hint-text").textContent = "That was your last try. The number was " + state.secret + ".";
          finishRound(false, 0, 0);
        }
      }
    } catch (error) {
      $("#guess-feedback").textContent = error.message;
      $("#guess-feedback").className = "guess-feedback error";
      toast(error.message);
    } finally { if (!state.finished) { input.disabled = false; input.focus(); } }
  }
  function calculateScore(remaining, seconds, streak, multiplier) {
    const base = 1000 + remaining * 100 + Math.max(0, 300 - seconds * 5) + streak * 50;
    return Math.round(base * multiplier);
  }
  function finishRound(won, score, serverStreak) {
    if (state.finished) return;
    state.finished = true;
    window.clearInterval(state.timer);
    $("#guess-input").disabled = true;
    const previousStreak = Number(read(KEYS.streak, 0));
    const streak = won ? (Number.isInteger(serverStreak) ? serverStreak : previousStreak + 1) : 0;
    if (!state.serverRound) write(KEYS.streak, streak);
    const finalScore = won ? Number(score) || calculateScore(state.remaining, elapsedSeconds(), streak, MODES[state.mode].multiplier) : 0;
    if (won) {
      const best = Number(read(KEYS.best, 0));
      if (!state.serverRound && finalScore > best) write(KEYS.best, finalScore);
    }
    $("#result-number").textContent = state.secret;
    $("#result-eyebrow").textContent = won ? "SIGNAL ACQUIRED" : "SIGNAL LOST";
    $("#result-title").innerHTML = won ? 'That’s your <span class="gradient-text">number.</span>' : 'The signal went <span class="gradient-text">quiet.</span>';
    $("#result-message").textContent = won ? ["Instincts like yours are hard to fake.", "A brilliant read. That signal never stood a chance.", "You followed the clues all the way home."][Math.floor(Math.random() * 3)] : "The number was " + state.secret + ". Every miss is a map for the next round.";
    $("#result-score").textContent = finalScore.toLocaleString();
    $("#result-attempts").textContent = state.guesses.length;
    $("#result-time").textContent = formatTime(elapsedSeconds());
    $("#result-streak").textContent = streak;
    const record = { player: state.name, difficulty: state.mode, won, guesses: state.guesses.length, score: finalScore, seconds: elapsedSeconds(), date: new Date().toISOString(), streak };
    const history = read(KEYS.history, []);
    history.unshift(record);
    write(KEYS.history, history.slice(0, 20));
    if (won) {
      const scores = read(KEYS.scores, []);
      scores.push(record);
      write(KEYS.scores, scores);
      if (finalScore > Number(read(KEYS.best, 0))) write(KEYS.best, finalScore);
    }
    updatePersonalBest();
    showScreen("result-screen");
  }
  function renderTable(rows, type) {
    const body = type === "history" ? $("#history-body") : $("#leaderboard-body");
    const empty = type === "history" ? $("#history-empty") : $("#leaderboard-empty");
    body.innerHTML = "";
    empty.classList.toggle("hidden", rows.length > 0);
    rows.forEach((row, index) => {
      const tr = document.createElement("tr");
      if (type === "history") {
        const date = new Date(row.date);
        const result = row.won ? '<span class="table-result win">✦ WIN</span>' : '<span class="table-result loss">○ MISS</span>';
        tr.innerHTML = "<td>" + escapeText(date.toLocaleDateString()) + "</td><td><span class=\"mode-tag " + escapeText(row.difficulty) + "\">" + escapeText(row.difficulty) + "</span></td><td>" + result + "</td><td>" + escapeText(row.guesses) + "</td><td class=\"score-cell\">" + Number(row.score).toLocaleString() + "</td>";
      } else {
        tr.innerHTML = '<td><span class="rank-tag">' + String(index + 1).padStart(2, "0") + '</span></td><td class="player-cell">' + escapeText(row.player) + '</td><td><span class="mode-tag ' + escapeText(row.difficulty) + '">' + escapeText(row.difficulty) + '</span></td><td>' + escapeText(row.guesses) + '</td><td class="score-cell">' + Number(row.score).toLocaleString() + '</td>';
      }
      body.appendChild(tr);
    });
  }
  async function openLeaderboard() {
    showScreen("leaderboard-screen");
    const rows = apiBase ? await api("/leaderboard.php").then((data) => data.scores) : read(KEYS.scores, []).sort((a, b) => b.score - a.score).slice(0, 10);
    renderTable(rows, "leaderboard");
  }
  async function openHistory(origin) {
    state.historyOrigin = origin || "welcome-screen";
    $("#history-back").dataset.screen = state.historyOrigin;
    showScreen("history-screen");
    const rows = apiBase ? await api("/history.php").then((data) => data.games) : read(KEYS.history, []);
    $("#history-total").textContent = rows.length + (rows.length === 1 ? " ROUND" : " ROUNDS");
    renderTable(rows, "history");
  }
  function openSetup() { updatePersonalBest(); $("#player-name").value = read(KEYS.name, ""); showScreen("setup-screen"); $("#player-name").focus(); }
  function toggleTheme() {
    const light = document.body.classList.toggle("light-theme");
    write(KEYS.theme, light ? "light" : "dark");
    $("#theme-toggle").setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
  }

  $("#start-button").addEventListener("click", openSetup);
  $("#leaderboard-button").addEventListener("click", () => openLeaderboard().catch((error) => toast(error.message)));
  $("#leaderboard-play-button").addEventListener("click", openSetup);
  $("#setup-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("playerName") || "").trim();
    const difficulty = String(formData.get("difficulty") || "medium");
    if (!name || name.length > 24) { toast("Enter a name between 1 and 24 characters."); return; }
    if (!Object.prototype.hasOwnProperty.call(MODES, difficulty)) { toast("Choose one of the listed difficulty levels."); return; }
    write(KEYS.name, name);
    beginRound(name, difficulty);
  });
  $("#guess-form").addEventListener("submit", submitGuess);
  $("#quit-button").addEventListener("click", () => { window.clearInterval(state.timer); state.finished = true; openSetup(); });
  $("#play-again-button").addEventListener("click", openSetup);
  $("#history-button").addEventListener("click", () => openHistory("result-screen").catch((error) => toast(error.message)));
  $("#footer-history").addEventListener("click", () => openHistory("welcome-screen").catch((error) => toast(error.message)));
  $("#sound-toggle").addEventListener("click", () => {
    state.sound = !state.sound;
    write(KEYS.sound, state.sound);
    $("#sound-icon").textContent = state.sound ? "♫" : "♩";
    $("#sound-toggle").setAttribute("aria-label", state.sound ? "Mute sounds" : "Enable sounds");
  });
  $("#theme-toggle").addEventListener("click", toggleTheme);
  document.querySelectorAll("[data-screen]").forEach((button) => button.addEventListener("click", () => showScreen(button.dataset.screen)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("#game-screen").classList.contains("hidden")) { window.clearInterval(state.timer); state.finished = true; openSetup(); }
  });

  const savedTheme = read(KEYS.theme, "dark");
  if (savedTheme === "light") document.body.classList.add("light-theme");
  state.sound = read(KEYS.sound, true);
  $("#sound-icon").textContent = state.sound ? "♫" : "♩";
  $("#sound-toggle").setAttribute("aria-label", state.sound ? "Mute sounds" : "Enable sounds");
  $("#theme-toggle").setAttribute("aria-label", savedTheme === "light" ? "Switch to dark theme" : "Switch to light theme");
  setConnection();
  updatePersonalBest();
})();
