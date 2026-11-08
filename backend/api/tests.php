<?php
// GET ?unit_id | POST (Admin, Lab Technician). Unit status changes are done by trigger.
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    auth();
    need($_GET, ['unit_id']);
    out(q('SELECT t.*, (SELECT full_name FROM staff s WHERE s.staff_id = t.staff_id) AS staff_name
           FROM test_results t WHERE t.unit_id = ? ORDER BY t.tested_at', [$_GET['unit_id']])->fetchAll());
}

if ($m === 'POST') {
    $me = auth(['Admin', 'Lab Technician']);
    $d = body();
    need($d, ['unit_id', 'test_name', 'result']);
    oneof($d['test_name'], ['HIV', 'HBV', 'HCV', 'SYPHILIS'], 'test_name');
    oneof($d['result'], ['NEGATIVE', 'POSITIVE'], 'result');
    $status = q('SELECT status FROM blood_units WHERE unit_id = ?', [$d['unit_id']])->fetchColumn();
    if ($status !== 'TESTING') out(['error' => 'Only units in TESTING can be tested'], 409);
    q('INSERT INTO test_results (unit_id, staff_id, test_name, result) VALUES (?,?,?,?)',
        [$d['unit_id'], $me['staff_id'], $d['test_name'], $d['result']]);
    out(['test_id' => (int)$pdo->lastInsertId()], 201);
}

out(['error' => 'Method not allowed'], 405);