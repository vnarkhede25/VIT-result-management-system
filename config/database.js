const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { calculateSubjectResult, calculateSgpa } = require('../utils/grade');

const fallbackUsers = [
  {
    id: 1,
    name: 'System Admin',
    email: 'admin@vit.edu',
    passwordHash: bcrypt.hashSync('admin123', 10),
    role: 'admin',
    register_number: 'ADMIN-001',
  },
  {
    id: 2,
    name: 'Mathematics Faculty',
    email: 'faculty@vit.edu',
    passwordHash: bcrypt.hashSync('faculty123', 10),
    role: 'faculty',
    register_number: 'FAC-001',
  },
  {
    id: 3,
    name: 'Aarav Sharma',
    email: 'student@vit.edu',
    passwordHash: bcrypt.hashSync('student123', 10),
    role: 'student',
    register_number: '20BCE1234',
  },
];

const fallbackResults = [
  {
    id: 1,
    studentId: 3,
    studentName: 'Aarav Sharma',
    registerNumber: '20BCE1234',
    semester: 'Semester 5',
    subjectName: 'Data Structures',
    mse: 40,
    ese: 68,
    finalMarks: 59.6,
    grade: 'B',
    gradePoints: 6,
    passStatus: 'Pass',
    percentage: 59.6,
  },
  {
    id: 2,
    studentId: 3,
    studentName: 'Aarav Sharma',
    registerNumber: '20BCE1234',
    semester: 'Semester 5',
    subjectName: 'Operating Systems',
    mse: 36,
    ese: 72,
    finalMarks: 61.2,
    grade: 'B+',
    gradePoints: 7,
    passStatus: 'Pass',
    percentage: 61.2,
  },
  {
    id: 3,
    studentId: 3,
    studentName: 'Aarav Sharma',
    registerNumber: '20BCE1234',
    semester: 'Semester 5',
    subjectName: 'Database Management',
    mse: 42,
    ese: 75,
    finalMarks: 65.1,
    grade: 'B+',
    gradePoints: 7,
    passStatus: 'Pass',
    percentage: 65.1,
  },
  {
    id: 4,
    studentId: 3,
    studentName: 'Aarav Sharma',
    registerNumber: '20BCE1234',
    semester: 'Semester 5',
    subjectName: 'Computer Networks',
    mse: 38,
    ese: 70,
    finalMarks: 60.4,
    grade: 'B+',
    gradePoints: 7,
    passStatus: 'Pass',
    percentage: 60.4,
  },
];

let mysqlReady = false;
let pool;

async function initializeDatabase() {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'vit_result_db',
      port: Number(process.env.DB_PORT || 3306),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    await pool.query('SELECT 1');
    mysqlReady = true;
    console.log('MySQL connected successfully.');
  } catch (error) {
    mysqlReady = false;
    console.warn('MySQL not available, using fallback in-memory data.');
  }
}

async function findUserByEmail(email) {
  if (!mysqlReady) {
    return fallbackUsers.find((user) => user.email.toLowerCase() === String(email).toLowerCase()) || null;
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}

async function getUserById(id) {
  if (!mysqlReady) {
    return fallbackUsers.find((user) => user.id === Number(id)) || null;
  }

  const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0] || null;
}

async function getAllResults() {
  if (!mysqlReady) {
    return fallbackResults;
  }

  const [rows] = await pool.query('SELECT * FROM results ORDER BY student_name, subject_name');
  return rows;
}

async function getResultsByStudent(studentId) {
  if (!mysqlReady) {
    return fallbackResults.filter((result) => result.studentId === Number(studentId));
  }

  const [rows] = await pool.query('SELECT * FROM results WHERE student_id = ? ORDER BY subject_name', [studentId]);
  return rows;
}

