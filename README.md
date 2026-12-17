# ⚡ EnergyTrack — Energy Audit Management & Tracking System for Small Businesses

Full-stack (MERN) project for **SDG 7 – Affordable & Clean Energy, Target 7.3 (Double the improvement in energy efficiency)**.
Small businesses request and schedule energy audits and follow each audit's status to completion **in real time**.

## Stack (as per the project report, Table 5.1)
| Layer | Technology |
|---|---|
| Frontend | React.js (Vite), HTML5, CSS3, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose) |
| Authentication | JWT + bcrypt, role-based access |
| API | REST (+ Socket.IO for real-time status push) |
| Visualisation | Recharts |
| Testing / VCS | Postman, Git & GitHub |

## Run it
Prerequisites: Node 18+, MongoDB running locally (or an Atlas URI in `server/.env`).

```bash
npm run install:all
npm run seed        # demo users + one sample audit
npm run dev         # API on :5000, web on http://localhost:5173
```

Demo logins (after seeding)
| Role | Email | Password |
|---|---|---|
| Admin | admin@enertrack.com | admin123 |
| Auditor | auditor@enertrack.com | auditor123 |
| Business | business@enertrack.com | business123 |

## Three-role architecture
- **Business** – registers, requests an audit (preferred date + basic energy info), edits energy data, tracks status live, cancels while still requested/scheduled, views the final report.
- **Admin** – sees all audits, creates auditor accounts, assigns an auditor and confirms the date/time (or reschedules/reassigns).
- **Auditor** – sees assigned audits, starts the audit, enters/updates energy data, submits findings and recommendations to complete it.

## Audit-status workflow
```
requested ──(admin assigns + schedules)──▶ scheduled ──(auditor starts)──▶ in_progress ──(report submitted)──▶ completed
    └────────────── cancelled (business: requested/scheduled · admin: any open state) ──────────────┘
```
Every transition is stored in `statusHistory` (who, when, note) and pushed instantly over Socket.IO to the business, the assigned auditor and admins — dashboards and detail pages refresh without reloading.

## Energy analysis & recommendations
`server/src/utils/analysis.js` is a transparent, rule-based engine: from monthly kWh, bill, floor area and the % breakdown (lighting, cooling, refrigeration, computing, other) it derives annual kWh, tariff, kWh/m²/yr and flags high-share areas with practical measures and an *indicative* saving estimate (kWh, % and ₹). Thresholds/factors are easy to tune.

## REST API
| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Register a business |
| POST | `/api/auth/login` | public | Login → JWT |
| GET | `/api/auth/me` | any | Current user |
| GET/POST | `/api/users/auditors` | admin | List / create auditors |
| GET | `/api/audits` (`?status=`) | any | Audits scoped to the role |
| GET | `/api/audits/stats` | any | Dashboard counts + est. savings |
| POST | `/api/audits` | business | Request an audit |
| GET | `/api/audits/:id` | owner/assigned/admin | Detail + analysis |
| PATCH | `/api/audits/:id/assign` | admin | Assign auditor + schedule |
| PATCH | `/api/audits/:id/status` | auditor/admin → `in_progress`; business/admin → `cancelled` | Status change |
| PUT | `/api/audits/:id/energy` | any participant | Save energy data |
| POST | `/api/audits/:id/complete` | auditor/admin | Submit report, complete |

## Structure
```
server/src  models/ (User, Audit)  routes/ (auth, users, audits)  middleware/auth.js  utils/ (analysis, notify)  index.js  seed.js
client/src  pages/ (Login, Register, Dashboard, NewAudit, AuditDetail, Auditors)  components.jsx  AuthContext.jsx  api.js
```

## Ideas to extend
Email notifications, file attachments (bills), audit comments/chat, ISO 50002-aligned checklists, IoT meter readings.


Log in.

Admin: admin@enertrack.com / admin123
Auditor: auditor@enertrack.com / auditor123
Business: business@enertrack.com / business123
