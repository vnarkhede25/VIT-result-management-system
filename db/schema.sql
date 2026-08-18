CREATE DATABASE IF NOT EXISTS vit_result_db;
USE vit_result_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'faculty', 'student') NOT NULL,
  register_number VARCHAR(50) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  student_name VARCHAR(120) NOT NULL,
  register_number VARCHAR(50) NOT NULL,
  semester VARCHAR(50) NOT NULL,
  subject_name VARCHAR(120) NOT NULL,
  mse DECIMAL(5,2) NOT NULL,
  ese DECIMAL(5,2) NOT NULL,
  final_marks DECIMAL(5,2) NOT NULL,
  grade VARCHAR(5) NOT NULL,
  grade_points DECIMAL(4,2) NOT NULL,
  pass_status VARCHAR(10) NOT NULL,
  percentage DECIMAL(5,2) NOT NULL,
  updated_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_student_subject_semester (student_id, subject_name, semester)
);

INSERT INTO users (name, email, password_hash, role, register_number)
VALUES
  ('System Admin', 'admin@vit.edu', '$2a$10$8FQ1vFHfRkElScJWB4PqAupG7c6mVF7ZcHtzbo7o7I9Jr4QYJwJXq', 'admin', 'ADMIN-001'),
  ('Mathematics Faculty', 'faculty@vit.edu', '$2a$10$R6z1IZ7IXQfLEfZ9m7,JEO4YabPWy8O0YbWD1XhH0j0t2M9p7x7Y2', 'faculty', 'FAC-001'),
  ('Aarav Sharma', 'student@vit.edu', '$2a$10$zlJgP0jB2rwq5Qv7cWnP/O1W8Q2tl2FrH7ws5y9xTbbkmy8HSx2WO', 'student', '20BCE1234')
ON DUPLICATE KEY UPDATE email = email;
