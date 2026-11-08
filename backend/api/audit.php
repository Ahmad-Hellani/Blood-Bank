<?php
// GET (Admin only) -> last 200 audit log rows
require __DIR__ . '/../config/db.php';
auth(['Admin']);
out(q('SELECT * FROM audit_log ORDER BY log_id DESC LIMIT 200')->fetchAll());