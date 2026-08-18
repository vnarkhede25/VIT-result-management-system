# VIT Result Management System

A full-stack semester result management system for VIT-style academic workflows with:

- React frontend
- Express backend
- MySQL-ready database schema
- JWT authentication
- Role-based access for admin, faculty, and student
- Student result entry and calculation
- Result analytics, filtering, export, and print support

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MySQL (with in-memory fallback for local demo use)
- Auth: JWT + bcrypt

## Project Structure

```text
vit-result-management-system/
├── .env
├── .env.example
├── package.json
├── server.js
├── config/
│   └── database.js
├── middleware/
│   └── auth.js
├── db/
│   └── schema.sql
├── frontend/
│   ├── package.json
│   ├── src/
│   └── vite.config.js
├── utils/
│   └── grade.js
└── README.md
```

## Features

- Admin, faculty, and student login
- Role-based dashboard access
- Faculty/admin result entry for subject marks
- Automatic calculation of:
  - final marks
  - grade
  - grade points
  - pass/fail status
  - percentage
  - SGPA
- Student result search and filtering
- Result analytics dashboard
- CSV export
- Print-friendly result view

## Demo Credentials

```text
Admin:    admin@vit.edu     / admin123
Faculty:  faculty@vit.edu   / faculty123
Student:  student@vit.edu   / student123
```

## Environment Variables

Create or edit the `.env` file in the project root:

```env
PORT=5000
FRONTEND_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=vit_result_db
JWT_SECRET=vit-result-system-secret-2026
```

## Run the App

### 1. Install dependencies

From the project root:

```powershell
cd "d:\WT\vit-result-management-system"
npm install
```

Then install frontend dependencies:

```powershell
cd frontend
npm install
```

### 2. Start the backend

From the project root:

```powershell
cd "d:\WT\vit-result-management-system"
npm start
```

The backend runs at:

```text
http://localhost:5000
```

### 3. Start the frontend

Open a second terminal and run:

```powershell
cd "d:\WT\vit-result-management-system\frontend"
npm run dev -- --host 0.0.0.0
```

Then open:

```text
http://localhost:5173/
```

## MySQL Setup (Optional for real persistence)

1. Open MySQL and create the database.
2. Import the schema from `db/schema.sql`.
3. Update the `.env` values for your local database credentials.

Example:

```sql
CREATE DATABASE vit_result_db;
USE vit_result_db;
```

The SQL file already contains the required schema and seed users.

## Notes

- The app uses fallback in-memory data when MySQL is unavailable, so it can still run locally without a database.
- The login API has been verified successfully against the running backend.

## Production-Like Flow

```text
User logs in -> JWT issued -> dashboard loads -> results fetched -> analytics displayed -> faculty/admin can add/update marks -> export/print available
```
