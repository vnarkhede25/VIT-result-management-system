import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, Link } from 'react-router-dom';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';
const subjectList = ['Data Structures', 'Operating Systems', 'Database Management', 'Computer Networks'];
const gradeOrder = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];

function getStoredUser() {
  const raw = localStorage.getItem('vit_user');
  return raw ? JSON.parse(raw) : null;
}

function getStoredToken() {
  return localStorage.getItem('vit_token');
}

function setSession(user, token) {
  localStorage.setItem('vit_user', JSON.stringify(user));
  localStorage.setItem('vit_token', token);
}

function clearSession() {
  localStorage.removeItem('vit_user');
  localStorage.removeItem('vit_token');
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<ProtectedRoute />} />
      </Routes>
    </BrowserRouter>
  );
}

function HomePage() {
  return (
    <div className="landing-shell">
      <nav className="navbar">
        <div className="logo">VIT Result Portal</div>
        <div className="nav-actions">
          <Link className="btn secondary" to="/login">Login</Link>
        </div>
      </nav>

      <header className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">Secure Academic Management</span>
          <h1>Semester Result Management System</h1>
          <p>
            Manage student academic performance with secure login, automated grading,
            result analysis, and role-based access for admin, faculty, and students.
          </p>
          <div className="hero-actions">
            <Link className="btn primary" to="/login">Access Portal</Link>
          </div>
        </div>
        <div className="hero-card">
          <h3>System Highlights</h3>
          <ul>
            <li>Faculty can enter and update MSE and ESE marks</li>
            <li>Automatic final marks, grade, percentage, SGPA, and pass/fail</li>
            <li>Result analytics and role-based dashboards</li>
            <li>Search, filter, print, and CSV export</li>
          </ul>
        </div>
      </header>
    </div>
  );
}

