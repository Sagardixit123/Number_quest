<?php
declare(strict_types=1);
require __DIR__ . '/db.php';
require_method('GET');
$playerId = (int)($_SESSION['player_id'] ?? 0);
if ($playerId < 1) {
    respond(200, ['games' => []]);
}
try {
    $statement = database()->prepare(
        'SELECT difficulty, is_won AS won, attempts_used AS guesses, score, elapsed_seconds AS seconds, FROM_UNIXTIME(started_at) AS date FROM game_results WHERE player_id = ? AND status IN (\'won\', \'lost\') ORDER BY finished_at DESC, id DESC LIMIT 20'
    );
    $statement->execute([$playerId]);
    $games = $statement->fetchAll(PDO::FETCH_ASSOC);
    foreach ($games as &$game) {
        $game['won'] = (bool)$game['won'];
        $game['score'] = (int)$game['score'];
        $game['guesses'] = (int)$game['guesses'];
        $game['seconds'] = (int)$game['seconds'];
    }
    unset($game);
    respond(200, ['games' => $games]);
} catch (PDOException $error) {
    error_log('Number Quest could not load game history: ' . $error->getMessage());
    respond(500, ['error' => 'Your game history is temporarily unavailable.']);
}
