<?php
declare(strict_types=1);

function respond(int $status, array $payload): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$allowedOrigin = getenv('NUMBER_QUEST_ALLOWED_ORIGIN') ?: '';
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if ($allowedOrigin === '' || !hash_equals($allowedOrigin, $origin)) {
        respond(403, ['error' => 'This website is not allowed to use the game API.']);
    }
    header('Access-Control-Allow-Origin: ' . $allowedOrigin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off';
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => $origin !== '' ? 'None' : 'Lax',
]);
session_start();

function database(): PDO
{
    static $connection = null;
    if ($connection instanceof PDO) {
        return $connection;
    }
    $host = getenv('NUMBER_QUEST_DB_HOST') ?: '127.0.0.1';
    $port = getenv('NUMBER_QUEST_DB_PORT') ?: '3306';
    $name = getenv('NUMBER_QUEST_DB_NAME') ?: 'number_quest';
    $user = getenv('NUMBER_QUEST_DB_USER') ?: '';
    $password = getenv('NUMBER_QUEST_DB_PASSWORD') ?: '';
    if ($user === '') {
        respond(500, ['error' => 'The game database is not configured on the server.']);
    }
    try {
        $connection = new PDO(
            'mysql:host=' . $host . ';port=' . $port . ';dbname=' . $name . ';charset=utf8mb4',
            $user,
            $password,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false]
        );
        return $connection;
    } catch (PDOException $error) {
        error_log('Number Quest database connection failed: ' . $error->getMessage());
        respond(500, ['error' => 'The game database is temporarily unavailable.']);
    }
}

function request_data(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw === false ? '' : $raw, true);
    if (!is_array($data)) {
        respond(400, ['error' => 'Send a valid JSON request.']);
    }
    return $data;
}

function require_method(string $method): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        header('Allow: ' . $method . ', OPTIONS');
        respond(405, ['error' => 'Use the ' . $method . ' method for this endpoint.']);
    }
}

function game_modes(): array
{
    return [
        'easy' => ['max' => 50, 'attempts' => 10, 'multiplier' => 1],
        'medium' => ['max' => 100, 'attempts' => 7, 'multiplier' => 1.5],
        'hard' => ['max' => 500, 'attempts' => 8, 'multiplier' => 2],
    ];
}

function clean_player_name($value): string
{
    if (!is_string($value)) {
        respond(422, ['error' => 'Enter a player name.']);
    }
    $name = trim($value);
    if ($name === '' || preg_match('/[\x00-\x1F\x7F]/u', $name)) {
        respond(422, ['error' => 'Player names cannot be empty or contain control characters.']);
    }
    $characters = preg_match_all('/./us', $name);
    if ($characters === false || $characters > 24) {
        respond(422, ['error' => 'Player names must be 24 characters or fewer.']);
    }
    return $name;
}

function owned_round(PDO $pdo, $roundId, bool $lock = false): array
{
    if (!is_string($roundId) || !preg_match('/^[a-f0-9]{32}$/', $roundId)) {
        respond(422, ['error' => 'That game round is not valid.']);
    }
    $query = 'SELECT * FROM game_results WHERE round_id = ? AND player_id = ?' . ($lock ? ' FOR UPDATE' : '');
    $statement = $pdo->prepare($query);
    $statement->execute([$roundId, $_SESSION['player_id'] ?? 0]);
    $round = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$round) {
        respond(404, ['error' => 'That game round could not be found. Start a new round to continue.']);
    }
    return $round;
}
