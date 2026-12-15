<?php
declare(strict_types=1);
require __DIR__ . '/db.php';
require_method('GET');
try {
    $statement = database()->query(
        'SELECT p.display_name AS player, g.difficulty, g.attempts_used AS guesses, g.score, g.created_at AS date FROM game_results g INNER JOIN players p ON p.id = g.player_id WHERE g.status = \'won\' ORDER BY g.score DESC, g.elapsed_seconds ASC, g.created_at ASC LIMIT 20'
    );
    respond(200, ['scores' => $statement->fetchAll(PDO::FETCH_ASSOC)]);
} catch (PDOException $error) {
    error_log('Number Quest could not load leaderboard: ' . $error->getMessage());
    respond(500, ['error' => 'The leaderboard is temporarily unavailable.']);
}
