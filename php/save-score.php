<?php
declare(strict_types=1);
require __DIR__ . '/db.php';
require_method('POST');
$data = request_data();
$pdo = database();
$round = owned_round($pdo, $data['roundId'] ?? null);
if ($round['status'] !== 'won') {
    respond(409, ['error' => 'Only a completed winning round has a score to retrieve.']);
}
respond(200, ['score' => (int)$round['score'], 'streak' => (int)$round['streak'], 'saved' => true]);
