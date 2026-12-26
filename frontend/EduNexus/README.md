
# EduNexus

### Campus Coordination & Academic Continuity Platform

EduNexus is a campus coordination platform designed to bring academic operations, student services, faculty management, and institutional workflows together in one connected system.

It goes beyond conventional academic record management with the **Campus Impact Engine** — a workflow designed to help institutions respond to faculty unavailability and timetable disruptions while maintaining academic continuity.

**Live application:** https://edu-nexus-lilac.vercel.app/

**Backend API:** https://edunexus-backend-ps02.onrender.com/

---

## Product Overview

EduNexus provides a shared digital workspace for academic administrators and students.

The platform focuses on three areas:

- **Academic coordination** — organize students, courses, faculty, attendance, fees, and timetables.
- **Operational continuity** — manage disruptions through the Campus Impact Engine.
- **Role-based access** — provide separate experiences for administrators and students.

## Core Features

### 1. Admin Dashboard
- Centralized institutional overview.
- Student management.
- Academic statistics and visualizations.
- Administrative task tracking.
- Quick access to academic modules.

### 2. Student Management
- Add and update student records.
- Search and view student information.
- Delete records with confirmation.
- Export student data to Excel and PDF.

### 3. Faculty Management
- Create and update faculty profiles.
- Manage departments and designations.
- Track active and inactive faculty.
- Search and filter faculty records.

### 4. Attendance Management
- Record student attendance.
- Filter attendance by date and status.
- Review attendance summaries.
- Track recorded attendance rates.

### 5. Fees Management
- Record student fee payments.
- Track paid and pending fees.
- Search and filter payment records.
- Review fee collection summaries.

### 6. Course Management
- Create and manage course records.
- Store course descriptions.
- Search the academic course catalog.

### 7. Timetable Management
- Create and update timetable entries.
- Assign courses, subjects, faculty, and classrooms.
- Manage weekly schedules.
- Add subjects and classrooms.
- Search and filter scheduled classes.

### 8. Campus Impact Engine

The signature operational feature of EduNexus.

Designed to help institutions respond to academic disruptions caused by faculty unavailability or scheduling conflicts.

Capabilities include:

- Submit academic disruption requests.
- Review and process requests.
- Generate alternative scheduling suggestions.
- Consider replacement faculty, classrooms, and time slots.
- Approve or reject proposed changes.
- Support one-time timetable overrides and recurring timetable updates.

The objective is to maintain academic continuity while keeping scheduling decisions manageable and transparent.

### 9. Student Dashboard
- Personalized student workspace.
- Student profile information.
- Academic task tracking.
- Role-restricted access.

### 10. Application Experience
- Responsive interface.
- Light and dark themes.
- Protected application routes.
- JWT-based authentication.
- Consistent navigation and feedback states.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8 |
| Styling | Tailwind CSS 4, CSS |
| Routing | React Router 7 |
| Icons | Lucide React |
| HTTP Client | Axios |
| Charts | Recharts, Chart.js |
| Backend | Node.js, Express.js |
| Database | Supabase PostgreSQL |
| Authentication | JWT, bcrypt |
| Deployment | Vercel, Render |

---

## Project Structure

```text
EduNexus/
│
├── public/
│   └── favicon.svg
│
├── src/
│   ├── components/
│   │   ├── ProtectedRoute.jsx
│   │   ├── Sidebar.jsx
│   │   ├── StudentChart.jsx
│   │   └── ...
│   │
│   ├── context/
│   │   └── ThemeContext.jsx
│   │
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Signup.jsx
│   │   ├── AdminDashboard.jsx
│   │   ├── StudentDashboard.jsx
│   │   ├── Attendance.jsx
│   │   ├── Fees.jsx
│   │   ├── Courses.jsx
│   │   ├── Faculty.jsx
│   │   ├── Timetable.jsx
│   │   └── CampusImpact.jsx
│   │
│   ├── api.js
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Getting Started

### Prerequisites

- Node.js
- npm
- A running EduNexus backend

### 1. Clone the repository

```bash
git clone https://github.com/myselfsneha/EduNexus.git
cd EduNexus/frontend/EduNexus
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the frontend project directory:

```env
VITE_API_URL=http://localhost:5000
```

For production, configure `VITE_API_URL` with your deployed backend URL.

### 4. Start development server

```bash
npm run dev
```

### 5. Create production build

```bash
npm run build
```

### 6. Preview production build

```bash
npm run preview
```

---

## Backend Configuration

The frontend communicates with the EduNexus backend through Axios.

Default development endpoint:

```text
http://localhost:5000
```

Production endpoint:

```text
https://edunexus-backend-ps02.onrender.com
```

The frontend supports the `VITE_API_URL` environment variable for configuring the API base URL.

Authentication tokens are attached to API requests through an Axios request interceptor.

---

## Deployment

### Frontend — Vercel

The frontend is deployed using Vercel.

Configure the following environment variable:

```env
VITE_API_URL=https://edunexus-backend-ps02.onrender.com
```

### Backend — Render

The backend is hosted on Render and connects to Supabase PostgreSQL.

Ensure backend environment variables are configured in the deployment environment.

---

## Security

- JWT-based authentication.
- Password hashing with bcrypt.
- Protected frontend routes.
- Role-based access restrictions.
- Environment-based configuration.
- Database credentials kept outside the frontend source code.

---

## Project Vision

EduNexus aims to make campus operations more connected, coordinated, and resilient.

Rather than treating academic administration as a collection of disconnected CRUD modules, the platform brings institutional workflows together and introduces an operational continuity layer through the Campus Impact Engine.

---

## Repository

**GitHub:** https://github.com/myselfsneha/EduNexus

**Frontend:** https://edu-nexus-lilac.vercel.app/

**Backend:** https://edunexus-backend-ps02.onrender.com/

---

*EduNexus — Connecting Campus Operations. Maintaining Academic Continuity.*