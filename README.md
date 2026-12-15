# SlotWise

**A MERN-based resource booking and availability management system for shared campus spaces.**

SlotWise helps college members discover, reserve, and manage shared resources such as seminar halls, laboratories, projectors, and meeting rooms. Administrators can manage the resource inventory, monitor bookings, and oversee reservations through a dedicated dashboard.

Its central objective is to prevent double bookings: **two active reservations for the same resource must never overlap.**

The application enforces this rule on the backend using server-side validation and a database-backed locking mechanism rather than relying on frontend availability checks alone.

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Features](#2-features)
3. [Technology Stack](#3-technology-stack)
4. [Application Architecture](#4-application-architecture)
5. [Database Design](#5-database-design)
6. [Booking Conflict Detection](#6-booking-conflict-detection)
7. [Authentication and Security](#7-authentication-and-security)
8. [API Overview](#8-api-overview)
9. [Installation and Setup](#9-installation-and-setup)
10. [Environment Configuration](#10-environment-configuration)
11. [Running the Application](#11-running-the-application)
12. [Administrator and Demo Setup](#12-administrator-and-demo-setup)
13. [Testing and Verification](#13-testing-and-verification)
14. [Screenshots](#14-screenshots)
15. [Known Limitations](#15-known-limitations)
16. [Design Decisions](#16-design-decisions)
17. [AI-Assisted Development](#17-ai-assisted-development)
18. [License](#18-license)

---

## 1. Problem Statement

Educational institutions frequently share limited resources such as laboratories, seminar halls, projectors, and meeting rooms.

When reservations are managed through paper registers, spreadsheets, or informal group chats, several problems arise:

- **Double bookings:** Multiple people may reserve the same resource for overlapping periods.
- **Scheduling conflicts:** Availability is difficult to verify before making a reservation.
- **Unclear ownership:** It can be difficult to identify who made a reservation.
- **Administrative overhead:** Managing resources and reservations manually consumes time.
- **Poor booking visibility:** Members and administrators lack a central view of reservation history.

SlotWise addresses these problems through a centralised booking platform with role-based access, availability checking, reservation management, and administrative controls.

## 2. Features

### Member features

- Register, log in, and maintain an authenticated session across page refreshes.
- Browse available resources.
- Search resources and filter them by category.
- View resource details, operating hours, capacity, and daily availability.
- Select available time slots and create reservations with a stated purpose.
- View personal dashboard statistics and upcoming reservations.
- View booking history with upcoming and past booking filters.
- Open individual booking details.
- Reschedule or cancel eligible reservations.
- Receive feedback when a requested time conflicts with an existing booking.

### Administrator features

- Access a dedicated administrator workspace.
- View dashboard statistics, including resource counts, booking counts, member counts, recent activity, and frequently booked resources.
- Create and edit resources.
- Configure resource capacity, categories, locations, and operating hours.
- Deactivate and reactivate resources without deleting their booking history.
- Search and filter bookings.
- View reservations made by all members.
- Cancel bookings with a reason.
- Access administrative functionality protected by backend role-based authorization.

### General application features

- Server-side validation of booking rules.
- Database-backed protection against simultaneous conflicting booking requests.
- Consistent API response structures and HTTP status codes.
- Centralised error handling.
- Loading states, empty states, success notifications, and inline validation messages.
- Responsive interface with mobile navigation.
- Separate member and administrator experiences.

---

## 3. Technology Stack

| Layer              | Technologies                          |
| ------------------ | ------------------------------------- |
| Frontend           | React 18, Vite 5, React Router 6      |
| Styling            | Tailwind CSS 3                        |
| HTTP communication | Axios                                 |
| Backend            | Node.js, Express 4                    |
| Database           | MongoDB, Mongoose 8                   |
| Authentication     | JSON Web Tokens (JWT)                 |
| Password security  | bcryptjs                              |
| Backend testing    | Jest, Supertest                       |
| Frontend testing   | Vitest, React Testing Library         |
| Development tools  | Git, GitHub, CodeZero, GitHub Copilot |

The frontend uses React Context for authentication and toast notifications. The interface is built using reusable components and Tailwind CSS rather than a large UI component framework.

---

## 4. Application Architecture

SlotWise follows a layered client-server architecture.

```text
                 ┌──────────────────────┐
                 │     React Client     │
                 │                      │
                 │ Pages, Components,   │
                 │ Context and Services │
                 └──────────┬───────────┘
                            │
                       Axios / REST
                            │
                 ┌──────────▼───────────┐
                 │    Express Server    │
                 │                      │
                 │ Routes and Validation│
                 │ Authentication       │
                 │ Controllers           │
                 │ Business Services     │
                 └──────────┬───────────┘
                            │
                         Mongoose
                            │
                 ┌──────────▼───────────┐
                 │       MongoDB        │
                 │                      │
                 │ Users                │
                 │ Resources            │
                 │ Bookings             │
                 │ Booking Locks        │
                 └──────────────────────┘
```

### Project structure

```text
SlotWise/
│
├── server/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── services/
│   ├── middleware/
│   ├── routes/
│   ├── utils/
│   ├── scripts/
│   ├── tests/
│   └── jest.config.js
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── tests/
│   │   └── utils/
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── package.json
├── .gitignore
└── README.md
```

### Backend responsibilities

| Directory      | Responsibility                                                   |
| -------------- | ---------------------------------------------------------------- |
| `config/`      | Environment configuration and database connection                |
| `models/`      | Mongoose schemas and indexes                                     |
| `routes/`      | API endpoints and request validation                             |
| `controllers/` | HTTP request and response handling                               |
| `services/`    | Application rules and business logic                             |
| `middleware/`  | Authentication, authorization, rate limiting, and error handling |
| `utils/`       | Date/time helpers, validators, serializers, and shared utilities |
| `scripts/`     | Administrator and demo-data setup                                |
| `tests/`       | Backend integration tests                                        |

### Frontend responsibilities

| Directory     | Responsibility                                  |
| ------------- | ----------------------------------------------- |
| `components/` | Reusable UI and application components          |
| `context/`    | Authentication and toast state                  |
| `layouts/`    | Shared authenticated and authentication layouts |
| `pages/`      | Application screens                             |
| `services/`   | Axios configuration and API functions           |
| `tests/`      | Component and workflow tests                    |
| `utils/`      | Date helpers and client-side booking rules      |

### Request lifecycle

1. A React page calls an API function from `client/src/services/`.
2. Axios sends the HTTP request and attaches the authentication token when available.
3. Express routes apply request validation and the relevant authentication or authorization middleware.
4. The controller delegates business logic to a service.
5. The service validates application rules and interacts with MongoDB through Mongoose.
6. The controller returns a structured JSON response.
7. The frontend updates the interface or displays an appropriate error.

Separating the Express application factory (`app.js`) from the server entry point (`server.js`) also allows the HTTP application to be tested without opening a separate network port.

---

## 5. Database Design

SlotWise uses four MongoDB collections.

### Users

Stores member and administrator accounts.

| Field                    | Purpose                             |
| ------------------------ | ----------------------------------- |
| `name`                   | User's display name                 |
| `email`                  | Normalised, unique login identifier |
| `passwordHash`           | bcrypt password hash                |
| `role`                   | `member` or `admin`                 |
| `createdAt`, `updatedAt` | Account timestamps                  |

The password hash is excluded from normal queries using Mongoose's `select: false` configuration. User responses are serialised through a public-user representation to avoid exposing sensitive account fields.

### Resources

Stores the shared campus resources available for reservation.

| Field                    | Purpose                                            |
| ------------------------ | -------------------------------------------------- |
| `name`                   | Resource name                                      |
| `description`            | Resource description                               |
| `category`               | Resource category                                  |
| `location`               | Physical location                                  |
| `capacity`               | Maximum capacity                                   |
| `openTime`, `closeTime`  | Daily operating hours                              |
| `isActive`               | Whether the resource is available for new bookings |
| `createdBy`              | Administrator who created the resource             |
| `createdAt`, `updatedAt` | Resource timestamps                                |

Resources are deactivated rather than permanently deleted. This preserves historical booking references and allows administrators to reactivate resources.

### Bookings

Stores reservation details and their status.

| Field                                              | Purpose                             |
| -------------------------------------------------- | ----------------------------------- |
| `user`                                             | Member who owns the reservation     |
| `resource`                                         | Reserved resource                   |
| `date`                                             | Booking date in `YYYY-MM-DD` format |
| `startTime`, `endTime`                             | Wall-clock times in `HH:mm` format  |
| `startsAt`, `endsAt`                               | Server-derived date-time instants   |
| `purpose`                                          | Reason for the reservation          |
| `status`                                           | `confirmed` or `cancelled`          |
| `cancelledAt`, `cancelledBy`, `cancellationReason` | Cancellation audit information      |
| `createdAt`, `updatedAt`                           | Booking timestamps                  |

The server derives `startsAt` and `endsAt` using the configured application timezone. These values support chronological sorting and upcoming/past booking queries.

### BookingLocks

Provides coordination for simultaneous booking operations.

| Field       | Purpose                             |
| ----------- | ----------------------------------- |
| `resource`  | Resource being booked               |
| `date`      | Booking date                        |
| `token`     | Unique lock-owner identifier        |
| `expiresAt` | Expiry time for stale-lock recovery |

The collection has a unique compound index on:

```js
{ resource: 1, date: 1 }
```

This ensures that only one lock document can exist for a particular resource and date.

### Important indexes

The application uses indexes to support frequent lookups and booking operations.

| Index                                      | Purpose                       |
| ------------------------------------------ | ----------------------------- |
| `{ email: 1 }`                             | Unique user email             |
| `{ resource: 1, date: 1, status: 1 }`      | Booking conflict queries      |
| `{ user: 1, startsAt: -1 }`                | Member booking history        |
| `{ startsAt: -1 }`                         | Chronological booking queries |
| `{ status: 1, startsAt: 1 }`               | Upcoming confirmed bookings   |
| `{ resource: 1, date: 1 }` on BookingLocks | Unique resource/date lock     |

Production startup explicitly verifies the required unique BookingLock index rather than assuming Mongoose will automatically create it.

---

## 6. Booking Conflict Detection

Preventing overlapping reservations is the most important business rule in SlotWise.

### Overlap condition

Two confirmed bookings conflict when they belong to the same resource and date and their time intervals overlap.

The condition is:

```text
existing.startTime < requested.endTime
AND
existing.endTime   > requested.startTime
```

The backend implements this using a MongoDB query equivalent to:

```js
Booking.findOne({
  resource,
  date,
  status: "confirmed",
  startTime: { $lt: requestedEnd },
  endTime: { $gt: requestedStart },
});
```

This logic is implemented in `server/services/bookingService.js`.

### Examples

| Existing booking       | Requested booking | Result   |
| ---------------------- | ----------------- | -------- |
| 10:00–11:00            | 10:30–11:30       | Rejected |
| 10:00–11:00            | 11:00–12:00       | Allowed  |
| 10:00–11:00            | 09:00–10:00       | Allowed  |
| 11:00–12:00            | 10:00–13:00       | Rejected |
| 10:00–11:00, cancelled | 10:00–11:00       | Allowed  |

Back-to-back reservations are permitted because the intervals do not overlap at their shared endpoint.

### Booking validation rules

The backend validates:

- The resource exists and is active.
- The requested date is not in the past.
- The date is within the permitted 60-day advance window.
- The end time is after the start time.
- The minimum booking duration is 30 minutes.
- The maximum booking duration is 4 hours.
- The requested time falls within the resource's operating hours.
- The requested interval does not conflict with an existing confirmed booking.
- The user has permission to create or modify the reservation.

The frontend also performs useful validation for immediate feedback, but the backend remains authoritative.

### Handling simultaneous requests

A simple conflict query followed by a database insert is not sufficient to prevent race conditions.

Two requests could arrive simultaneously, both observe that no conflicting booking exists, and both attempt to insert a reservation.

SlotWise addresses this through `withResourceDayLock()` in `server/services/bookingLock.js`.

The process is:

1. A booking operation attempts to acquire a lock for the resource and date.
2. The unique compound index prevents multiple requests from creating the same lock.
3. Competing requests retry with a short back-off.
4. Once a lock is acquired, the service checks for conflicts again.
5. The booking is created or updated while the lock is held.
6. The lock is released in a `finally` block.
7. Expired locks can be reclaimed.

The lock mechanism is used by booking creation and rescheduling.

A backend integration test sends three identical booking requests simultaneously and verifies that exactly one succeeds while the other two receive conflict responses.

**Concurrency limitations:** This is an application-level locking mechanism, not a database-wide guarantee against arbitrary writes. Operations that bypass the locking service can still create inconsistent data. The five-second lock expiry is not renewed, so unusually long-running operations require additional care.

---

## 7. Authentication and Security

### Authentication

SlotWise uses JWT-based authentication.

- Passwords are hashed using bcrypt with 10 salt rounds.
- Login returns a signed JWT.
- The token contains the user's identifier and role.
- The default token lifetime is seven days.
- The frontend stores the token in browser `localStorage`.
- Authenticated requests send the token using the `Authorization: Bearer` header.
- The backend verifies the token and reloads the user from MongoDB.
- Registration always creates a `member`; users cannot assign themselves administrator privileges.

### Authorization

The application has two roles:

| Role   | Permissions                                                                              |
| ------ | ---------------------------------------------------------------------------------------- |
| Member | Browse resources, manage personal bookings, and view personal booking information        |
| Admin  | Manage resources, view all bookings, and access administrative dashboards and operations |

The frontend protects restricted routes for usability. The backend independently enforces permissions through authentication and authorization middleware.

### Security measures

- Password hashing with bcrypt.
- Password hashes excluded from normal user queries.
- JWT secret validation and rejection of weak or placeholder values.
- Explicit administrator password configuration rather than a predictable default.
- Login rate limiting: 10 attempts per IP per 15 minutes.
- Backend role-based authorization.
- Booking ownership checks.
- Input validation and controlled update fields.
- Centralised error handling.
- Production error responses avoid exposing internal details.
- Explicit production verification of the unique BookingLock index.

The login rate limiter currently uses in-memory storage. Its counters are therefore local to a server process.

---

## 8. API Overview

The backend exposes a REST API under:

```text
http://127.0.0.1:5000/api
```

Protected endpoints require:

```http
Authorization: Bearer <token>
```

### Response format

Successful responses follow a consistent structure:

```json
{
  "success": true,
  "data": {},
  "message": "Optional message"
}
```

Errors use a consistent structure:

```json
{
  "success": false,
  "message": "Human-readable error",
  "errors": [
    {
      "field": "startTime",
      "message": "This time range is already booked"
    }
  ]
}
```

### Authentication endpoints

| Method | Endpoint         | Access        |
| ------ | ---------------- | ------------- |
| POST   | `/auth/register` | Public        |
| POST   | `/auth/login`    | Public        |
| GET    | `/auth/me`       | Authenticated |

### Resource endpoints

| Method | Endpoint                | Access |
| ------ | ----------------------- | ------ |
| GET    | `/resources`            | Public |
| GET    | `/resources/:id`        | Public |
| POST   | `/resources`            | Admin  |
| PUT    | `/resources/:id`        | Admin  |
| PATCH  | `/resources/:id/status` | Admin  |

### Booking endpoints

| Method | Endpoint                 | Access         |
| ------ | ------------------------ | -------------- |
| POST   | `/bookings`              | Authenticated  |
| GET    | `/bookings/my`           | Authenticated  |
| GET    | `/bookings/my/stats`     | Authenticated  |
| GET    | `/bookings`              | Admin          |
| GET    | `/bookings/availability` | Authenticated  |
| GET    | `/bookings/:id`          | Owner or Admin |
| PATCH  | `/bookings/:id/cancel`   | Owner or Admin |
| PUT    | `/bookings/:id`          | Owner or Admin |

### Administrator and health endpoints

| Method | Endpoint       | Access |
| ------ | -------------- | ------ |
| GET    | `/admin/stats` | Admin  |
| GET    | `/health`      | Public |

The health endpoint is mounted under the API prefix.

### Common HTTP status codes

| Status | Meaning                                  |
| ------ | ---------------------------------------- |
| `200`  | Successful request                       |
| `201`  | Resource or booking created              |
| `400`  | Invalid input or business rule violation |
| `401`  | Missing or invalid authentication        |
| `403`  | Insufficient permissions                 |
| `404`  | Resource or booking not found            |
| `409`  | Booking conflict or duplicate            |
| `429`  | Rate limit or lock contention            |

---

## 9. Installation and Setup

### Prerequisites

- Node.js 18 or newer.
- npm.
- MongoDB running locally or a MongoDB Atlas cluster.
- Git.

### Clone the repository

```bash
git clone https://github.com/ar-lw/SlotWise.git
cd SlotWise
```

### Install dependencies

From the project root:

```bash
npm run install:all
```

### Configure environment variables

Create the backend environment file:

```bash
cp server/.env.example server/.env
```

On Windows PowerShell, use:

```powershell
Copy-Item server/.env.example server/.env
```

Edit `server/.env` and configure the MongoDB connection, JWT secret, and administrator credentials.

See [Environment Configuration](#10-environment-configuration).

### Start the application

Run the backend and frontend in separate terminals:

```bash
npm run dev:server
```

```bash
npm run dev:client
```

Open:

```text
http://localhost:5173
```

---

## 10. Environment Configuration

Backend configuration is stored in `server/.env`.

A reference file is provided at `server/.env.example`.

| Variable         | Required                         | Purpose                                             |
| ---------------- | -------------------------------- | --------------------------------------------------- |
| `PORT`           | No                               | Backend port; defaults to `5000`                    |
| `NODE_ENV`       | No                               | Application environment                             |
| `MONGODB_URI`    | Yes                              | MongoDB connection string                           |
| `JWT_SECRET`     | Yes                              | Strong, random secret used to sign JWTs             |
| `JWT_EXPIRES_IN` | No                               | Token lifetime; defaults to `7d`                    |
| `CLIENT_ORIGIN`  | No                               | Allowed frontend origins for CORS                   |
| `APP_TIMEZONE`   | No                               | Timezone used to interpret booking wall-clock times |
| `ADMIN_NAME`     | Required for administrator setup | Administrator display name                          |
| `ADMIN_EMAIL`    | Required for administrator setup | Administrator login email                           |
| `ADMIN_PASSWORD` | Required for administrator setup | Explicit administrator password                     |

**Important security notes:**

- Do not commit `server/.env` or expose its contents.
- Generate a long, random JWT secret.
- Do not use example or placeholder credentials in a real deployment.
- The application does not provide a default administrator password.
- Administrator setup scripts require an explicitly configured password.

The frontend uses Vite's development proxy for `/api`, so a separate frontend environment file is generally unnecessary during local development.

For a deployed frontend, configure `VITE_API_URL` using the provided `client/.env.example` as a reference.

---

## 11. Running the Application

### Backend

```bash
cd server
npm install
npm run dev
```

For a standard Node.js start:

```bash
npm start
```

### Frontend

```bash
cd client
npm install
npm run dev
```

The development frontend runs at:

```text
http://localhost:5173
```

The backend runs at:

```text
http://127.0.0.1:5000
```

### Production frontend build

From the project root:

```bash
npm run build
```

The generated production files are placed in `client/dist`.

To preview the production build locally:

```bash
npm run preview
```

For deployment, configure the frontend API URL and backend CORS origins to match the actual deployment domains.

---

## 12. Administrator and Demo Setup

### Administrator account

The administrator account is managed through a backend setup script.

Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`, then run:

```bash
cd server
npm run seed:admin
```

If an existing administrator needs its password synchronised with the configured environment value, use:

```bash
npm run admin:set-password
```

The password is hashed before being stored. Setup scripts do not print the password.

The password update script operates on an existing administrator account; it does not create or promote accounts.

### Optional demo data

The project also provides a demo-data setup script:

```bash
npm run seed:demo
```

It can populate the application with sample resources and a demo member for local testing.

Use demo credentials only if they are explicitly configured by the seed script. Never reuse demo credentials in a production environment.

---

## 13. Testing and Verification

SlotWise includes separate backend and frontend test suites.

### Backend tests

**Framework:** Jest and Supertest.

Run:

```bash
cd server
npm test
```

The backend tests use a separate `slotwise_test` database rather than the application's normal data database. Configure a valid MongoDB connection before running them.

**Latest recorded result: 58 tests passed across 6 suites.**

Coverage includes:

| Area               | Tested behaviour                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| Authentication     | Registration, duplicate email, password hashing, login, invalid credentials, token handling, rate limiting |
| Authorization      | Member and admin permissions, protected routes, booking ownership                                          |
| Resources          | Resource creation, updates, validation, search, active/inactive visibility                                 |
| Booking rules      | Overlap detection, back-to-back bookings, cancellation, date/time validation, operating hours              |
| Booking management | Ownership, cancellation, rescheduling, and conflict handling                                               |
| Concurrency        | Simultaneous identical booking requests and lock-index requirements                                        |

### Frontend tests

**Framework:** Vitest and React Testing Library.

Run:

```bash
cd client
npm test
```

**Latest recorded result: 15 tests passed across 3 test files.**

| Test file                 | Coverage                                                                                                         |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `authPages.test.jsx`      | Login and registration validation, successful authentication, and API error handling                             |
| `bookingForm.test.jsx`    | Time validation, local conflict checks, booking submission, server conflict feedback, and availability selection |
| `protectedRoute.test.jsx` | Loading state, authentication redirects, member restrictions, and admin access                                   |

### Production build

Run from the project root:

```bash
npm run build
```

**Latest recorded result: successful Vite production build.**

### Manual browser verification

The following workflows were also manually checked against a running backend:

- Member login and dashboard.
- Resource browsing and availability.
- Booking creation and conflict feedback.
- Cancellation and slot release.
- Booking rescheduling.
- Member registration.
- Administrator login and dashboard.
- Resource creation and editing.
- Administrator booking management.

### Additional test coverage opportunities

The test review identified useful future regression tests, including:

- Expired and wrong-signature JWTs.
- Concurrent requests with different but overlapping time intervals.
- Lock expiry, retry exhaustion, and recovery.
- Booking validation at exact duration and date/time boundaries.
- Frontend authentication session restoration after a page refresh.

These are identified coverage opportunities, not confirmed application defects.

---

## 14. Screenshots

The following screenshots highlight the core interfaces and workflows of SlotWise.

### 1. Resources

Displays the available campus resources, allowing members to browse and explore spaces available for booking.

![Resources](docs/screenshots/1-resources.png)

### 2. Resource Management

Shows the administrator interface for adding, editing, and managing campus resources.

![Resource Management](docs/screenshots/2-resource-management.png)

### 3. Dashboard

Provides an overview of booking activity and relevant information based on the user's role.

![Dashboard](docs/screenshots/3-dashboard.png)

### 4. Booking Page

Displays the resource booking interface, where members can select dates and available time slots to make reservations.

![Booking Page](docs/screenshots/4-booking-page.png)

---

## 15. Known Limitations

The following limitations are documented so that the application's current scope and trade-offs are clear.

1. **Scoped concurrency protection:** The locking mechanism protects booking creation and rescheduling paths that use it. Direct database writes or future code paths that bypass the lock can still create overlapping records.

2. **Lock expiry:** The five-second lock expiry is not renewed. An unusually long-running operation could outlive its lock.

3. **Single application timezone:** Booking wall-clock times are interpreted using `APP_TIMEZONE`. The application does not provide independent timezone conversion for individual users.

4. **Thirty-minute availability grid:** The availability interface uses 30-minute slots, while the API accepts valid `HH:mm` times. Arbitrary minute values can therefore be less intuitive to represent in the grid.

5. **Limited pagination:** Booking lists are not fully paginated. This is suitable for a small departmental application but would need improvement for larger datasets.

6. **In-memory login rate limiting:** Rate-limit counters are local to each server process and are not shared between multiple application instances.

7. **JWT storage:** Authentication tokens are stored in browser `localStorage`. HttpOnly cookies with appropriate CSRF protection would provide a stronger alternative against token access through injected JavaScript.

8. **Password-change token revocation:** Changing a password does not automatically revoke previously issued JWTs.

9. **Resource deactivation:** Deactivating a resource prevents new member bookings but does not automatically cancel its future reservations. Administrators can manage affected bookings individually.

10. **No notification service:** Booking confirmations and updates are communicated through the application interface. Email and external notifications are not implemented.

11. **No resource image uploads:** Resources are represented through their details and category-based visual elements rather than uploaded images.

12. **No completed booking status:** Past reservations remain `confirmed`; completed status is derived from their end time rather than stored as a separate status.

---

## 16. Design Decisions

### Why store dates and times as strings?

A booking represents a wall-clock agreement, such as 10:00 on a particular calendar date.

Storing dates as `YYYY-MM-DD` and times as zero-padded `HH:mm` avoids accidental timezone shifts in those values and allows chronological string comparisons.

### Why derive `startsAt` and `endsAt`?

The application also needs real date-time instants for chronological sorting and determining whether a reservation is upcoming or past.

These values are computed on the backend using `APP_TIMEZONE`. They are not accepted directly from the client.

### Why deactivate resources instead of deleting them?

Bookings reference resources. Permanently deleting a resource could damage historical booking records.

Deactivation preserves the relationship and allows administrators to reactivate the resource later.

### Why use a separate lock collection?

A conflict check followed by an insert is vulnerable to concurrent requests.

The unique resource/date lock document serialises booking operations that use the locking service, making the critical section easier to reason about and test.

### Why maintain booking rules on both client and server?

The frontend needs booking rules for immediate feedback and a responsive interface.

The backend independently validates every request because client-side validation cannot be trusted as the final enforcement mechanism.

---

## 17. AI-Assisted Development

SlotWise was developed with AI-assisted tools, including Freebuff and CodeZero (using GitHub Copilot).

Freebuff was used as the primary coding assistant for implementation support. CodeZero was used for focused code exploration, architectural analysis, concurrency review, security review, and test coverage analysis.

AI-generated suggestions were evaluated against the actual codebase and existing tests. The tools assisted development and review; they do not replace understanding or verification of the implementation.

### CodeZero Activities

#### 1. Codebase Architecture and Workflow Analysis

- **Task:** Analysed the overall MERN architecture, directory structure, authentication workflow, and booking lifecycle.
- **Tool:** CodeZero with GitHub Copilot.
- **AI contribution:** Traced the request flow across React pages, Axios services, Express routes, middleware, controllers, business logic services, Mongoose models, and MongoDB.
- **Verification:** Cross-checked the explanation against the relevant source files.
- **Outcome:** Developed a clearer understanding of the application's architecture, JWT authentication, role-based access control, booking validation, and concurrency protection.

**Files explored:** `server/app.js`, `server/services/authService.js`, `server/services/bookingService.js`, `server/middleware/auth.js`, `client/src/App.jsx`, and `client/src/context/AuthContext.jsx`.

#### 2. Booking Conflict Detection and Concurrency Review

- **Task:** Investigated how SlotWise prevents overlapping bookings and handles simultaneous booking requests.
- **Tool:** CodeZero with GitHub Copilot.
- **AI contribution:** Traced the overlap query, per-resource/date locking mechanism, unique compound index, lock acquisition and release process, and relevant backend tests.
- **Verification:** Reviewed the booking service, lock service, lock model, and concurrency tests.
- **Key learning:** Understood how the interval overlap condition rejects conflicting bookings while allowing back-to-back bookings. Also examined how a unique MongoDB index can coordinate competing requests through a shared lock document.
- **Limitations identified:** The five-second lock expiry is not renewed, and the concurrency guarantee depends on the unique index existing in the production database. The mechanism also does not protect writes that bypass the locking service.

**Outcome:** Gained a better understanding of race conditions, distributed locking concepts, MongoDB indexes, and the limitations of application-level concurrency control.

#### 3. Security Review and Hardening

- **Task:** Conducted a security review of the SlotWise application and addressed high-priority security weaknesses.
- **Tool:** CodeZero with GitHub Copilot.
- **AI contribution:** Reviewed authentication, authorization, JWT handling, administrator configuration, API security, booking ownership, and concurrency-related configuration.
- **Issues identified:** Predictable administrator password defaults, insufficient JWT secret validation, missing production verification of the required lock index, and unrestricted repeated login attempts.
- **Implementation:** Removed the default administrator password fallback, strengthened administrator password and JWT secret validation, added explicit verification of the unique `BookingLock` index in production, and implemented login rate limiting of 10 attempts per IP per 15 minutes.
- **Verification:** Reviewed the changes and ran the backend and frontend test suites and production build.

**Outcome:** Improved configuration security, strengthened protection against automated login attempts, and ensured that the booking-lock uniqueness requirement is checked in production.

**Files explored and modified:** `server/config/env.js`, `server/config/db.js`, `server/middleware/loginRateLimiter.js`, `server/routes/authRoutes.js`, administrator setup scripts, and relevant tests.

**Remaining considerations:** The rate limiter uses in-memory storage, JWTs remain in browser `localStorage`, and password changes do not currently revoke previously issued tokens.

#### 4. Test Coverage and Edge-Case Review

- **Task:** Reviewed the existing backend and frontend test suites against the actual application implementation to identify missing edge-case coverage.
- **Tool:** CodeZero with GitHub Copilot.
- **AI contribution:** Analysed authentication, authorization, booking workflows, concurrency handling, resource management, frontend forms, and API error handling. Identified potential gaps and prioritised them according to their impact.
- **Verification:** Cross-checked the findings against the existing Jest/Supertest and Vitest/React Testing Library test files and corresponding implementation functions.
- **Key findings:** Identified missing coverage for expired JWTs, concurrent overlapping bookings with different time intervals, lock expiry and recovery, booking validation boundaries, and frontend authentication session restoration.
- **Outcome:** Developed a clearer understanding of the difference between functional correctness and test coverage, and identified five high-value areas for future regression tests.

**Files explored:** `server/tests/auth.test.js`, `server/tests/bookings.test.js`, `server/tests/bookingOwnership.test.js`, `server/tests/resources.test.js`, `client/src/tests/`, `server/services/bookingService.js`, and `server/middleware/auth.js`.

This activity was an analysis-only review. No application files were modified.

### Verification Summary

The recorded verification results after security hardening were:

| Check            | Result                        |
| ---------------- | ----------------------------- |
| Backend tests    | 58 passed across 6 suites     |
| Frontend tests   | 15 passed across 3 test files |
| Production build | Successful                    |

These results describe the verification run performed during development. They should be rerun against the final submitted commit if the code changes afterward.

---

## 18. License

This project was developed as part of a Software Developer Intern technical assessment.

No separate open-source license has been assigned. All rights remain with the respective copyright holders.
