<?php
// GET = current user | POST = login | POST ?action=logout
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') out(auth());

if ($m === 'POST' && ($_GET['action'] ?? '') === 'logout') {
    session_destroy();
    out(['ok' => true]);
}

if ($m === 'POST') {
    $d = body();
    need($d, ['email', 'password']);
    $u = q('SELECT staff_id, full_name, password_hash,
                   (SELECT name FROM roles r WHERE r.role_id = s.role_id) AS role
            FROM staff s WHERE email = ? AND is_active = 1', [$d['email']])->fetch();
    if (!$u || !password_verify((string)$d['password'], $u['password_hash'])) {
        out(['error' => 'Invalid credentials'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['user'] = ['staff_id' => $u['staff_id'], 'full_name' => $u['full_name'], 'role' => $u['role']];
    out($_SESSION['user']);
}

out(['error' => 'Method not allowed'], 405);