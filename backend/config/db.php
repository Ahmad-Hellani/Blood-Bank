<?php
// backend/config/db.php - shared bootstrap: JSON headers, session, PDO, helpers
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

function out(mixed $data, int $code = 200): never
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

// Triggers (SIGNAL 45000) become 400 with their message; the rest never leak internals
set_exception_handler(function (Throwable $e) {
    if ($e instanceof PDOException) {
        $code = $e->errorInfo[1] ?? 0;
        if (($e->errorInfo[0] ?? '') === '45000') out(['error' => $e->errorInfo[2]], 400);
        if ($code === 1062) out(['error' => 'Duplicate value'], 409);
        if ($code === 1451 || $code === 1452) out(['error' => 'Blocked by related records'], 409);
        if ($code === 4025 || $code === 3819) out(['error' => 'Value violates a rule'], 422);
    }
    error_log((string)$e);
    out(['error' => 'Server error'], 500);
});

$pdo = new PDO('mysql:host=localhost;dbname=blood_bank;charset=utf8mb4', 'root', '', [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
]);

function q(string $sql, array $params = []): PDOStatement
{
    global $pdo;
    $st = $pdo->prepare($sql);
    $st->execute($params);
    return $st;
}

function body(): array
{
    $d = json_decode(file_get_contents('php://input'), true);
    return is_array($d) ? $d : [];
}

function need(array $d, array $keys): void
{
    foreach ($keys as $k) {
        if (!isset($d[$k]) || $d[$k] === '') out(['error' => "$k is required"], 422);
    }
}

function oneof(mixed $v, array $allowed, string $name): void
{
    if (!in_array($v, $allowed, true)) out(['error' => "Invalid $name"], 422);
}

// Must be logged in; optionally restricted to roles. Returns the session user.
function auth(array $roles = []): array
{
    if (empty($_SESSION['user'])) out(['error' => 'Not logged in'], 401);
    if ($roles && !in_array($_SESSION['user']['role'], $roles, true)) out(['error' => 'Forbidden'], 403);
    return $_SESSION['user'];
}