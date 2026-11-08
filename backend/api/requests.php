<?php
// GET [?status] | POST (Admin, Doctor) | PUT ?id -> cancel
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    auth();
    $sql = 'SELECT r.*,
                   (SELECT full_name FROM patients p WHERE p.patient_id = r.patient_id) AS patient_name,
                   (SELECT name FROM blood_types b WHERE b.blood_type_id =
                        (SELECT blood_type_id FROM patients p WHERE p.patient_id = r.patient_id)) AS blood_type
            FROM blood_requests r';
    $order = " ORDER BY FIELD(r.urgency,'CRITICAL','URGENT','NORMAL'), r.request_date LIMIT 200";
    if (isset($_GET['status'])) out(q("$sql WHERE r.status = ?$order", [$_GET['status']])->fetchAll());
    out(q($sql . $order)->fetchAll());
}

if ($m === 'POST') {
    $me = auth(['Admin', 'Doctor']);
    $d = body();
    need($d, ['patient_id', 'units_needed']);
    $urgency = $d['urgency'] ?? 'NORMAL';
    oneof($urgency, ['NORMAL', 'URGENT', 'CRITICAL'], 'urgency');
    if ((int)$d['units_needed'] < 1 || (int)$d['units_needed'] > 10) out(['error' => 'units_needed must be 1-10'], 422);
    q('INSERT INTO blood_requests (patient_id, staff_id, units_needed, urgency) VALUES (?,?,?,?)',
        [$d['patient_id'], $me['staff_id'], (int)$d['units_needed'], $urgency]);
    out(['request_id' => (int)$pdo->lastInsertId()], 201);
}

if ($m === 'PUT') {
    auth(['Admin', 'Doctor']);
    need($_GET, ['id']);
    $n = q("UPDATE blood_requests SET status = 'CANCELLED' WHERE request_id = ? AND status IN ('PENDING','PARTIAL')", [$_GET['id']])->rowCount();
    $n ? out(['ok' => true]) : out(['error' => 'Request cannot be cancelled'], 409);
}

out(['error' => 'Method not allowed'], 405);