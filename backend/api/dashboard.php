<?php
// GET -> numbers for the dashboard (no JOINs: subquery for the type name)
require __DIR__ . '/../config/db.php';
auth();
out([
    'stock' => q("SELECT blood_type_id,
                         (SELECT name FROM blood_types b WHERE b.blood_type_id = u.blood_type_id) AS blood_type,
                         COUNT(*) AS units
                    FROM blood_units u WHERE status = 'AVAILABLE' AND expiry_date >= CURDATE()
                    GROUP BY blood_type_id ORDER BY blood_type_id")->fetchAll(),
    'units_testing'    => (int)q("SELECT COUNT(*) FROM blood_units WHERE status = 'TESTING'")->fetchColumn(),
    'expiring_soon'    => (int)q("SELECT COUNT(*) FROM blood_units WHERE status = 'AVAILABLE'
                                  AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)")->fetchColumn(),
    'open_requests'    => (int)q("SELECT COUNT(*) FROM blood_requests WHERE status IN ('PENDING','PARTIAL')")->fetchColumn(),
    'donors_total'     => (int)q('SELECT COUNT(*) FROM donors')->fetchColumn(),
    'donors_deferred'  => (int)q("SELECT COUNT(*) FROM donors WHERE status = 'DEFERRED' AND deferred_until >= CURDATE()")->fetchColumn(),
]);