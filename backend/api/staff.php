<?php
// Admin only. GET list | POST create | PUT ?id {is_active}
require __DIR__ . '/../config/db.php';
$me = auth(['Admin']);
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    out(q('SELECT staff_id, role_id, (SELECT name FROM roles r WHERE r.role_id = s.role_id) AS role,
                  full_name, email, phone, is_active, created_at
           FROM staff s ORDER BY staff_id')->fetchAll());
}

if ($m === 'POST') {
    $d = body();
    need($d, ['role_id', 'full_name', 'email', 'password']);
    if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) out(['error' => 'Invalid email'], 422);
    if (strlen((string)$d['password']) < 6) out(['error' => 'Password must be at least 6 characters'], 422);
    q('INSERT INTO staff (role_id, full_name, email, password_hash, phone) VALUES (?,?,?,?,?)', [
        $d['role_id'], $d['full_name'], $d['email'], password_hash((string)$d['password'], PASSWORD_DEFAULT), $d['phone'] ?? null,
    ]);
    out(['staff_id' => (int)$pdo->lastInsertId()], 201);
}

if ($m === 'PUT') {
    $d = body();
    need($_GET, ['id']);
    need($d, ['is_active']);
    if ((int)$_GET['id'] === $me['staff_id'] && !$d['is_active']) out(['error' => 'You cannot deactivate yourself'], 400);
    q('UPDATE staff SET is_active = ? WHERE staff_id = ?', [$d['is_active'] ? 1 : 0, $_GET['id']]);
    out(['ok' => true]);
}

out(['error' => 'Method not allowed'], 405);