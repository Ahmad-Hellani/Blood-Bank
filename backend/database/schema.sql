-- =====================================================
-- Blood Bank Management System - MySQL / MariaDB (XAMPP)
-- No JOINs used anywhere: lookups use subqueries only.
-- WARNING: drops and recreates the whole database.
-- =====================================================
DROP DATABASE IF EXISTS blood_bank;
CREATE DATABASE blood_bank CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE blood_bank;

-- ---------------------------------------------------
-- 1. TABLES
-- ---------------------------------------------------

-- Lookup: 8 blood types
CREATE TABLE blood_types (
    blood_type_id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(3) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- Who can donate to whom (donor type -> recipient type). M:N self relation on blood_types
CREATE TABLE blood_compatibility (
    donor_type_id     TINYINT UNSIGNED NOT NULL,
    recipient_type_id TINYINT UNSIGNED NOT NULL,
    PRIMARY KEY (donor_type_id, recipient_type_id),
    FOREIGN KEY (donor_type_id)     REFERENCES blood_types(blood_type_id),
    FOREIGN KEY (recipient_type_id) REFERENCES blood_types(blood_type_id)
) ENGINE=InnoDB;

-- Lookup: staff roles (Doctor, Nurse, Lab Technician, Admin)
CREATE TABLE roles (
    role_id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name    VARCHAR(30) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE staff (
    staff_id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_id       TINYINT UNSIGNED NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone         VARCHAR(20),
    is_active     TINYINT(1) NOT NULL DEFAULT 1,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(role_id)
) ENGINE=InnoDB;

CREATE TABLE donors (
    donor_id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    blood_type_id      TINYINT UNSIGNED NOT NULL,
    full_name          VARCHAR(100) NOT NULL,
    national_id        VARCHAR(20)  NOT NULL UNIQUE,
    gender             ENUM('M','F') NOT NULL,
    birth_date         DATE NOT NULL,
    phone              VARCHAR(20),
    weight_kg          DECIMAL(5,1) NOT NULL,
    status             ENUM('ACTIVE','DEFERRED') NOT NULL DEFAULT 'ACTIVE',
    deferred_until     DATE NULL,
    last_donation_date DATE NULL,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_donor_weight CHECK (weight_kg >= 50),
    FOREIGN KEY (blood_type_id) REFERENCES blood_types(blood_type_id)
) ENGINE=InnoDB;

CREATE TABLE donation_sessions (
    session_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    donor_id     INT UNSIGNED NOT NULL,
    staff_id     INT UNSIGNED NOT NULL,           -- nurse/doctor who handled it
    session_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    volume_ml    SMALLINT UNSIGNED NOT NULL DEFAULT 450,
    hemoglobin   DECIMAL(4,1) NOT NULL,           -- g/dL, screening value
    status       ENUM('COMPLETED','REJECTED') NOT NULL DEFAULT 'COMPLETED',
    notes        VARCHAR(255),
    CONSTRAINT chk_volume CHECK (volume_ml BETWEEN 250 AND 500),
    FOREIGN KEY (donor_id) REFERENCES donors(donor_id),
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
) ENGINE=InnoDB;

-- One COMPLETED session = one blood unit (created automatically by trigger)
CREATE TABLE blood_units (
    unit_id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    session_id     INT UNSIGNED NOT NULL UNIQUE,
    blood_type_id  TINYINT UNSIGNED NOT NULL,
    collected_date DATE NOT NULL,
    expiry_date    DATE NOT NULL,
    status         ENUM('TESTING','AVAILABLE','ISSUED','EXPIRED','DISCARDED') NOT NULL DEFAULT 'TESTING',
    FOREIGN KEY (session_id)    REFERENCES donation_sessions(session_id),
    FOREIGN KEY (blood_type_id) REFERENCES blood_types(blood_type_id)
) ENGINE=InnoDB;

CREATE TABLE test_results (
    test_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    unit_id   INT UNSIGNED NOT NULL,
    staff_id  INT UNSIGNED NOT NULL,              -- lab technician
    test_name ENUM('HIV','HBV','HCV','SYPHILIS') NOT NULL,
    result    ENUM('NEGATIVE','POSITIVE') NOT NULL,
    tested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_unit_test (unit_id, test_name),
    FOREIGN KEY (unit_id)  REFERENCES blood_units(unit_id),
    FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
) ENGINE=InnoDB;

CREATE TABLE patients (
    patient_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    blood_type_id TINYINT UNSIGNED NOT NULL,
    full_name     VARCHAR(100) NOT NULL,
    national_id   VARCHAR(20) NOT NULL UNIQUE,
    birth_date    DATE NOT NULL,
    phone         VARCHAR(20),
    hospital      VARCHAR(100),
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (blood_type_id) REFERENCES blood_types(blood_type_id)
) ENGINE=InnoDB;

CREATE TABLE blood_requests (
    request_id      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    patient_id      INT UNSIGNED NOT NULL,
    staff_id        INT UNSIGNED NOT NULL,        -- who registered the request
    units_needed    TINYINT UNSIGNED NOT NULL,
    units_fulfilled TINYINT UNSIGNED NOT NULL DEFAULT 0,
    urgency         ENUM('NORMAL','URGENT','CRITICAL') NOT NULL DEFAULT 'NORMAL',
    status          ENUM('PENDING','PARTIAL','FULFILLED','CANCELLED') NOT NULL DEFAULT 'PENDING',
    request_date    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_units CHECK (units_needed > 0 AND units_fulfilled <= units_needed),
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
    FOREIGN KEY (staff_id)   REFERENCES staff(staff_id)
) ENGINE=InnoDB;

-- Resolves M:N between requests and units. A unit can be issued only once (UNIQUE)
CREATE TABLE blood_issues (
    issue_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    request_id INT UNSIGNED NOT NULL,
    unit_id    INT UNSIGNED NOT NULL UNIQUE,
    staff_id   INT UNSIGNED NOT NULL,
    issued_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES blood_requests(request_id),
    FOREIGN KEY (unit_id)    REFERENCES blood_units(unit_id),
    FOREIGN KEY (staff_id)   REFERENCES staff(staff_id)
) ENGINE=InnoDB;

-- Filled by triggers
CREATE TABLE audit_log (
    log_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(30) NOT NULL,
    record_id  INT UNSIGNED NOT NULL,
    action     VARCHAR(30) NOT NULL,
    details    VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- 2. INDEXES (FK columns are already indexed by InnoDB)
-- ---------------------------------------------------
CREATE INDEX idx_donors_name         ON donors(full_name);
CREATE INDEX idx_donors_status_def   ON donors(status, deferred_until);
CREATE INDEX idx_sessions_donor_date ON donation_sessions(donor_id, session_date);
CREATE INDEX idx_units_status_expiry ON blood_units(status, expiry_date);
CREATE INDEX idx_units_type_status   ON blood_units(blood_type_id, status);
CREATE INDEX idx_requests_status     ON blood_requests(status, request_date);
CREATE INDEX idx_patients_name       ON patients(full_name);
CREATE INDEX idx_audit_table_rec     ON audit_log(table_name, record_id);

-- ---------------------------------------------------
-- 3. SEED LOOKUPS
-- ---------------------------------------------------
INSERT INTO blood_types (blood_type_id, name) VALUES
 (1,'O-'),(2,'O+'),(3,'A-'),(4,'A+'),(5,'B-'),(6,'B+'),(7,'AB-'),(8,'AB+');

-- (donor, recipient) red-cell compatibility
INSERT INTO blood_compatibility (donor_type_id, recipient_type_id) VALUES
 (1,1),(1,2),(1,3),(1,4),(1,5),(1,6),(1,7),(1,8),   -- O-  -> all
 (2,2),(2,4),(2,6),(2,8),                            -- O+  -> O+ A+ B+ AB+
 (3,3),(3,4),(3,7),(3,8),                            -- A-  -> A- A+ AB- AB+
 (4,4),(4,8),                                        -- A+  -> A+ AB+
 (5,5),(5,6),(5,7),(5,8),                            -- B-  -> B- B+ AB- AB+
 (6,6),(6,8),                                        -- B+  -> B+ AB+
 (7,7),(7,8),                                        -- AB- -> AB- AB+
 (8,8);                                              -- AB+  -> AB+

INSERT INTO roles (name) VALUES ('Admin'),('Doctor'),('Nurse'),('Lab Technician');

-- ---------------------------------------------------
-- 4. TRIGGERS
-- ---------------------------------------------------
DELIMITER $$

-- T1: donors must be 18+
CREATE TRIGGER trg_donors_bi BEFORE INSERT ON donors
FOR EACH ROW
BEGIN
    IF TIMESTAMPDIFF(YEAR, NEW.birth_date, CURDATE()) < 18 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Donor must be at least 18 years old';
    END IF;
END$$

-- T2: validate donor eligibility before a session
CREATE TRIGGER trg_sessions_bi BEFORE INSERT ON donation_sessions
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(10);
    DECLARE v_until  DATE;
    DECLARE v_last   DATE;

    SELECT status, deferred_until, last_donation_date INTO v_status, v_until, v_last
    FROM donors WHERE donor_id = NEW.donor_id;

    IF v_status = 'DEFERRED' AND v_until >= CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Donor is currently deferred';
    END IF;
    IF v_last IS NOT NULL AND DATEDIFF(DATE(NEW.session_date), v_last) < 56 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Less than 56 days since last donation';
    END IF;
    IF NEW.status = 'COMPLETED' AND NEW.hemoglobin < 12.5 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Hemoglobin too low, session must be REJECTED';
    END IF;
END$$

-- T3: completed session -> update donor + create blood unit (42 days shelf life)
--     rejected session -> defer donor 30 days
CREATE TRIGGER trg_sessions_ai AFTER INSERT ON donation_sessions
FOR EACH ROW
BEGIN
    IF NEW.status = 'COMPLETED' THEN
        UPDATE donors SET last_donation_date = DATE(NEW.session_date)
        WHERE donor_id = NEW.donor_id;

        INSERT INTO blood_units (session_id, blood_type_id, collected_date, expiry_date)
        VALUES (NEW.session_id,
                (SELECT blood_type_id FROM donors WHERE donor_id = NEW.donor_id),
                DATE(NEW.session_date),
                DATE_ADD(DATE(NEW.session_date), INTERVAL 42 DAY));
    ELSE
        UPDATE donors SET status = 'DEFERRED', deferred_until = DATE_ADD(CURDATE(), INTERVAL 30 DAY)
        WHERE donor_id = NEW.donor_id;
    END IF;
END$$

-- T4: positive test -> discard unit; all 4 tests negative -> unit becomes AVAILABLE
CREATE TRIGGER trg_tests_ai AFTER INSERT ON test_results
FOR EACH ROW
BEGIN
    IF NEW.result = 'POSITIVE' THEN
        UPDATE blood_units SET status = 'DISCARDED' WHERE unit_id = NEW.unit_id;
    ELSEIF (SELECT COUNT(*) FROM test_results
            WHERE unit_id = NEW.unit_id AND result = 'NEGATIVE') = 4 THEN
        UPDATE blood_units SET status = 'AVAILABLE'
        WHERE unit_id = NEW.unit_id AND status = 'TESTING';
    END IF;
END$$

-- T5: validate issuing (unit available, not expired, request open, ABO/Rh compatible)
CREATE TRIGGER trg_issues_bi BEFORE INSERT ON blood_issues
FOR EACH ROW
BEGIN
    DECLARE v_unit_status VARCHAR(10);
    DECLARE v_expiry      DATE;
    DECLARE v_unit_type   TINYINT UNSIGNED;
    DECLARE v_req_status  VARCHAR(10);
    DECLARE v_patient_type TINYINT UNSIGNED;

    SELECT status, expiry_date, blood_type_id INTO v_unit_status, v_expiry, v_unit_type
    FROM blood_units WHERE unit_id = NEW.unit_id;

    SELECT status INTO v_req_status
    FROM blood_requests WHERE request_id = NEW.request_id;

    SELECT blood_type_id INTO v_patient_type
    FROM patients
    WHERE patient_id = (SELECT patient_id FROM blood_requests WHERE request_id = NEW.request_id);

    IF v_unit_status IS NULL OR v_unit_status <> 'AVAILABLE' THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unit is not available';
    END IF;
    IF v_expiry < CURDATE() THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unit is expired';
    END IF;
    IF v_req_status IS NULL OR v_req_status IN ('FULFILLED','CANCELLED') THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Request is closed';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM blood_compatibility
                   WHERE donor_type_id = v_unit_type AND recipient_type_id = v_patient_type) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blood type incompatible with patient';
    END IF;
END$$

-- T6: after issuing -> mark unit ISSUED, advance the request
CREATE TRIGGER trg_issues_ai AFTER INSERT ON blood_issues
FOR EACH ROW
BEGIN
    UPDATE blood_units SET status = 'ISSUED' WHERE unit_id = NEW.unit_id;

    -- MySQL evaluates SET left to right, so status sees the new units_fulfilled
    UPDATE blood_requests
    SET units_fulfilled = units_fulfilled + 1,
        status = IF(units_fulfilled >= units_needed, 'FULFILLED', 'PARTIAL')
    WHERE request_id = NEW.request_id;
END$$

-- T7: audit every blood unit status change
CREATE TRIGGER trg_units_au AFTER UPDATE ON blood_units
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO audit_log (table_name, record_id, action, details)
        VALUES ('blood_units', NEW.unit_id, 'STATUS_CHANGE', CONCAT(OLD.status, ' -> ', NEW.status));
    END IF;
END$$

DELIMITER ;

-- ---------------------------------------------------
-- 5. EVENTS (need: SET GLOBAL event_scheduler = ON;)
-- ---------------------------------------------------
SET GLOBAL event_scheduler = ON;

-- E1: daily, expire units past their expiry date
CREATE EVENT ev_expire_units
ON SCHEDULE EVERY 1 DAY STARTS (CURRENT_DATE + INTERVAL 1 DAY)
DO
    UPDATE blood_units SET status = 'EXPIRED'
    WHERE expiry_date < CURDATE() AND status IN ('TESTING','AVAILABLE');

-- E2: daily, reactivate donors whose deferral ended
CREATE EVENT ev_reactivate_donors
ON SCHEDULE EVERY 1 DAY STARTS (CURRENT_DATE + INTERVAL 1 DAY)
DO
    UPDATE donors SET status = 'ACTIVE', deferred_until = NULL
    WHERE status = 'DEFERRED' AND deferred_until <= CURDATE();

-- E3: weekly, cancel pending requests older than 30 days
CREATE EVENT ev_cancel_stale_requests
ON SCHEDULE EVERY 1 WEEK STARTS (CURRENT_DATE + INTERVAL 1 DAY)
DO
    UPDATE blood_requests SET status = 'CANCELLED'
    WHERE status = 'PENDING' AND request_date < (NOW() - INTERVAL 30 DAY);


SET GLOBAL event_scheduler = ON;