async function saveResult({ studentId, studentName, registerNumber, semester, subjectName, mse, ese, updatedBy }) {
  const computed = calculateSubjectResult(mse, ese);

  const payload = {
    studentId: Number(studentId),
    studentName,
    registerNumber,
    semester,
    subjectName,
    mse: computed.mse,
    ese: computed.ese,
    finalMarks: computed.finalMarks,
    grade: computed.grade,
    gradePoints: computed.gradePoints,
    passStatus: computed.passStatus,
    percentage: computed.percentage,
    updatedBy: Number(updatedBy || 0),
  };

  if (!mysqlReady) {
    const existingIndex = fallbackResults.findIndex(
      (entry) =>
        entry.studentId === payload.studentId &&
        entry.subjectName.toLowerCase() === payload.subjectName.toLowerCase() &&
        entry.semester === payload.semester,
    );

    const newEntry = {
      id: existingIndex >= 0 ? fallbackResults[existingIndex].id : fallbackResults.length + 1,
      ...payload,
    };

    if (existingIndex >= 0) {
      fallbackResults[existingIndex] = newEntry;
    } else {
      fallbackResults.push(newEntry);
    }

    return newEntry;
  }

  const [rows] = await pool.query(
    `INSERT INTO results (student_id, student_name, register_number, semester, subject_name, mse, ese, final_marks, grade, grade_points, pass_status, percentage, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       student_name = VALUES(student_name),
       register_number = VALUES(register_number),
       semester = VALUES(semester),
       mse = VALUES(mse),
       ese = VALUES(ese),
       final_marks = VALUES(final_marks),
       grade = VALUES(grade),
       grade_points = VALUES(grade_points),
       pass_status = VALUES(pass_status),
       percentage = VALUES(percentage),
       updated_by = VALUES(updated_by)`,
    [
      payload.studentId,
      payload.studentName,
      payload.registerNumber,
      payload.semester,
      payload.subjectName,
      payload.mse,
      payload.ese,
      payload.finalMarks,
      payload.grade,
      payload.gradePoints,
      payload.passStatus,
      payload.percentage,
      payload.updatedBy,
    ],
  );

  const resultId = rows.insertId || 0;
  const [updatedRows] = await pool.query('SELECT * FROM results WHERE id = ?', [resultId || rows.affectedRows]);
  return updatedRows[0] || { ...payload };
}

async function getDashboardSummary() {
  const results = await getAllResults();

  const totalStudents = new Set(results.map((item) => item.studentId)).size;
  const totalSubjects = results.length;
  const passCount = results.filter((item) => item.passStatus === 'Pass').length;
  const failCount = results.filter((item) => item.passStatus === 'Fail').length;
  const average =
    results.length > 0 ? Number((results.reduce((sum, item) => sum + Number(item.finalMarks || 0), 0) / results.length).toFixed(2)) : 0;

  const sgpa =
    results.length > 0
      ? Number(
          (
            results.reduce((sum, item) => sum + Number(item.gradePoints || 0), 0) /
            results.length
          ).toFixed(2),
        )
      : 0;

  return {
    totalStudents,
    totalSubjects,
    passCount,
    failCount,
    average,
    sgpa,
    passRate: results.length ? Number(((passCount / results.length) * 100).toFixed(2)) : 0,
  };
}

async function getAnalytics(user) {
  const results = user?.role === 'student'
    ? await getResultsByStudent(user.id)
    : await getAllResults();

  const total = results.length || 1;
  const passCount = results.filter((item) => item.passStatus === 'Pass').length;
  const failCount = results.filter((item) => item.passStatus === 'Fail').length;
  const average = results.length
    ? Number((results.reduce((sum, item) => sum + Number(item.finalMarks || 0), 0) / total).toFixed(2))
    : 0;

  const gradeBreakdown = {
    O: results.filter((item) => item.grade === 'O').length,
    'A+': results.filter((item) => item.grade === 'A+').length,
    A: results.filter((item) => item.grade === 'A').length,
    'B+': results.filter((item) => item.grade === 'B+').length,
    B: results.filter((item) => item.grade === 'B').length,
    C: results.filter((item) => item.grade === 'C').length,
    D: results.filter((item) => item.grade === 'D').length,
    F: results.filter((item) => item.grade === 'F').length,
  };

  const maxGradeCount = Math.max(...Object.values(gradeBreakdown), 1);

  return {
    total,
    passCount,
    failCount,
    average,
    passRate: Number(((passCount / total) * 100).toFixed(2)),
    gradeBreakdown,
    maxGradeCount,
  };
}

module.exports = {
  initializeDatabase,
  findUserByEmail,
  getUserById,
  getAllResults,
  getResultsByStudent,
  saveResult,
  getDashboardSummary,
  getAnalytics,
  calculateSgpa,
  fallbackUsers,
};
