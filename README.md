# JobTrail — Career Pipeline & Application Command Center

A full-stack **MERN** application for tracking job applications, managing interview rounds on a drag-and-drop Kanban board, visualizing conversion analytics, and staying ahead of recruiter follow-ups.


**Live demo:** https://job-tracker-ashy-ten.vercel.app

---
## Screenshots

### Sign In
![Sign in page](screenshots/login.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

### Applications
![Applications list](screenshots/applications.png)

### Add Application
![Add application form](screenshots/form.png)


## Highlights & Features

### Frontend (React 18 + Vite + Recharts)
- **Dual-Theme Design System**: Refined Light & Dark modes powered by CSS custom properties (`Inter` + `JetBrains Mono` typography, tabular KPI figures, responsive sidebar/drawer layout).
- **Dashboard Command Center**: Weekly application goal tracker, live KPIs (Total, Active, Response Rate, Interview Rate, Offers, Overdue Follow-ups), 6-month momentum area chart, status donut chart, due follow-ups panel, and recent activity feed.
- **Interactive Pipeline Board (Kanban)**: HTML5 drag-and-drop across stages (`Wishlist` → `Applied` → `Screening` → `Interview` → `Offer` → `Rejected`) with **optimistic UI updates and automatic rollback on failure**.
- **Power-User Applications Table**: Debounced server-side search with `AbortController` race cancellation, multi-filter chips (status, priority, work mode, source, overdue), sortable columns, inline status dropdown, pagination, and **bulk status change / bulk delete**.
- **Application Detail Drawer**: Slide-over view with **Overview**, **Interview Rounds CRUD** (date, type, interviewer, status, meeting link), and **Activity Timeline** (auto-logged stage transitions + custom notes).
- **Interviews & Follow-ups Agenda**: Dedicated action center separating scheduled rounds, overdue follow-ups, and upcoming check-ins with one-click **Snooze +3d** and **Mark Done** actions.
- **Analytics Deep Dive**: Conversion funnel, Source ROI bar chart (`total` vs `interviews+`), Work Mode mix, Priority breakdown, average/peak salary targets, and top skill tags.
- **Command Palette (`Ctrl+K` / `⌘K`)**: Instant search across applications, quick navigation, theme switch, CSV export, and `N` shortcut to add a job.
- **CSV Import / Export**: Upload or paste CSV rows with row-level Zod validation; exports neutralize spreadsheet formula injection (`CWE-1236`).
- **One-Click Live Demo Mode**: Explore a pre-seeded workspace with 14 realistic tech roles without creating an account, or register a private account.

### Backend (Node.js + Express + MongoDB / Mongoose)
- **JWT Authentication & Multi-Tenancy**: `bcryptjs` password hashing, signed JWT stored in `httpOnly` `SameSite` cookie (with `Authorization: Bearer` fallback), and strict per-user query scoping on every endpoint.
- **MongoDB Aggregation Analytics (`$facet`)**: Single-query analytics pipeline computing status/priority/work-mode/source breakdowns, overdue active counts, weekly progress, salary stats, zero-filled 6-month trend, upcoming interviews, and recent timeline events.
- **Schema Validation & Security Hardening**: Strict **Zod v4** request schemas, `helmet`, `express-rate-limit` (global + stricter auth limiter), CORS allowlist, payload size limit, safe URL validation (`http://`/`https://` only), and CSV formula-injection protection.
- **Structured Error Handling**: Clean mapping for `CastError` (400), `ValidationError` (400), duplicate keys `11000` (409), malformed JSON (400), JWT errors (401), and unknown routes (404).
- **Compound Indexing**: Tuned Mongoose indexes on `{ user, appliedDate }`, `{ user, status, updatedAt }`, `{ user, followUpDate }`, `{ user, priority }`, and a full-text index.

---

## Architecture

```mermaid
flowchart LR
  UI["React + Vite Client<br/>(Dashboard, Kanban, Table, Analytics)"] --> API["Axios Client<br/>(Credentials + Bearer Token)"]
  API --> Sec["Express Security Layer<br/>(Helmet, CORS, Rate Limit, Cookie Parser)"]
  Sec --> Auth["JWT Auth Middleware<br/>(httpOnly Cookie / Bearer)"]
  Auth --> Val["Zod Validation Middleware"]
  Val --> Ctrl["Controllers<br/>(CRUD, Bulk, Interviews, CSV, $facet Stats)"]
  Ctrl --> DB[("MongoDB Atlas / Local<br/>(Users + Applications + Subdocs)")]
```

---

## API Reference

### Health & Authentication (`/api`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server uptime & MongoDB connection state |
| `POST` | `/api/auth/register` | Public | Create user account & set auth cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user & set auth cookie |
| `POST` | `/api/auth/demo` | Public | Sign into pre-seeded demo workspace |
| `POST` | `/api/auth/logout` | Public | Clear auth cookie |
| `GET` | `/api/auth/me` | Required | Get current authenticated profile |
| `PUT` | `/api/auth/profile` | Required | Update display name, target role, weekly goal, currency |

### Applications (`/api/applications`, all protected)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | List with search `q`, `status`, `priority`, `workMode`, `source`, `overdue`, `sortBy`, `sortOrder`, `page`, `limit` |
| `POST` | `/` | Create new application (auto-logs timeline entry) |
| `GET` | `/stats` | Single-query `$facet` analytics dashboard payload |
| `GET` | `/export/csv` | Download formula-safe CSV export |
| `POST` | `/import/csv` | Bulk import CSV rows with validation report |
| `POST` | `/seed-sample` | Load 14 realistic sample applications |
| `PATCH` | `/bulk` | Bulk status update or bulk delete |
| `GET` | `/:id` | Fetch single application with interviews & timeline |
| `PUT` | `/:id` | Full update (logs stage transition if status changed) |
| `PATCH` | `/:id/status` | Fast stage transition (used by Kanban & table dropdown) |
| `DELETE` | `/:id` | Delete application permanently |
| `POST` | `/:id/notes` | Append timestamped note to activity timeline |
| `POST` | `/:id/interviews` | Schedule interview round (auto-promotes to `Interview`) |
| `PUT` | `/:id/interviews/:roundId` | Update interview round status/details |
| `DELETE` | `/:id/interviews/:roundId` | Delete interview round |

---

## Local Setup

### Prerequisites
- Node.js 18+ (tested on Node 22)
- MongoDB Atlas URI or local MongoDB instance

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGO_URI and a random JWT_SECRET
npm run dev
```

### 2. Frontend
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

### 3. Optional Seed & Tests
```bash
cd server
npm run seed   # Seeds 14 sample jobs into demo@jobtrail.app
npm test       # Runs Node built-in unit test suite
```

### 4. Production Build
```bash
cd client
npm run build
```

---

## Environment Variables (`server/.env`)
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5000` | Express HTTP port |
| `NODE_ENV` | `development` | Enables production cookie & error-redaction settings |
| `MONGO_URI` | `mongodb://localhost:27017/jobtrail` | MongoDB connection string |
| `JWT_SECRET` | *(required in prod)* | Secret used to sign JWT tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins |

---

## Key Engineering Improvements (v1 → v2)
- Fixed broken uncontrolled form inputs, missing `deleteApplication` import, `item.Status` casing bug, and timezone-skewed overdue date comparisons.
- Replaced sequential `countDocuments()` stats calls with a single `$facet` aggregation pipeline.
- Upgraded `followUpDate` validation so `null` explicitly clears reminders instead of coercing to Unix epoch `1970-01-01`.
- Added multi-user JWT authentication, audit timeline subdocuments, interview round management, Kanban drag-and-drop, Recharts analytics, CSV import/export with formula injection neutralization, and automated unit tests.

---

## AI Development Experience

Tools used: Code0 (with an OpenRouter free model)

### Code0 activities

| Activity | How Code0 helped | What was verified | Outcome |
| :--- | :--- | :--- | :--- |
| Planning | Suggested a plan and folder structure | Reviewed it and found it too large, with wrong status values and unneeded auth | Simplified the plan for v1 |
| Backend generation | Generated the model, routes, controller and error handler | Ran the server and confirmed the MongoDB connection | Working CRUD and stats API for v1 |
| Writing files | Created the backend files in the repository | Ran npm install and npm start; corrected the cors version to ^2.8.5 | Backend committed and pushed |
| Frontend v1 | Generated the React components and API client | Ran the app and found a blank page and import errors | Fixed with help from Claude |

### Other tools

- **Claude:** setup guidance, debugging fixes.

## Known Limitations

- No email or push reminders for follow-ups.
- Automated tests are unit tests only; there are no end-to-end tests.
- The demo workspace is shared, so its data can be changed by anyone using it.