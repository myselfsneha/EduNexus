# 🎓 EDUNEXUS
### A smarter way to coordinate campus operations.
**One campus. Connected workflows. Better academic continuity.**

EduNexus is a full-stack campus coordination platform designed to bring academic administration, student services, and institutional operations together in one connected workspace.

Beyond conventional student management, EduNexus introduces the **Campus Impact Engine** — a dedicated workflow for managing faculty unavailability, analyzing timetable disruptions, and supporting informed administrative decisions.

**[Live Application](https://edu-nexus-lilac.vercel.app/) · [Backend API](https://edunexus-backend-ps02.onrender.com) · [GitHub Repository](https://github.com/myselfsneha/EduNexus)**

---

## ✦ The idea behind EduNexus

Campus administration involves several interconnected activities — student records, attendance, fees, courses, faculty, and academic scheduling.

When these operations are managed independently, maintaining consistency and academic continuity becomes challenging.

EduNexus brings these workflows into one platform, connecting administrative operations with student-facing services.

Its focus goes beyond storing institutional records: it aims to make everyday campus coordination more organized, accessible, and manageable.

## 🏛️ Explore the platform

EduNexus brings together essential academic and administrative workflows.

| Area | What it covers |
|---|---|
| 🔐 Authentication | Registration, login, JWT authentication, and role-based access. |
| 🎓 Student Management | Student records, profiles, and administrative operations. |
| 📋 Attendance | Attendance recording, retrieval, and progress tracking. |
| 💳 Fee Management | Fee records and payment-status tracking. |
| 📚 Course Management | Academic course administration. |
| 👩‍🏫 Faculty Management | Faculty records and administration. |
| 📅 Timetable Management | Academic schedules and timetable coordination. |
| 📊 Dashboards | Administrative and student dashboards with interactive analytics. |
| ⚙️ Campus Impact Engine | Faculty unavailability requests, timetable impact analysis, and administrative decisions. |

## ⚙️ Beyond conventional campus management

### Introducing the Campus Impact Engine

Faculty unavailability can disrupt academic schedules, affect multiple classes, and create additional administrative work.

The Campus Impact Engine addresses this problem through a structured workflow that helps administrators understand timetable disruptions and evaluate alternative arrangements.

**What it supports**

- One-time and recurring faculty unavailability requests.
- Identification and review of affected timetable entries.
- Alternative scheduling suggestions based on available faculty, classrooms, and time slots.
- Administrative approval and rejection workflows.
- One-time timetable overrides without unintentionally changing recurring schedules.
- Recurring timetable updates when recurring requests are approved.
- Tracking of unresolved scheduling conflicts.

### How it works

1. **Submit:** An administrator creates a faculty unavailability request.
2. **Analyze:** The system identifies the affected timetable entries.
3. **Evaluate:** The engine evaluates alternative scheduling possibilities.
4. **Review:** The administrator reviews the available suggestions.
5. **Decide:** The request is approved or rejected.
6. **Apply:** Approved one-time changes become timetable overrides, while approved recurring changes update the regular timetable.

The distinction between one-time disruptions and recurring changes helps preserve the original timetable when only a temporary adjustment is required.

## 🎨 The application experience

EduNexus provides separate administrative and student-facing experiences, with dashboards and interfaces designed around their respective workflows.

**A closer look at EduNexus**

| Administrative Dashboard | Student Dashboard |
|---|---|
| Screenshot to be added | Screenshot to be added |
| **Timetable Management** | **Campus Impact Engine** |
| Screenshot to be added | Screenshot to be added |

*Replace these placeholders with genuine application screenshots before publishing this section.*

## 🧰 Technology behind the platform

EduNexus combines a modern React frontend with a Node.js backend and PostgreSQL database.

### Frontend
React 19 · Vite · React Router · Tailwind CSS 4 · Axios · Recharts

### Backend & Data
Node.js · Express.js · PostgreSQL · Supabase · node-postgres (`pg`)

### Authentication & Security
JWT · bcryptjs · Role-Based Access Control

### Deployment
Vercel · Render · Supabase

## 🏗️ Architecture at a glance

EduNexus follows a frontend–backend architecture with PostgreSQL as its persistent data layer.

```text
                 EDUNEXUS
                     |
          +----------+----------+
          |                     |
     FRONTEND                BACKEND
   React + Vite          Node + Express
          |                     |
          +------ REST APIs ----+
                                |
                         SUPABASE
                         PostgreSQL
```

### Repository structure

```text
EduNexus/
│
├── frontend/
│   └── EduNexus/
│       └── src/
│           ├── components/
│           ├── pages/
│           ├── context/
│           └── ...
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── scripts/
│
├── docs/
├── EduNexus.png
└── README.md
```

### How the pieces fit together

- **Frontend:** Provides role-specific interfaces, dashboards, navigation, and API communication.
- **Backend:** Handles authentication, authorization, application logic, and database operations.
- **Database:** Supabase PostgreSQL stores application records, academic information, timetable data, and Campus Impact workflows.

## 🔐 Authentication & security

Security-related implementation includes:

- Password hashing with bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Protected frontend routes and backend endpoints.
- Environment-based configuration for sensitive credentials.
- PostgreSQL connection certificate validation.
- CORS origin allowlisting.
- Backend request-payload size limits.

Additional production hardening — including rate limiting, security headers, stronger session revocation, and institution-level data isolation — remains part of the future roadmap.

## 💻 Getting started

Explore EduNexus locally using the following setup.

### Prerequisites

- Node.js and npm
- Supabase PostgreSQL database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/myselfsneha/EduNexus.git
cd EduNexus
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
DATABASE_URL=your_supabase_postgresql_connection_url
JWT_SECRET=your_secure_jwt_secret
CORS_ORIGINS=http://localhost:5173
```

Use your own database connection details and a strong, private JWT secret. Never commit environment files or credentials.

Start the backend using the configured start script in `backend/package.json`.

### 3. Configure the frontend

```bash
cd ../frontend/EduNexus
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000
```

Start the development server:

```bash
npm run dev
```

### 4. Production build

```bash
npm run build
```

The production frontend build is generated in `dist/`.

## 🚀 Deployment

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |

The frontend uses `VITE_API_URL` to identify the backend API. The backend uses environment-based configuration for database connectivity, authentication, and allowed origins.

## 🗄️ Database migration & backup utilities

The backend includes supporting database utilities:

- `migrateToSupabase.js` — legacy MySQL-to-PostgreSQL migration utility, including read-only verification mode.
- `backupDatabase.js` — legacy Aiven MySQL backup utility.
- `backupSupabase.js` — PostgreSQL logical JSON backup with validation and SHA-256 checksum generation.

These are operational utilities rather than features exposed through the application interface. Backup files are stored locally and excluded from version control.

## 🛣️ Project evolution & roadmap

EduNexus is being developed as an evolving campus coordination platform.

Potential areas for further development include:

- Multi-institution architecture and tenant-level data isolation.
- Institution-specific roles and administration.
- Audit trails for important administrative actions.
- Automated backup and recovery workflows.
- Improved monitoring and operational reliability.
- Additional institutional communication and reporting capabilities.

## 👥 The people behind EduNexus

**Project Team — Bug Busters**

- Sneha Singh
- Tirthi Jhamar
- Oshi Kanungo
- Shivani Parmar
- Khushi Rathod

**Institution:** School of Computer Science and Information Technology (SCSIT), Devi Ahilya Vishwavidyalaya (DAVV), Indore.

## 💎 More than a student management system.

EduNexus connects everyday academic operations with structured campus coordination.

Its focus is on practical administrative workflows, explainable scheduling decisions, and better academic continuity — bringing multiple institutional processes into one connected platform.

**[Visit EduNexus](https://edu-nexus-lilac.vercel.app/) · [Explore the Source Code](https://github.com/myselfsneha/EduNexus)**

---

**License:** Educational project. Licensing terms can be defined separately before commercial distribution.
