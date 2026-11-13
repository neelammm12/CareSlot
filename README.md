# CareSlot

Find a doctor, choose a time, and manage your visits in one place.

![CareSlot home page with the doctor booking preview](docs/screenshots/home-light.png)

## Run with zero setup

Install Node.js 22.12 or newer with npm, then run these commands from the project folder.

```sh
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The development command starts the web app, API, and local database. The first run needs an internet connection to download packages and the MongoDB binary. Subsequent runs can use the cached files.

### Demo sign-ins

Use the one-click buttons on the sign-in page or enter one of the following accounts. All three use `demo1234`.

| Role | Email | Try it |
| --- | --- | --- |
| Patient | `patient@careslot.test` | Book a visit, save a doctor, or review a completed visit. |
| Doctor | `doctor@careslot.test` | Open My patients to manage visits or change practice hours. |
| Admin | `admin@careslot.test` | Review an application or resolve a contact message. |

## Features

- **Patients** can search and filter doctors, use the care finder, save practices, book and reschedule available slots, download calendar events, cancel visits, and review completed visits.
- **Doctors** can apply to be listed, set working days and slot lengths, update practice details and fees, and manage patient visits.
- **Admins** can view booking activity, manage users and practices, approve or decline applications, manage visits, and triage contact messages.

## Database and configuration

With no `.env`, CareSlot starts a private MongoDB 8.0.4 instance on `127.0.0.1` and persists data in `.data/db`. It creates a session-signing key in `.data/jwt.secret` and seeds an empty database with fictional doctors, patients, visits, reviews, and messages. On Windows x64 it downloads the `mongod.exe` binary using HTTP range requests when possible and caches it in `.data/bin`. The standard MongoDB archive download path on macOS and Linux is untested.

To use your own MongoDB instance, copy `.env.example` to `.env` in the project root and set `MONGO_URI` to a database you control. Demo mode defaults to off with an external database. Set `DEMO_MODE=true` to enable demo data and sign-ins for a disposable instance.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API port. The Vite development server proxies `/api` here. |
| `MONGO_URI` | Unset | Connect to an existing MongoDB instance. |
| `JWT_SECRET` | Generated locally | Sign session tokens with an explicitly supplied secret. |
| `JWT_EXPIRES_IN` | `7d` | Session token lifetime. |
| `DEMO_MODE` | On with embedded MongoDB, off with `MONGO_URI` | Load demo data into an empty database and show demo sign-ins when the demo accounts exist. |
| `CORS_ORIGIN` | Unset | Allow requests from a separate frontend origin. Accepts a comma-separated list. |
| `TRUST_PROXY` | Unset | Set to `1` when behind one trusted reverse proxy. |
| `EMBEDDED_DB_PORT` | `27027` | Port for the local MongoDB process. |
| `EMBEDDED_DB_VERSION` | `8.0.4` | MongoDB binary version for embedded mode. |
| `DATA_DIR` | `.data` | Location for local database files and the generated key. |
| `VITE_API_URL` | `/api` | Client API base URL, read when Vite starts or builds. |

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies for both workspaces. |
| `npm run dev` | Start the local database, watched API, and Vite server. |
| `npm run build` | Build the client into `client/dist`. |
| `npm start` | Start the API and serve the built client, including direct links to client routes. |
| `npm run seed` | Load the sample data into an empty database. |
| `npm run seed -- --reset` | Replace all records in the configured database with the sample data. Use only on disposable data. |
| `npm run db:reset` | Clear the embedded database after stopping the app. The cached binary and signing key stay in place. |
| `npm run make-admin -- staff@example.com` | Grant admin rights to an existing account without a practice. |
| `npm run make-admin -- staff@example.com --revoke` | Revoke admin rights. |
| `npm run dev -w client` | Run only the Vite development server. |
| `npm run preview -w client` | Preview the client build with Vite. Use `npm start` to run it together with the API. |
| `npm run dev -w server` | Run only the API in watch mode. |

To create an admin outside the demo, register a separate staff account, run `npm run make-admin -- staff@example.com` with that account's email, and reload the app.

In Windows PowerShell, use `npm.cmd` for commands that include the `--` argument separator, or call the server script directly with `node server/scripts/make-admin.js staff@example.com --revoke`.

## Project structure

```text
client/           React app, bundled assets, and Vite configuration
  public/         Theme script, icons, and demo avatars
  src/            Routes, UI components, configuration, and client state
server/           Express API and database models
  scripts/        Seed data and manage admin access
  src/            Routes, controllers, models, and database setup
scripts/          Local development and database reset commands
docs/screenshots/ Real app screenshots with sample data
```

## API overview

JSON routes are under `/api`. Protected routes accept `Authorization: Bearer <token>`. Errors return a `message` field. Appointment dates and times are the clinic's local wall-clock values.

| Routes | Use |
| --- | --- |
| `/health`, `/meta` | Health check, public statistics, and demo account metadata. |
| `/auth`, `/users/me` | Registration, sign-in, profile, password, and saved doctors. |
| `/doctors` | Search, specialities, practice details, available slots, and practice applications. |
| `/appointments`, `/reviews` | Bookings, rescheduling, cancellation, completion, and reviews. |
| `/notifications`, `/messages` | In-app alerts and contact messages. |
| `/admin` | Overview, users, doctors, applications, visits, and inbox. |

## Screenshot gallery

| Patient experience | Account and admin |
| --- | --- |
| [Home in dark mode](docs/screenshots/home-dark.png) | [Sign-in with demo accounts](docs/screenshots/sign-in.png) |
| [Doctor directory](docs/screenshots/doctors.png) | [Profile](docs/screenshots/profile.png) |
| [Doctor profile and booking panel](docs/screenshots/doctor-profile.png) | [Notifications](docs/screenshots/notifications.png) |
| [Booking confirmation](docs/screenshots/booking-confirmation.png) | [Admin overview](docs/screenshots/admin-overview.png) |
| [Care finder](docs/screenshots/care-finder.png) | [Admin applications](docs/screenshots/admin-applications.png) |
| [Visits](docs/screenshots/visits.png) | [Mobile view](docs/screenshots/mobile.png) |

## Deploy on your own hardware

For an account-free deployment, run `npm install`, `npm run build`, and `npm start` on a machine you already own. Express serves both the UI and API on `PORT`, so the default `/api` works without cross-origin configuration. Keep `.data` on persistent storage for the database and session key, or point `MONGO_URI` to a MongoDB instance you manage. Use `DEMO_MODE=false` and an empty database for a fresh non-demo instance. If you expose the app through an HTTPS reverse proxy, set `TRUST_PROXY` to match your proxy configuration. Stop the app before clearing its database.

## Tech stack and acknowledgements

CareSlot uses React, Vite, React Router, Redux Toolkit, Axios, Tailwind CSS, Motion, Lucide, Sonner, and Fontsource on the client. Express, Mongoose, MongoDB, `mongodb-memory-server-core`, bcryptjs, and JSON Web Tokens support the server. Demo avatars use the DiceBear Notionists style.

MIT, see [LICENSE](LICENSE).
