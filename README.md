# 🎓 EduNexus — College Life, Connected.

<p align="center">
  <img src="EduNexus.png" alt="EduNexus Logo" width="180"/>
</p>

<h3 align="center">One platform. Multiple academic workflows. A better way to manage college operations.</h3>

<p align="center">
  A collaborative full-stack project bringing students, faculty, and administrators into one connected academic ecosystem. 💜
</p>

<p align="center">
  <a href="https://edu-nexus-lilac.vercel.app/">🌐 Live Application</a> •
  <a href="https://github.com/myselfsneha/EduNexus">💻 Repository</a> •
  <a href="https://edunexus-backend-ps02.onrender.com">⚙️ Backend API</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19"/>
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/Express.js-Server-000000?style=flat-square&logo=express&logoColor=white" alt="Express.js"/>
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL"/>
  <img src="https://img.shields.io/badge/Status-Academic%20Project-BB86FC?style=flat-square" alt="Academic project"/>
</p>

---

## 💜 The idea behind EduNexus

College management comes with a lot of moving parts.

Student records. Attendance. Fee information. Courses. Faculty. Timetables. And all the little academic workflows that need to work together.

**EduNexus is our attempt to bring those moving parts into one place.**

Built collaboratively as a full-stack College Management System, the project combines a React frontend, a Node.js and Express backend, and a MySQL database to support academic management through role-based access and a responsive interface.

The idea isn't just to build separate features. It's to make the experience of managing college workflows feel more connected.

## 🧭 Explore the ecosystem

| Area | What it brings to the table |
|---|---|
| 🔐 Authentication | Registration, login, JWT authentication, protected routes, and role-based access |
| 🎓 Student management | Student records, CRUD operations, dashboard analytics, and recent activity |
| 📅 Timetable management | Class scheduling by course, subject, faculty, day, time, and classroom, with schedule validation |
| ✅ Attendance | Attendance records, statistics, and progress tracking |
| 💳 Fee management | Fee records, payment information, and fee-status tracking |
| 📚 Courses & faculty | Course information and faculty-related academic workflows |
| 📊 Student dashboard | Student profiles, attendance progress, notifications, and a personal task manager |
| 🛡️ Administration | Administrative workflows, including timetable management |
| 🎨 User experience | Responsive layouts, dark mode, interactive charts, and glassmorphism-inspired UI elements |

*The application brings these workflows together; the availability of individual features may depend on the current implementation.*

---

## 🖥️ A little tour of the project

EduNexus isn't just about storing academic information. It's also about how that information is presented and accessed.

### 🎓 Student experience

A space for students to access their academic information, follow attendance progress, view notifications, and keep track of tasks.

### 🛡️ Administrative workflows

Administrative functionality for managing academic information and timetables, including scheduling details such as courses, faculty, and classrooms.

### 📅 Timetable management

Academic schedules need more than a list of subjects. EduNexus includes timetable management organized around the details that make a class schedule useful.

### 🔐 Access and authentication

Authentication and protected routes help organize access to application features according to user roles.

---

## 🖼️ Inside EduNexus

A project is easier to understand when you can actually see it. Here's where the visual tour belongs.

> **Screenshot gallery:** Add or replace the image placeholders below with screenshots from the current live application.

| Login & Registration | Student Dashboard |
|---|---|
| *Add login/registration screenshot* | *Add student dashboard screenshot* |

| Admin Dashboard | Timetable Management |
|---|---|
| *Add admin dashboard screenshot* | *Add timetable management screenshot* |

| Attendance | Fees & Courses |
|---|---|
| *Add attendance screenshot* | *Add fees/courses screenshot* |

---

## ⚙️ The tech behind it

EduNexus uses a JavaScript-based full-stack architecture, with separate frontend and backend applications.

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router DOM, Axios |
| Styling & UI | Tailwind CSS, React Icons |
| Backend | Node.js, Express.js |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| Database | MySQL |
| Frontend deployment | Vercel |
| Backend deployment | Render |

### 🗺️ Project structure

```text
EduNexus/
│
├── backend/                # Server-side application
│   ├── ...                 # Routes, logic, and configuration
│   └── package.json
│
├── frontend/
│   └── EduNexus/            # React frontend application
│       ├── src/
│       ├── public/
│       └── package.json
│
├── docs/                    # Project documentation
├── EduNexus.png             # Project logo
└── README.md
```

*This is a high-level view of the repository. The exact internal folders may differ from this overview.*

### 🔄 How the pieces connect

