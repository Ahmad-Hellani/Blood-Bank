<?php
// GET [?request_id] | POST (Admin, Lab Technician). Compatibility/availability is enforced by trigger.
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    auth();
    $sql = 'SELECT i.*, (SELECT full_name FROM staff s WHERE s.staff_id = i.staff_id) AS staff_name,
                   (SELECT name FROM blood_types b WHERE b.blood_type_id =
                        (SELECT blood_type_id FROM blood_units u WHERE u.unit_id = i.unit_id)) AS blood_type
            FROM blood_issues i';
    if (isset($_GET['request_id'])) out(q("$sql WHERE i.request_id = ? ORDER BY i.issued_at DESC", [$_GET['request_id']])->fetchAll());
    out(q("$sql ORDER BY i.issued_at DESC LIMIT 200")->fetchAll());
}

if ($m === 'POST') {
    $me = auth(['Admin', 'Lab Technician']);
    $d = body();
    need($d, ['request_id', 'unit_id']);
    q('INSERT INTO blood_issues (request_id, unit_id, staff_id) VALUES (?,?,?)', [$d['request_id'], $d['unit_id'], $me['staff_id']]);
    out(['issue_id' => (int)$pdo->lastInsertId()], 201);
}

out(['error' => 'Method not allowed'], 405);