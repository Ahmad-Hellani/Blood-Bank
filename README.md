# Blood Bank Management System

University database project. Plain HTML + Tailwind CSS (CDN) + vanilla JS on the frontend, plain PHP + MySQL/MariaDB (XAMPP) on the backend.
**No JOINs anywhere**: all lookups use subqueries.

## Features

- Login with sessions and 4 roles: Admin, Doctor, Nurse, Lab Technician
- Donors, patients, donation sessions, blood units, blood requests, issued units
- Staff management and audit log (Admin only)
- Dashboard with stock per blood type, units in testing, expiring units, open requests and deferred donors

## Database

| Part | What it does |
|------|--------------|
| **Tables** | `blood_types`, `blood_compatibility`, `roles`, `staff`, `donors`, `donation_sessions`, `blood_units`, `test_results`, `patients`, `blood_requests`, `blood_issues`, `audit_log` |
| **Relations** | 1:N (type→donors, donor→sessions, session→unit), M:N (`blood_compatibility`, requests↔units via `blood_issues`) |
| **Triggers** | donor age 18+, session eligibility (deferral, 56-day gap, hemoglobin), auto-create blood unit, test results update unit status, issue validation (available, not expired, ABO/Rh compatible), request progress, audit of unit status changes |
| **Indexes** | on names, donor status/deferral, session donor/date, unit status/expiry, request status/date, audit table/record |
| **Events** | daily expire units, daily reactivate donors, weekly cancel stale pending requests |
| **Constraints** | CHECK (weight, volume, units), UNIQUE (national ID, one unit per issue, one test per unit), FK RESTRICT |

## Structure

```
blood-bank/
├── README.md
├── frontend/
│   ├── index.html
│   └── js/
│       ├── api.js        # fetch wrapper
│       └── app.js        # login, sidebar, pages, dialogs
└── backend/
    ├── config/
    │   └── db.php        # PDO, session, helpers (auth, body, need, oneof)
    ├── api/              # one file per resource (REST-style, JSON)
    │   ├── auth.php  donors.php  patients.php  sessions.php  units.php
    │   ├── tests.php  requests.php  issues.php  staff.php
    │   └── lookups.php  dashboard.php  audit.php
    └── database/
        ├── schema.sql    # tables, indexes, triggers, events (drops and recreates DB)
        └── seed.sql      # demo data
```

## Setup (XAMPP)

1. Copy the project folder to `C:\xampp\htdocs\blood-bank`.
2. Start **Apache** and **MySQL** in the XAMPP control panel.
3. Open phpMyAdmin → *Import* → run `backend/database/schema.sql`, then `backend/database/seed.sql`.
4. Make sure the event scheduler is on: `SET GLOBAL event_scheduler = ON;`
   (it resets when MySQL restarts; add `event_scheduler=ON` under `[mysqld]` in `my.ini` to make it permanent).
5. Open <http://localhost/blood-bank/frontend/>.

DB connection settings are in `backend/config/db.php` (default: `root`, empty password, DB `blood_bank`).

## Demo accounts

All passwords are `123456`.

| Role | Email |
|------|-------|
| Admin | admin@bank.test |
| Doctor | doctor@bank.test |
| Nurse | nurse@bank.test |
| Lab Technician | lab@bank.test |

## Permissions

| Action | Roles |
|--------|-------|
| View everything except staff and audit | all |
| Create/edit donors, patients, sessions | Admin, Doctor, Nurse |
| Create/cancel requests | Admin, Doctor |
| Add tests, issue units, discard units | Admin, Lab Technician |
| Delete donors/patients, manage staff, view audit | Admin |

## Notes

- Business rules live in the database (triggers), the API only maps their errors to HTTP codes.
- Donation sessions and issues are medical records: they can be created but not edited or deleted.
- Prepared statements everywhere, passwords hashed with `password_hash`, session id regenerated on login.
- For local/demo use only: the DB uses `root` with no password and the seed accounts share one password.