function LoginPage() {
  const [form, setForm] = useState({ email: 'admin@vit.edu', password: 'admin123' });
  const [error, setError] = useState('');

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      const response = await axios.post(`${API_URL}/auth/login`, form);
      const { token, user } = response.data;
      setSession(user, token);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-box">
        <h2>VIT Login</h2>
        <p>Sign in to continue to the result portal</p>
        <form onSubmit={handleSubmit} className="auth-form">
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>
          <label>
            Password
            <input type="password" name="password" value={form.password} onChange={handleChange} />
          </label>
          {error && <div className="error-box">{error}</div>}
          <button type="submit" className="btn primary full">Login</button>
        </form>

        <div className="demo-users">
          <h4>Demo Accounts</h4>
          <div className="demo-grid">
            <div><strong>Admin:</strong> admin@vit.edu / admin123</div>
            <div><strong>Faculty:</strong> faculty@vit.edu / faculty123</div>
            <div><strong>Student:</strong> student@vit.edu / student123</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute() {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;

  return <Dashboard user={user} />;
}

function Dashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [results, setResults] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [statusMessage, setStatusMessage] = useState('');
  const [form, setForm] = useState({
    studentId: '',
    studentName: '',
    registerNumber: '',
    semester: 'Semester 5',
    subjectName: subjectList[0],
    mse: 0,
    ese: 0,
  });

  useEffect(() => {
    const token = getStoredToken();

    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [dashboardRes, resultsRes, analyticsRes] = await Promise.all([
          axios.get(`${API_URL}/dashboard`, { headers }),
          axios.get(`${API_URL}/results`, { headers }),
          axios.get(`${API_URL}/analytics`, { headers }),
        ]);

        setSummary(dashboardRes.data);
        setResults(resultsRes.data);
        setAnalytics(analyticsRes.data);
      } catch (error) {
        console.error('Dashboard data fetch failed', error);
      }
    };

    fetchData();
  }, []);

  const userResults = useMemo(() => {
    if (user.role !== 'student') return results;
    return results.filter(
      (item) =>
        Number(item.studentId) === Number(user.id) ||
        String(item.registerNumber).toLowerCase() === String(user.registerNumber || '').toLowerCase(),
    );
  }, [results, user]);

  const filteredResults = useMemo(() => {
    const dataset = user.role === 'student' ? userResults : results;

    return dataset.filter((item) => {
      const matchesSearch =
        item.studentName?.toLowerCase().includes(search.toLowerCase()) ||
        item.registerNumber?.toLowerCase().includes(search.toLowerCase()) ||
        item.subjectName?.toLowerCase().includes(search.toLowerCase());

      const matchesFilter = filter === 'all' ? true : item.passStatus === filter;
      return matchesSearch && matchesFilter;
    });
  }, [results, search, filter, user.role, userResults]);

  const handleLogout = () => {
    clearSession();
    window.location.href = '/login';
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
  };

  const handleSaveResult = async (event) => {
    event.preventDefault();
    const token = getStoredToken();

    try {
      const payload = {
        ...form,
        studentId: Number(form.studentId),
        mse: Number(form.mse),
        ese: Number(form.ese),
      };

      const response = await axios.post(`${API_URL}/results`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setStatusMessage(response.data.message);
      const resultsResponse = await axios.get(`${API_URL}/results`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const analyticsResponse = await axios.get(`${API_URL}/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setResults(resultsResponse.data);
      setAnalytics(analyticsResponse.data);
      setForm({
        studentId: '',
        studentName: '',
        registerNumber: '',
        semester: 'Semester 5',
        subjectName: subjectList[0],
        mse: 0,
        ese: 0,
      });
    } catch (error) {
      setStatusMessage(error.response?.data?.message || 'Could not save result.');
    }
  };

  const handleDownload = () => {
    const printable = filteredResults.map((row) => ({
      Student: row.studentName,
      Register: row.registerNumber,
      Subject: row.subjectName,
      MSE: row.mse,
      ESE: row.ese,
      Final: row.finalMarks,
      Grade: row.grade,
      Status: row.passStatus,
    }));

    const csv = [
      ['Student', 'Register', 'Subject', 'MSE', 'ESE', 'Final', 'Grade', 'Status'],
      ...printable.map((row) => [
        row.Student,
        row.Register,
        row.Subject,
        row.MSE,
        row.ESE,
        row.Final,
        row.Grade,
        row.Status,
      ]),
    ]
      .map((line) => line.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vit-result-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="brand">VIT Portal</div>
        <div className="profile-box">
          <strong>{user.name}</strong>
          <span>{user.role}</span>
        </div>
        <nav className="sidebar-nav">
          <button className="nav-btn active">Overview</button>
          <button className="nav-btn" onClick={handleDownload}>Download CSV</button>
          <button className="nav-btn" onClick={handlePrint}>Print</button>
          <button className="nav-btn" onClick={handleLogout}>Logout</button>
        </nav>
      </aside>

      <main className="content-area">
        <header className="topbar">
          <h2>
            {user.role === 'student' ? 'Student Result Dashboard' : 'Result Management Dashboard'}
          </h2>
          <div className="status-badge">{user.role.toUpperCase()}</div>
        </header>

        <section className="stats-grid">
          <div className="stat-card">
            <span>{user.role === 'student' ? 'My Subjects' : 'Total Students'}</span>
            <strong>{summary?.totalStudents ?? filteredResults.length}</strong>
          </div>
          <div className="stat-card">
            <span>Average Marks</span>
            <strong>{summary?.average ?? analytics?.average ?? 0}%</strong>
          </div>
          <div className="stat-card">
            <span>Pass Rate</span>
            <strong>{summary?.passRate ?? analytics?.passRate ?? 0}%</strong>
          </div>
          <div className="stat-card">
            <span>SGPA</span>
            <strong>{summary?.sgpa ?? 0}</strong>
          </div>
        </section>

        {analytics && (
          <section className="panel analytics-panel">
            <h3>Result Analytics</h3>
            <div className="analytics-grid">
              <div className="mini-card">
                <span>Total Records</span>
                <strong>{analytics.total}</strong>
              </div>
              <div className="mini-card success">
                <span>Passed</span>
                <strong>{analytics.passCount}</strong>
              </div>
              <div className="mini-card danger">
                <span>Failed</span>
                <strong>{analytics.failCount}</strong>
              </div>
            </div>

            <div className="chart-block">
              {gradeOrder.map((grade) => {
                const value = analytics.gradeBreakdown?.[grade] ?? 0;
                const width = (value / analytics.maxGradeCount) * 100;
                return (
                  <div className="bar-row" key={grade}>
                    <span className="grade-label">{grade}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${width}%` }} />
                    </div>
                    <strong>{value}</strong>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(user.role === 'faculty' || user.role === 'admin') && (
          <section className="panel">
            <h3>Enter Subject Marks</h3>
            {statusMessage && <div className="info-box">{statusMessage}</div>}
            <form className="result-form" onSubmit={handleSaveResult}>
              <div className="form-grid">
                <label>
                  Student ID
                  <input name="studentId" value={form.studentId} onChange={handleFormChange} />
                </label>
                <label>
                  Student Name
                  <input name="studentName" value={form.studentName} onChange={handleFormChange} />
                </label>
                <label>
                  Register Number
                  <input name="registerNumber" value={form.registerNumber} onChange={handleFormChange} />
                </label>
                <label>
                  Semester
                  <input name="semester" value={form.semester} onChange={handleFormChange} />
                </label>
                <label>
                  Subject
                  <select name="subjectName" value={form.subjectName} onChange={handleFormChange}>
                    {subjectList.map((subject) => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </label>
                <label>
                  MSE Marks
                  <input name="mse" type="number" min="0" max="100" value={form.mse} onChange={handleFormChange} />
                </label>
                <label>
                  ESE Marks
                  <input name="ese" type="number" min="0" max="100" value={form.ese} onChange={handleFormChange} />
                </label>
              </div>
              <button className="btn primary" type="submit">Save Result</button>
            </form>
          </section>
        )}

        <section className="panel">
          <div className="table-header">
            <h3>{user.role === 'student' ? 'My Academic Results' : 'Student Results'}</h3>
            <div className="toolbar">
              <input
                type="text"
                placeholder="Search student or subject"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All</option>
                <option value="Pass">Pass</option>
                <option value="Fail">Fail</option>
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Register No</th>
                  <th>Subject</th>
                  <th>MSE</th>
                  <th>ESE</th>
                  <th>Final</th>
                  <th>Grade</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((row) => (
                  <tr key={`${row.studentId}-${row.subjectName}-${row.semester}`}>
                    <td>{row.studentName}</td>
                    <td>{row.registerNumber}</td>
                    <td>{row.subjectName}</td>
                    <td>{row.mse}</td>
                    <td>{row.ese}</td>
                    <td>{row.finalMarks}</td>
                    <td>{row.grade}</td>
                    <td>
                      <span className={row.passStatus === 'Pass' ? 'badge success' : 'badge danger'}>
                        {row.passStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
