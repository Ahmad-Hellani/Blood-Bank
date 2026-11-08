<?php
// GET [?id | ?search] | POST | PUT ?id | DELETE ?id (Admin)
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];
$sel = 'SELECT p.*, (SELECT name FROM blood_types b WHERE b.blood_type_id = p.blood_type_id) AS blood_type FROM patients p';

if ($m === 'GET') {
    auth();
    if (isset($_GET['id'])) {
        $r = q("$sel WHERE p.patient_id = ?", [$_GET['id']])->fetch();
        $r ? out($r) : out(['error' => 'Not found'], 404);
    }
    $s = '%' . ($_GET['search'] ?? '') . '%';
    out(q("$sel WHERE p.full_name LIKE ? OR p.national_id LIKE ? ORDER BY p.patient_id DESC LIMIT 200", [$s, $s])->fetchAll());
}

if ($m === 'POST') {
    auth(['Admin', 'Doctor', 'Nurse']);
    $d = body();
    need($d, ['full_name', 'national_id', 'birth_date', 'blood_type_id']);
    q('INSERT INTO patients (blood_type_id, full_name, national_id, birth_date, phone, hospital) VALUES (?,?,?,?,?,?)', [
        $d['blood_type_id'], $d['full_name'], $d['national_id'], $d['birth_date'], $d['phone'] ?? null, $d['hospital'] ?? null,
    ]);
    out(['patient_id' => (int)$pdo->lastInsertId()], 201);
}

if ($m === 'PUT') {
    auth(['Admin', 'Doctor', 'Nurse']);
    $d = body();
    need($_GET, ['id']);
    need($d, ['full_name']);
    q('UPDATE patients SET full_name = ?, phone = ?, hospital = ? WHERE patient_id = ?',
        [$d['full_name'], $d['phone'] ?? null, $d['hospital'] ?? null, $_GET['id']]);
    out(['ok' => true]);
}

if ($m === 'DELETE') {
    auth(['Admin']);
    need($_GET, ['id']);
    q('DELETE FROM patients WHERE patient_id = ?', [$_GET['id']]);
    out(['ok' => true]);
}

out(['error' => 'Method not allowed'], 405);