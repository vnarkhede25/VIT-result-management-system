require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const {
  initializeDatabase,
  findUserByEmail,
  getUserById,
  getAllResults,
  getResultsByStudent,
  saveResult,
  getDashboardSummary,
  getAnalytics,
  fallbackUsers,
} = require('./config/database');
const { signToken, requireAuth, requireRoles } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

function validateResultPayload(payload) {
  const errors = [];

  if (!payload.studentId || Number(payload.studentId) <= 0) {
    errors.push('Student ID is required.');
  }

  if (!payload.studentName || String(payload.studentName).trim().length < 2) {
    errors.push('Student name is required.');
  }

  if (!payload.registerNumber || String(payload.registerNumber).trim().length < 3) {
    errors.push('Register number is required.');
  }

  if (!payload.semester || String(payload.semester).trim().length < 3) {
    errors.push('Semester is required.');
  }

  if (!payload.subjectName || String(payload.subjectName).trim().length < 3) {
    errors.push('Subject name is required.');
  }

  const mse = Number(payload.mse);
  const ese = Number(payload.ese);

  if (Number.isNaN(mse) || mse < 0 || mse > 100) {
    errors.push('MSE marks must be between 0 and 100.');
  }

  if (Number.isNaN(ese) || ese < 0 || ese > 100) {
    errors.push('ESE marks must be between 0 and 100.');
  }

  return errors;
}

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

initializeDatabase().catch((error) => {
  console.error('Database initialization error:', error);
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'VIT Result Management System API is running.' });
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await findUserByEmail(email);

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash || user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        registerNumber: user.register_number || user.registerNumber,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Login failed.' });
  }
});

app.get('/api/profile', requireAuth, async (req, res) => {
  const user = await getUserById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    registerNumber: user.register_number || user.registerNumber,
  });
});

app.get('/api/dashboard', requireAuth, requireRoles('admin', 'faculty', 'student'), async (req, res) => {
  const summary = await getDashboardSummary();
  res.json(summary);
});

app.get('/api/analytics', requireAuth, requireRoles('admin', 'faculty', 'student'), async (req, res) => {
  const analytics = await getAnalytics(req.user);
  res.json(analytics);
});

app.get('/api/results', requireAuth, requireRoles('admin', 'faculty', 'student'), async (req, res) => {
  const { studentId } = req.query;

  if (studentId) {
    const results = await getResultsByStudent(studentId);
    return res.json(results);
  }

  const results = await getAllResults();
  return res.json(results);
});

app.post('/api/results', requireAuth, requireRoles('faculty', 'admin'), async (req, res) => {
  try {
    const { studentId, studentName, registerNumber, semester, subjectName, mse, ese } = req.body;
    const validationErrors = validateResultPayload(req.body);

    if (validationErrors.length > 0) {
      return res.status(400).json({ message: validationErrors[0] });
    }

    const allResults = await getAllResults();
    const duplicate = allResults.find(
      (item) =>
        Number(item.studentId) === Number(studentId) &&
        String(item.subjectName).toLowerCase() === String(subjectName).trim().toLowerCase() &&
        String(item.semester).toLowerCase() === String(semester).trim().toLowerCase(),
    );

    if (duplicate) {
      return res.status(409).json({ message: 'This subject result already exists for the selected student and semester.' });
    }

    const result = await saveResult({
      studentId,
      studentName: String(studentName).trim(),
      registerNumber: String(registerNumber).trim(),
      semester: String(semester).trim(),
      subjectName: String(subjectName).trim(),
      mse,
      ese,
      updatedBy: req.user.id,
    });

    return res.status(201).json({ message: 'Result saved successfully.', result });
  } catch (error) {
    console.error('Save result error:', error);
    return res.status(500).json({ message: 'Could not save result.' });
  }
});

app.get('/api/students', requireAuth, requireRoles('admin', 'faculty'), async (req, res) => {
  const userList = fallbackUsers.map(({ id, name, email, role, register_number }) => ({
    id,
    name,
    email,
    role,
    registerNumber: register_number,
  }));

  res.json(userList);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
