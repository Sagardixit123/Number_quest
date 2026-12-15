<?php
declare(strict_types=1);
require __DIR__ . '/db.php';
require_method('POST');
$data = request_data();
$name = clean_player_name($data['playerName'] ?? null);
$difficulty = $data['difficulty'] ?? null;
$modes = game_modes();
if (!is_string($difficulty) || !isset($modes[$difficulty])) {
    respond(422, ['error' => 'Choose easy, medium, or hard difficulty.']);
}

try {
    $pdo = database();
    $nameKey = function_exists('mb_strtolower') ? mb_strtolower($name, 'UTF-8') : strtolower($name);
    $statement = $pdo->prepare('INSERT INTO players (display_name, name_key) VALUES (?, ?) ON DUPLICATE KEY UPDATE display_name = VALUES(display_name)');
    $statement->execute([$name, $nameKey]);
    $statement = $pdo->prepare('SELECT id FROM players WHERE name_key = ?');
    $statement->execute([$nameKey]);
    $playerId = (int)$statement->fetchColumn();
    if ($playerId < 1) {
        respond(500, ['error' => 'The player record could not be created.']);
    }
    session_regenerate_id(true);
    $_SESSION['player_id'] = $playerId;
    $mode = $modes[$difficulty];
    $roundId = bin2hex(random_bytes(16));
    $secret = random_int(1, $mode['max']);
    $statement = $pdo->prepare(
        'INSERT INTO game_results (round_id, player_id, difficulty, number_max, secret_number, attempts_allowed, attempts_remaining, started_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $statement->execute([$roundId, $playerId, $difficulty, $mode['max'], $secret, $mode['attempts'], $mode['attempts'], time()]);
    respond(201, ['roundId' => $roundId, 'difficulty' => $difficulty, 'range' => ['min' => 1, 'max' => $mode['max']], 'attempts' => $mode['attempts']]);
} catch (PDOException $error) {
    error_log('Number Quest could not start a game: ' . $error->getMessage());
    respond(500, ['error' => 'The game could not be started. Please try again.']);
}
