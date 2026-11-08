<?php
// GET [?id | ?search] | POST | PUT ?id | DELETE ?id (Admin)
require __DIR__ . '/../config/db.php';
$m = $_SERVER['REQUEST_METHOD'];
$sel = 'SELECT d.*, (SELECT name FROM blood_types b WHERE b.blood_type_id = d.blood_type_id) AS blood_type FROM donors d';

if ($m === 'GET') {
    auth();
    if (isset($_GET['id'])) {
        $r = q("$sel WHERE d.donor_id = ?", [$_GET['id']])->fetch();
        $r ? out($r) : out(['error' => 'Not found'], 404);
    }
    $s = '%' . ($_GET['search'] ?? '') . '%';
    out(q("$sel WHERE d.full_name LIKE ? OR d.national_id LIKE ? ORDER BY d.donor_id DESC LIMIT 200", [$s, $s])->fetchAll());
}

if ($m === 'POST') {
    auth(['Admin', 'Doctor', 'Nurse']);
    $d = body();
    need($d, ['full_name', 'national_id', 'gender', 'birth_date', 'blood_type_id', 'weight_kg']);
    oneof($d['gender'], ['M', 'F'], 'gender');
    q('INSERT INTO donors (blood_type_id, full_name, national_id, gender, birth_date, phone, weight_kg) VALUES (?,?,?,?,?,?,?)', [
        $d['blood_type_id'], $d['full_name'], $d['national_id'], $d['gender'], $d['birth_date'], $d['phone'] ?? null, $d['weight_kg'],
    ]);
    out(['donor_id' => (int)$pdo->lastInsertId()], 201);
}

if ($m === 'PUT') {
    auth(['Admin', 'Doctor', 'Nurse']);
    $d = body();
    need($_GET, ['id']);
    need($d, ['full_name', 'weight_kg']);
    q('UPDATE donors SET full_name = ?, phone = ?, weight_kg = ? WHERE donor_id = ?',
        [$d['full_name'], $d['phone'] ?? null, $d['weight_kg'], $_GET['id']]);
    out(['ok' => true]);
}

if ($m === 'DELETE') {
    auth(['Admin']);
    need($_GET, ['id']);
    q('DELETE FROM donors WHERE donor_id = ?', [$_GET['id']]); // FK RESTRICT blocks donors with sessions
    out(['ok' => true]);
}

out(['error' => 'Method not allowed'], 405);