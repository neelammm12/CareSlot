<div align="center">

# CareSlot

**Full-stack clinical appointment scheduling and healthcare practice management platform.**

[![Runtime](https://img.shields.io/badge/Runtime-Node.js%20%3E%3D22.12-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Framework](https://img.shields.io/badge/Framework-React%2019%20%7C%20Express%205-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Database](https://img.shields.io/badge/Database-MongoDB%208.0-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Dependencies](https://img.shields.io/badge/Dependencies-npm%20Workspaces-CB3837?style=flat-square&logo=npm&logoColor=white)](https://docs.npmjs.com/cli/using-npm/workspaces)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

<br />
<br />

<img src="preview.png" width="100%" />

<br />
<br />

CareSlot streamlines outpatient healthcare delivery by pairing intuitive doctor discovery with real-time slot reservations, automated visit management, and verified review loops. Built on a hardened Node.js and React monorepo architecture, it features zero-dependency embedded database provisioning for instant evaluation alongside role-based access controls for production clinics.

</div>

## 🛠 Tech Stack

| Layer | Technology & Version | Technical Rationale |
| :--- | :--- | :--- |
| **Frontend** | React 19.3.1, React Router 7.18.5, Redux Toolkit 2.14.0 | Concurrent rendering, declarative client-side routing, and predictable state synchronization for live slot availability. |
| **UI/Design** | Tailwind CSS 4.3.5, Motion 14.12.0, Lucide React 1.72.0 | Utility-first styling with zero runtime overhead, 60fps micro-interactions, and accessible clinical iconography. |
| **Backend Core** | Node.js >=22.12.0, Express 5.3.0, Vite 8.3.8 | High-throughput asynchronous event loop, native async error propagation, and sub-millisecond ESM development builds. |
| **Dependencies** | npm Workspaces, Axios 1.21.1, Sonner 2.0.8 | Workspace isolation with unified scripts, type-safe HTTP transport with interceptors, and non-blocking toast notifications. |
| **Database** | MongoDB 8.0.4, Mongoose 9.12.1, mongodb-memory-server-core 11.3.0 | Schema-enforced document storage with an automated zero-config embedded binary fallback for rapid local evaluation. |
| **Security/Auth** | jsonwebtoken 9.0.3, bcryptjs 3.0.3, Helmet 8.3.0, express-rate-limit 8.7.4 | Stateless cryptographic Bearer token authentication, salted credential hashing, security headers, and brute-force IP throttling. |
| **Output/Media** | ics.js (RFC 5545), DiceBear Notionists SVGs | Standardized two-way calendar sync across Apple/Google/Outlook and deterministic, zero-storage vector avatar synthesis. |

## ✨ Features

- **Real-Time Slot Scheduling**: Dynamic doctor discovery with multi-specialty filtering, collision-free slot booking (15–60 min), and self-service rescheduling or cancellation.
- **Provider Practice Console**: Dedicated practitioner portal for managing consultation availability, working hours, clinical profiles, and intake limits.
- **Transparent Financial Rules**: Upfront consultation fee enforcement, standardized pricing tiering, and administrative booking revenue analytics with zero hidden fees.
- **Three-Tier Governance**: Distinct role hierarchies (Patient, Doctor, Administrator) powering doctor credential vetting, practice approval, and dispute resolution.
- **Zero-Trust Privacy & Security**: Cryptographic JWT session signing, salted password hashing, automated session expiration, strict rate limits, and zero tracking cookies.
- **Universal Calendar Sync**: Standard-compliant iCalendar (`.ics`) integration enabling instant visit exports to Google Calendar, Apple Calendar, and Outlook.

## 🚀 Quickstart

### Prerequisites
- **Runtime**: Node.js `^20.19.0 || >=22.12.0` and `npm`
- **Database**: Zero setup required (auto-provisions local embedded MongoDB 8.0.4 in `.data/`)

### Setup in 3 Steps

```bash
# 1. Install dependencies across all workspaces
npm install

# 2. Build the production client application
npm run build

# 3. Start the production server (serves API and client bundle)
npm start
```

### Development & Administration

```bash
# Start full-stack hot-reloading development environment (API, client, embedded DB)
npm run dev

# Seed or reset the database with pre-configured demo personas
npm run seed -- --reset

# Promote a registered account to system administrator
npm run make-admin -- staff@example.com
```

## ⚙️ Configuration

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `5000` | Port for the Express API server and static client delivery. |
| `MONGO_URI` | *Embedded DB* (`127.0.0.1:27027`) | Connection URI for an external MongoDB cluster or local daemon. |
| `JWT_SECRET` | Auto-generated (`.data/jwt.secret`) | Secret key used to sign and verify session tokens. |
| `JWT_EXPIRES_IN` | `7d` | Lifetime duration for user session authentication tokens. |
| `DEMO_MODE` | `true` (embedded) / `false` (external) | Populates fixtures and activates demo credentials on startup. |
| `CORS_ORIGIN` | *Unset* (Same-origin) | Allowed frontend origins (comma-separated for multi-origin). |
| `TRUST_PROXY` | *Unset* | Set to `1` when operating behind reverse proxies (Nginx, Cloudflare). |
| `EMBEDDED_DB_PORT` | `27027` | Dedicated localhost port for the internal MongoDB process. |
| `EMBEDDED_DB_VERSION` | `8.0.4` | Target engine release version for embedded database caching. |
| `DATA_DIR` | `.data` | Directory for local database storage and runtime signing keys. |
| `VITE_API_URL` | `/api` | Base API endpoint prefix consumed during client compilation. |

## 📄 License

CareSlot is open-source software licensed under the [MIT License](LICENSE).