```text
┌───────────────────────────────┐
│       Students / Faculty      │
│       / Administrators        │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│       React Frontend          │
│  Interface • Navigation • UI  │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│       Express / Node.js       │
│    API • Application Logic    │
│    Authentication • Access    │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│          MySQL                │
│       Persistent Data         │
└───────────────────────────────┘
```

The frontend communicates with the backend, which handles application requests and interacts with the database. Authentication and access-control mechanisms help protect relevant application routes and workflows.

---

## 🔑 A closer look at authentication

Authentication is one of the building blocks of EduNexus.

The project uses JWT-based authentication alongside `bcryptjs` and protected routes to support authenticated access.

The intended flow can be summarized as:

1. A user registers or logs in.
2. The backend handles authentication.
3. JWTs support authenticated requests.
4. Protected routes restrict access to authorized users.
5. Role-based access organizes the application around different user roles.

*Security depends on the actual server-side implementation and configuration; this overview describes the project's stated authentication approach.*

---

## 🚀 Run EduNexus locally

Want to explore the code instead of just looking at screenshots? Let's get it running.

### Prerequisites

- Node.js and npm
- MySQL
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

Create a local `.env` file using the environment-variable names expected by the backend code. Configure your database connection and JWT secret, along with any other required variables.

**Keep your credentials private. Never commit `.env` files or production secrets to GitHub.**

Start the backend using the appropriate script defined in `backend/package.json`.

### 3. Configure the frontend

Open a second terminal from the repository root:

```bash
cd frontend/EduNexus
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

### 4. Check your configuration

Before testing the application, make sure that:

- MySQL is running and the required database is configured.
- The backend environment variables are correct.
- The backend is running and accessible to the frontend.
- The frontend is configured to use the correct API endpoint.

*Exact environment-variable names, database initialization steps, and available scripts should be verified against the current backend and frontend configuration files.*

---

## 👥 Five people. One collaborative project. 💜

EduNexus was built through collaboration, with different responsibilities contributing to the same project.

<table>
  <tr>
    <td align="center" width="50%">
      <strong>💻 Sneha Singh</strong><br/>
      <sub>Frontend–Backend Integration</sub><br/><br/>
      Connecting the frontend and backend so the different parts of EduNexus work together.
    </td>
    <td align="center" width="50%">
      <strong>🎨 Tirthi Jhamar</strong><br/>
      <sub>Frontend Development</sub><br/><br/>
      Working on the user-facing side of the application.
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <strong>⚙️ Shivani Parmar</strong><br/>
      <sub>Backend Development</sub><br/><br/>
      Working on server-side functionality and backend workflows.
    </td>
    <td align="center" width="50%">
      <strong>🧪 Oshi Kanungo</strong><br/>
      <sub>Q&A, Testing & Presentation</sub><br/><br/>
      Contributing to testing, questions and answers, and project presentation.
    </td>
  </tr>
  <tr>
    <td align="center" colspan="2">
      <strong>🧪 Khushi Rathod</strong><br/>
      <sub>Q&A, Testing & Presentation</sub><br/><br/>
      Contributing to testing, questions and answers, and project presentation.
    </td>
  </tr>
</table>

### 🤝 Built together

From development and integration to testing and presentation, EduNexus reflects a shared effort to turn an academic project into a working full-stack application.

Different responsibilities, different perspectives, one common goal.

---

## 🌱 What we'd love to explore next

There is always room to make a project better. Some ideas for future development include:

- 🖼️ Profile picture uploads
- 📩 Email notifications
- 📄 PDF report generation
- 📈 Student performance analytics
- ☁️ Cloud file storage
- ⚡ Real-time dashboard updates

These are **future ideas**, not a claim that these features are already implemented.

---

## 🔗 Find EduNexus

<p align="center">
  <a href="https://edu-nexus-lilac.vercel.app/">🌐 Live Application</a><br/><br/>
  <a href="https://github.com/myselfsneha/EduNexus">💻 GitHub Repository</a><br/><br/>
  <a href="https://edunexus-backend-ps02.onrender.com">⚙️ Backend API</a>
</p>

---

## 💜 One last thing

EduNexus started with a practical problem: academic workflows have a lot of moving parts, and managing them can get complicated.

Building this project meant bringing together frontend development, backend logic, database integration, authentication, and teamwork into one application.

It's a collaborative learning experience, a full-stack development project, and a reminder that good software is rarely just about writing code — it's also about getting the pieces to work together.

**Made with 💜, code, and collaboration.**

