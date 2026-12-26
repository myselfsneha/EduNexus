# EduNexus — Campus Coordination & Academic Continuity Platform

EduNexus is a full-stack campus coordination platform designed to simplify academic administration and improve continuity across everyday institutional operations.

Beyond conventional student management, EduNexus introduces the **Campus Impact Engine** — a workflow for handling faculty unavailability and timetable disruptions through structured requests, impact analysis, and administrative decisions.

**Live application:** https://edu-nexus-lilac.vercel.app/
**Backend API:** https://edunexus-backend-ps02.onrender.com
**GitHub repository:** https://github.com/myselfsneha/EduNexus

---

## Key Capabilities

### Campus Impact Engine
- Submit one-time or recurring faculty unavailability requests.
- Review affected timetable entries.
- Generate alternative scheduling suggestions based on available faculty, classrooms, and time slots.
- Approve or reject administrative requests.
- Apply one-time timetable overrides without changing the recurring timetable.
- Update recurring timetable arrangements when a recurring request is approved.
- Track unresolved scheduling conflicts.

### Authentication & Access Control
- User registration and login.
- JWT-based authentication.
- Role-based access control.
- Protected frontend routes and backend endpoints.
- Password hashing with bcrypt.

### Student Management
- Student records and profile management.
- Student dashboard.
- Administrative student record operations.

### Attendance Management
- Attendance recording and retrieval.
- Attendance statistics and progress tracking.
- Administrative attendance management.

### Fee Management
- Fee records and payment status tracking.
- Fee information for administrative and student workflows.

### Course & Faculty Management
- Course administration.
- Faculty records and management.
- Timetable management.

### Dashboard & Interface
- Administrative and student dashboards.
- Dashboard analytics and interactive charts.
- Responsive interface.
- Dark mode support.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, React Router |
| Styling | Tailwind CSS |
| API communication | Axios |
| Backend | Node.js, Express.js |
| Database | Supabase PostgreSQL |
| Authentication | JWT, bcryptjs |
| Data access | node-postgres (`pg`) |
| Charts | Recharts |
| Deployment | Vercel, Render |

---

## Architecture

EduNexus follows a frontend–backend architecture.

```text
EduNexus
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
└── README.md
```

**Frontend:** Provides role-specific interfaces and communicates with the backend through REST APIs.

**Backend:** Handles authentication, authorization, application logic, and database operations.

**Database:** Supabase PostgreSQL stores application records, timetable information, and Campus Impact workflows.

---

## Campus Impact Engine — How It Works

1. An administrator submits a faculty unavailability request.
2. The system identifies the relevant timetable impact.
3. The engine evaluates alternative scheduling possibilities.
4. The administrator reviews the suggestions and decides whether to approve or reject the request.
5. Approved one-time changes are stored as timetable overrides; recurring changes update the regular timetable.

The system distinguishes between one-time disruptions and recurring schedule changes to avoid unintentionally altering regular timetable arrangements.

---

## Local Development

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

Navigate to the backend directory:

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

Use your own database connection details and a strong, private JWT secret. Never commit `.env` files or credentials.

Start the backend using the start script configured in `backend/package.json`.

### 3. Configure the frontend

Navigate to the frontend application:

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

The production frontend build is generated in the `dist/` directory.

---

## Deployment

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |

The frontend uses `VITE_API_URL` to identify the backend API. The backend uses environment-based configuration for database connectivity, authentication, and allowed origins.

---

## Database Migration & Backup Utilities

The backend includes supporting scripts for database operations:

- `migrateToSupabase.js` — legacy MySQL-to-PostgreSQL migration utility, including read-only verification mode.
- `backupDatabase.js` — legacy Aiven MySQL backup utility.
- `backupSupabase.js` — PostgreSQL logical JSON backup with validation and SHA-256 checksum generation.

These are operational utilities, not features exposed through the application interface. Backup files are stored locally and excluded from version control.

---

## Security Considerations

- Passwords are hashed before storage.
- JWTs are used for authenticated requests.
- Administrative endpoints enforce role-based authorization.
- Database credentials are supplied through environment variables.
- PostgreSQL connections validate their CA certificate.
- CORS is configured with an origin allowlist.
- Request payload size is limited on the backend.

Additional production hardening, including rate limiting, security headers, stronger session revocation, and institution-level data isolation, remains part of the future roadmap.

---

## Team

**Project Team**

- Sneha Singh
- Tirthi Jhamar
- Oshi Kanungo
- Shivani Parmar
- Khushi Rathod

**Institution:** School of Computer Science and Information Technology (SCSIT), DAVV, Indore.

---

## Future Roadmap

- Multi-institution architecture and tenant-level data isolation.
- Institution-specific roles and administration.
- Audit trails for important administrative actions.
- Automated backup and recovery workflows.
- Improved monitoring and operational reliability.
- Additional institutional communication and reporting capabilities.

---

## Project Purpose

EduNexus was developed as an academic full-stack project and is being evolved into a portfolio-ready campus coordination platform. Its focus is on practical administrative workflows, explainable scheduling decisions, and maintainable application architecture.

**License:** Educational project. Licensing terms can be defined separately before commercial distribution.
