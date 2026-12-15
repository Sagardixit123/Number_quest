<?php
declare(strict_types=1);
require __DIR__ . '/db.php';
require_method('POST');
$data = request_data();
$guess = filter_var($data['guess'] ?? null, FILTER_VALIDATE_INT);
if ($guess === false || $guess === null) {
    respond(422, ['error' => 'Enter a whole-number guess.']);
}

$pdo = database();
try {
    $pdo->beginTransaction();
    $round = owned_round($pdo, $data['roundId'] ?? null, true);
    if ($round['status'] !== 'active') {
        $pdo->rollBack();
        respond(409, ['error' => 'This round has ended. Start a fresh round to keep playing.']);
    }
    if ($guess < 1 || $guess > (int)$round['number_max']) {
        $pdo->rollBack();
        respond(422, ['error' => 'Keep your guess between 1 and ' . (int)$round['number_max'] . '.']);
    }
    $resultQuery = $pdo->prepare('SELECT id FROM game_results WHERE round_id = ?');
    $resultQuery->execute([$round['round_id']]);
    $gameResultId = (int)$resultQuery->fetchColumn();
    $duplicate = $pdo->prepare('SELECT id FROM guesses WHERE game_result_id = ? AND guess_value = ?');
    $duplicate->execute([$gameResultId, $guess]);
    if ($duplicate->fetchColumn()) {
        $pdo->rollBack();
        respond(409, ['error' => 'You already tried that number. Choose a different guess.']);
    }
    $answer = (int)$round['secret_number'];
    $result = $guess === $answer ? 'correct' : ($guess > $answer ? 'high' : 'low');
    $used = (int)$round['attempts_used'] + 1;
    $remaining = (int)$round['attempts_allowed'] - $used;
    $won = $result === 'correct';
    $lost = !$won && $remaining === 0;
    $finished = $won || $lost;
    $elapsed = max(0, time() - (int)$round['started_at']);
    $score = 0;
    $streak = 0;
    if ($finished && $won) {
        $previous = $pdo->prepare('SELECT is_won, streak FROM game_results WHERE player_id = ? AND status IN (\'won\', \'lost\') ORDER BY finished_at DESC, id DESC LIMIT 1');
        $previous->execute([(int)$round['player_id']]);
        $last = $previous->fetch(PDO::FETCH_ASSOC);
        $streak = $last && (bool)$last['is_won'] ? min(255, (int)$last['streak'] + 1) : 1;
        $mode = game_modes()[$round['difficulty']];
        $score = (int)round((1000 + $remaining * 100 + max(0, 300 - $elapsed * 5) + $streak * 50) * $mode['multiplier']);
    }
    $insert = $pdo->prepare('INSERT INTO guesses (game_result_id, guess_value, guess_order, result) VALUES (?, ?, ?, ?)');
    $insert->execute([$gameResultId, $guess, $used, $result]);
    $status = $won ? 'won' : ($lost ? 'lost' : 'active');
    $update = $pdo->prepare(
        'UPDATE game_results SET attempts_used = ?, attempts_remaining = ?, status = ?, is_won = ?, elapsed_seconds = ?, streak = ?, score = ?, finished_at = ? WHERE id = ?'
    );
    $update->execute([$used, $remaining, $status, $won ? 1 : 0, $finished ? $elapsed : 0, $streak, $score, $finished ? time() : null, $gameResultId]);
    $pdo->commit();
    respond(200, [
        'result' => $result,
        'remaining' => $remaining,
        'finished' => $finished,
        'secretNumber' => $finished ? $answer : null,
        'score' => $score,
        'streak' => $streak,
        'elapsedSeconds' => $elapsed,
    ]);
} catch (PDOException $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Number Quest could not record a guess: ' . $error->getMessage());
    respond(500, ['error' => 'Your guess could not be recorded. Please try again.']);
}
