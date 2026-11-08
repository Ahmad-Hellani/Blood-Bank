<?php
// GET -> blood types + roles (for dropdowns)
require __DIR__ . '/../config/db.php';
auth();
out([
    'blood_types' => q('SELECT * FROM blood_types ORDER BY blood_type_id')->fetchAll(),
    'roles'       => q('SELECT * FROM roles ORDER BY role_id')->fetchAll(),
]);