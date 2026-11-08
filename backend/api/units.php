<?php
// GET [?status] [?blood_type_id] [?request_id=compatible available units, oldest expiry first]
// PUT ?id -> discard a unit (Admin, Lab Technician)
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];

if ($m === 'GET') {
    auth();
    $where = [];
    $p = [];
    if (isset($_GET['status']))        { $where[] = 'u.status = ?';        $p[] = $_GET['status']; }
    if (isset($_GET['blood_type_id'])) { $where[] = 'u.blood_type_id = ?'; $p[] = $_GET['blood_type_id']; }
    if (isset($_GET['request_id'])) {
        // nested subqueries instead of JOINs: request -> patient -> blood type -> compatible donor types
        $where[] = "u.status = 'AVAILABLE' AND u.expiry_date >= CURDATE()
                    AND u.blood_type_id IN (SELECT donor_type_id FROM blood_compatibility
                         WHERE recipient_type_id = (SELECT blood_type_id FROM patients
                              WHERE patient_id = (SELECT patient_id FROM blood_requests WHERE request_id = ?)))";
        $p[] = $_GET['request_id'];
    }
    $sql = 'SELECT u.*,
                   (SELECT name FROM blood_types b WHERE b.blood_type_id = u.blood_type_id) AS blood_type,
                   (SELECT COUNT(*) FROM test_results t WHERE t.unit_id = u.unit_id) AS tests_done
            FROM blood_units u'
         . ($where ? ' WHERE ' . implode(' AND ', $where) : '')
         . ' ORDER BY u.expiry_date, u.unit_id LIMIT 300';
    out(q($sql, $p)->fetchAll());
}

if ($m === 'PUT') {
    auth(['Admin', 'Lab Technician']);
    need($_GET, ['id']);
    $n = q("UPDATE blood_units SET status = 'DISCARDED' WHERE unit_id = ? AND status IN ('TESTING','AVAILABLE')", [$_GET['id']])->rowCount();
    $n ? out(['ok' => true]) : out(['error' => 'Unit cannot be discarded'], 409);
}

out(['error' => 'Method not allowed'], 405);