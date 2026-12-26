 <div align="center">

# 🎓 EDUNEXUS

### `Campus Coordination & Academic Continuity Platform`

**One campus. Connected workflows. Better academic continuity.**

[![Live Application](https://img.shields.io/badge/LIVE_APPLICATION-Visit-00C853?style=for-the-badge&logo=vercel&logoColor=white)](https://edu-nexus-lilac.vercel.app/)
[![Backend API](https://img.shields.io/badge/BACKEND_API-Render-8B5CF6?style=for-the-badge&logo=render&logoColor=white)](https://edunexus-backend-ps02.onrender.com/)
[![Repository](https://img.shields.io/badge/GITHUB-SOURCE_CODE-181717?style=for-the-badge&logo=github)](https://github.com/myselfsneha/EduNexus)

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=500&size=18&duration=3000&pause=1000&color=00E5A8&center=true&vCenter=true&width=650&lines=Connecting+campus+operations...;Making+academic+coordination+smarter...;Building+better+academic+continuity." alt="EduNexus typing animation" />

<br/>

`React` · `Node.js` · `Express` · `PostgreSQL` · `Supabase`

</div>

---

## `01 / SYSTEM_OVERVIEW`

### So, what exactly is EduNexus?

EduNexus is a full-stack campus coordination platform designed to connect academic administration, student services, and institutional operations in one workspace.

Traditional campus management systems often treat student records, attendance, fees, faculty, courses, and scheduling as separate operations.

EduNexus brings these workflows together.

But there's more to it than managing records.

Its signature feature, the **Campus Impact Engine**, introduces a structured approach to handling faculty unavailability, analyzing timetable disruptions, evaluating alternative arrangements, and supporting administrative decisions.

> Not just another student management dashboard. A connected system built around how campus operations actually interact.

### `SYSTEM CAPABILITIES`

| Module | Functionality |
|---|---|
| 🔐 Authentication | Registration, login, JWT authentication and role-based access |
| 🎓 Students | Student profiles, records and administration |
| 📋 Attendance | Attendance recording and tracking |
| 💳 Fees | Fee records and payment-status management |
| 📚 Courses | Academic course administration |
| 👩‍🏫 Faculty | Faculty records and management |
| 📅 Timetable | Academic scheduling and timetable coordination |
| 📊 Dashboards | Role-specific dashboards and interactive analytics |
| ⚙️ Campus Impact Engine | Faculty unavailability, timetable impact analysis and administrative decisions |

---

## `02 / SIGNATURE_MODULE`

# ⚙️ Campus Impact Engine

### When a faculty member becomes unavailable, what happens to the timetable?

A faculty absence can affect multiple classes, schedules, and academic activities.

Handling these disruptions manually can create unnecessary administrative work and scheduling inconsistencies.

The Campus Impact Engine is designed to make this process more structured and explainable.

### What makes it different?

- **Flexible requests:** Supports one-time and recurring faculty unavailability.
- **Impact identification:** Finds timetable entries affected by a request.
- **Alternative suggestions:** Evaluates possible arrangements using available faculty, classrooms, and time slots.
- **Administrative control:** Provides approval and rejection workflows.
- **Temporary overrides:** One-time changes do not unintentionally modify recurring schedules.
- **Recurring updates:** Approved recurring requests update the regular timetable.
- **Conflict awareness:** Tracks unresolved scheduling conflicts.

### `HOW THE ENGINE WORKS`

```text
       FACULTY UNAVAILABILITY
                  |
                  v
          SUBMIT REQUEST
                  |
                  v
       ANALYZE TIMETABLE IMPACT
                  |
                  v
       EVALUATE ALTERNATIVES
                  |
                  v
        ADMINISTRATIVE REVIEW
                  |
             +----+----+
             |         |
          APPROVE    REJECT
             |
             v
       APPLY SCHEDULE CHANGES
             |
       +-----+------+
       |            |
    ONE-TIME     RECURRING
       |            |
    OVERRIDE    TIMETABLE
                 UPDATE
```

### One-time vs. recurring changes

| Request type | Result |
|---|---|
| One-time unavailability | Applies a temporary timetable override |
| Recurring unavailability | Updates the regular timetable when approved |

This distinction helps preserve recurring academic schedules when the disruption is only temporary.

---

## `03 / APPLICATION_INTERFACE`

### Different roles. Different workflows. One connected platform.

EduNexus provides separate administrative and student-facing experiences, with dashboards and interfaces designed around their respective responsibilities.

**Explore the live application:** [edu-nexus-lilac.vercel.app](https://edu-nexus-lilac.vercel.app/)

<!-- Add genuine application screenshots here. Suggested files:
     docs/screenshots/admin-dashboard.png
     docs/screenshots/student-dashboard.png
     docs/screenshots/timetable.png
     docs/screenshots/campus-impact-engine.png
-->

| Interface | Purpose |
|---|---|
| Administration | Manage campus records, operations and coordination |
| Student workspace | Access student-facing academic information |
| Timetable management | Coordinate academic schedules |
| Campus Impact Engine | Review scheduling disruptions and decisions |

---

## `04 / TECH_STACK`

### The technology behind the system

EduNexus combines a modern React frontend with a Node.js backend and PostgreSQL database.

#### Frontend
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-CA4245?style=flat-square&logo=reactrouter&logoColor=white)
![Axios](https://img.shields.io/badge/Axios-671DDF?style=flat-square&logo=axios&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-22B5BF?style=flat-square)

#### Backend
![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

#### Authentication & Security
![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![bcrypt](https://img.shields.io/badge/bcryptjs-555555?style=flat-square)

#### Deployment
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=black)

---

## `05 / SYSTEM_ARCHITECTURE`

### How the pieces connect

```text
                     EDUNEXUS
                         |
             +-----------+-----------+
             |                       |
          FRONTEND                 BACKEND
          React 19                Node.js
           Vite                  Express.js
             |                       |
             |      REST APIs        |
             +-----------+-----------+
                         |
                         v
                   SUPABASE
                   PostgreSQL
                         |
             +-----------+-----------+
             |           |           |
          STUDENTS    ACADEMICS   IMPACT ENGINE
          RECORDS     SCHEDULES   WORKFLOWS
```

### Repository structure

```text
EduNexus/
│
├── frontend/
│   └── EduNexus/
│       ├── public/
│       ├── src/
│       │   ├── components/
│       │   ├── pages/
│       │   ├── context/
│       │   └── ...
│       ├── package.json
│       └── vite.config.js
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── scripts/
│   └── package.json
│
├── docs/
├── EduNexus.png
└── README.md
```

### Architecture responsibilities

| Layer | Responsibility |
|---|---|
| Frontend | User interfaces, routing, dashboards and API communication |
| Backend | Authentication, authorization, application logic and API endpoints |
| Database | Persistent academic, administrative and scheduling records |
| Impact Engine | Timetable disruption analysis and decision workflows |

---

## `06 / SECURITY`

### Built with security-conscious implementation

- Password hashing using `bcryptjs`.
- JWT-based authentication.
- Role-based access control.
- Protected frontend routes and backend endpoints.
- Environment-based configuration for sensitive credentials.
- PostgreSQL connection certificate validation.
- CORS origin allowlisting.
- Backend request-payload size limits.

**Still on the roadmap:** rate limiting, security headers, stronger session revocation, and institution-level data isolation.

---

## `07 / LOCAL_SETUP`

### Want to run EduNexus locally?

Let's get it running.

#### Prerequisites

- Node.js and npm
- Git
- Supabase PostgreSQL database

### Step 01 — Clone the repository

```bash
git clone https://github.com/myselfsneha/EduNexus.git
cd EduNexus
```

### Step 02 — Set up the backend

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
PORT=5000
DATABASE_URL=your_supabase_postgresql_connection_url
JWT_SECRET=your_secure_jwt_secret
CORS_ORIGINS=http://localhost:5173
```

Use your own database credentials and a strong private JWT secret. Never commit `.env` files.

Start the backend using the configured start script in `backend/package.json`.

### Step 03 — Set up the frontend

Open another terminal:

```bash
cd frontend/EduNexus
npm install
```

Create `frontend/EduNexus/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the development server:

```bash
npm run dev
```

### Step 04 — Build for production

```bash
npm run build
```

The production frontend build is generated inside `dist/`.

---

## `08 / DEPLOYMENT`

### Live infrastructure

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Supabase PostgreSQL |

**Production links**

- [Frontend application](https://edu-nexus-lilac.vercel.app/)
- [Backend API](https://edunexus-backend-ps02.onrender.com/)
- [Backend health endpoint](https://edunexus-backend-ps02.onrender.com/health)

The frontend uses `VITE_API_URL` for backend communication. The backend uses environment-based configuration for database connectivity, authentication, and allowed origins.

---

## `09 / DATABASE_UTILITIES`

### Beyond application functionality

The backend also includes database migration and backup utilities.

| Utility | Purpose |
|---|---|
| `migrateToSupabase.js` | Legacy MySQL-to-PostgreSQL migration with read-only verification mode |
| `backupDatabase.js` | Legacy Aiven MySQL backup utility |
| `backupSupabase.js` | PostgreSQL logical JSON backup with validation and SHA-256 checksum generation |

These are operational utilities, not features exposed through the application interface.

Backup files are stored locally and excluded from version control.

---

## `10 / ROADMAP`

### Still building. Still improving.

EduNexus is an evolving campus coordination platform. Some possible next steps:

- [ ] Multi-institution architecture.
- [ ] Institution-level data isolation.
- [ ] Institution-specific roles and permissions.
- [ ] Audit trails for administrative actions.
- [ ] Automated backup and recovery workflows.
- [ ] Improved monitoring and operational reliability.
- [ ] Additional institutional communication and reporting features.
- [ ] Expanded automated and end-to-end testing.

---

## `11 / THE_TEAM`

### Built together by Team Code and Conquer 💚

EduNexus originated as a collaborative academic project. Each member contributed to a different part of the development process.

| Team Member | Contribution |
|---|---|
| **Sneha Singh** | Frontend–backend integration, module connectivity, debugging, UI improvements, deployment and project coordination |
| **Tirthi Jhamar** | Frontend development and interface implementation |
| **Shivani Parmar** | Backend development and server-side implementation |
| **Oshi Kanungo** | Testing, quality assurance, documentation and presentation |
| **Khushi Rathod** | Testing, quality assurance, documentation and presentation |

**Institution:** School of Computer Science and Information Technology (SCSIT), Devi Ahilya Vishwavidyalaya (DAVV), Indore.

---

## `12 / FINAL_COMMIT`

### More than a student management system.

EduNexus connects everyday academic operations with structured campus coordination.

From student records and academic administration to timetable disruption analysis, the goal is to make institutional workflows more connected, understandable, and manageable.

<div align="center">

### `The idea was to connect the campus. The challenge was making everything work together.`

[![Explore EduNexus](https://img.shields.io/badge/EXPLORE_EDUNEXUS-00C853?style=for-the-badge&logo=vercel&logoColor=white)](https://edu-nexus-lilac.vercel.app/)
[![Star Repository](https://img.shields.io/badge/GITHUB-STAR_THE_REPOSITORY-8B5CF6?style=for-the-badge&logo=github&logoColor=white)](https://github.com/myselfsneha/EduNexus)

<br/>

```text
$ git status

PROJECT       : EduNexus
STATUS        : deployed ✓
ARCHITECTURE  : full-stack
CAMPUS_IMPACT : operational
TEAM          : Code and Conquer
BUGS          : always possible
NEXT_STEP     : keep improving

$ echo "Learning. Building. Improving."

Learning. Building. Improving. 💚
```

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:00E5A8,50:7C3AED,100:2563EB&height=110&section=footer" width="100%" alt="Cyber gradient footer"/>

</div>

---

**License:** Educational project. Licensing terms should be established separately before commercial distribution.
