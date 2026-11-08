-- Demo data. Run AFTER schema.sql. All staff password: 123456
USE blood_bank;

INSERT INTO staff (role_id, full_name, email, password_hash) VALUES
 (1,'Admin User',   'admin@bank.test',  '$2y$10$N7RLPhKQNKt75.USs9idVu5j9WyWGP748.680MiqVi0T1dNAPa1JC'),
 (2,'Dr. Hadi Nasr','doctor@bank.test', '$2y$10$N7RLPhKQNKt75.USs9idVu5j9WyWGP748.680MiqVi0T1dNAPa1JC'),
 (3,'Joe Khoury',  'nurse@bank.test',  '$2y$10$N7RLPhKQNKt75.USs9idVu5j9WyWGP748.680MiqVi0T1dNAPa1JC'),
 (4,'Mohammad Ali',  'lab@bank.test',    '$2y$10$N7RLPhKQNKt75.USs9idVu5j9WyWGP748.680MiqVi0T1dNAPa1JC');

INSERT INTO donors (blood_type_id, full_name, national_id, gender, birth_date, phone, weight_kg) VALUES
 (2,'Ahmad Hellani','1001','M','1995-03-10','70111111',82.0),
 (4,'Ali Mazloum', '1002','F','1998-07-21','70222222',60.5),
 (1,'Ali Lakkis', '1003','M','1990-11-02','70333333',75.0),
 (6,'Patrick Jane', '1004','F','2000-01-15','70444444',58.0),
 (8,'Kasem Hamze', '1005','M','1988-05-30','70555555',90.0);

INSERT INTO patients (blood_type_id, full_name, national_id, birth_date, phone, hospital) VALUES
 (4,'Elie Aboud','2001','1975-04-04','71111111','City Hospital'),
 (2,'Hosam Jaafar','2002','1982-09-09','71222222','Central Clinic');

-- Sessions: trigger creates the blood units (ids 1,2,3)
INSERT INTO donation_sessions (donor_id, staff_id, session_date, hemoglobin) VALUES
 (1, 3, NOW() - INTERVAL 10 DAY, 14.2),
 (2, 3, NOW() - INTERVAL 8 DAY,  13.1),
 (3, 3, NOW() - INTERVAL 5 DAY,  15.0);

-- Unit 1 and 2: all negative -> AVAILABLE (trigger). Unit 3: HIV positive -> DISCARDED (trigger)
INSERT INTO test_results (unit_id, staff_id, test_name, result) VALUES
 (1,4,'HIV','NEGATIVE'),(1,4,'HBV','NEGATIVE'),(1,4,'HCV','NEGATIVE'),(1,4,'SYPHILIS','NEGATIVE'),
 (2,4,'HIV','NEGATIVE'),(2,4,'HBV','NEGATIVE'),(2,4,'HCV','NEGATIVE'),(2,4,'SYPHILIS','NEGATIVE'),
 (3,4,'HIV','POSITIVE'),(3,4,'HBV','NEGATIVE');

INSERT INTO blood_requests (patient_id, staff_id, units_needed, urgency) VALUES (1, 2, 2, 'URGENT');