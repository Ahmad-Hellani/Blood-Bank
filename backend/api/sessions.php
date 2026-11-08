<?php
// Donation sessions are medical records: GET [?donor_id] | POST only (no edit/delete)
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    auth();
    $sql = 'SELECT s.*,
                   (SELECT full_name FROM donors d WHERE d.donor_id = s.donor_id) AS donor_name,
                   (SELECT full_name FROM staff t WHERE t.staff_id = s.staff_id) AS staff_name
            FROM donation_sessions s';
    if (isset($_GET['donor_id'])) out(q("$sql WHERE s.donor_id = ? ORDER BY s.session_date DESC", [$_GET['donor_id']])->fetchAll());
    out(q("$sql ORDER BY s.session_date DESC LIMIT 200")->fetchAll());
}

if ($m === 'POST') {
    $me = auth(['Admin', 'Doctor', 'Nurse']);
    $d = body();
    need($d, ['donor_id', 'hemoglobin']);
    $status = $d['status'] ?? 'COMPLETED';
    oneof($status, ['COMPLETED', 'REJECTED'], 'status');
    // eligibility rules + unit creation are done by DB triggers
    q('INSERT INTO donation_sessions (donor_id, staff_id, volume_ml, hemoglobin, status, notes) VALUES (?,?,?,?,?,?)', [
        $d['donor_id'], $me['staff_id'], $d['volume_ml'] ?? 450, $d['hemoglobin'], $status, $d['notes'] ?? null,
    ]);
    out(['session_id' => (int)$pdo->lastInsertId()], 201);
}

out(['error' => 'Method not allowed'], 405);