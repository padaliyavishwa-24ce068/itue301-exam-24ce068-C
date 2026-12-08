# itue301-exam-24ce068-C

# SwiftParcel Courier Booking & Tracking System

**ITUE301: Advanced Web Development Frameworks — Open-Book Practical Examination (Set A)**

SwiftParcel is a full-stack courier booking and parcel tracking platform built with React (Vite), Express.js, and MongoDB (Mongoose). It replaces manual phone/spreadsheet parcel tracking with role-based customer booking, live fare estimation, agent delivery progression, in-memory hub caching, and non-blocking event-driven notifications.

---

## Objectives

- Build a modular React SPA with protected client-side routing, global authentication context, reusable presentational components, and route-level code splitting (`React.lazy` + `Suspense`).
- Expose a secure Express.js REST API under `/api/v1/` with JWT authentication, `bcrypt` password hashing, custom middleware pipeline, and structured JSON error handling.
- Design MongoDB schemas with Mongoose validation, compound indexing, and server-side business rules.
- Improve read performance with `node-cache` (`X-Cache` headers + cache invalidation) and decouple slow side effects using Node.js `EventEmitter`.

---

## Features & Functionalities

- **Customer Authentication**: Register (`POST /api/v1/auth/register` always assigns `customer` role) and login (`POST /api/v1/auth/login` issues 1-hour JWT with `id` and `role`).
- **Parcel Booking**: Controlled React form with origin hub selection, live render-derived charge calculation (`₹50 + ₹20 × weightKg`, `×1.5` for express, rounded), server-side validation, operational hub verification, and unique `SP...` tracking ID generation.
- **My Parcels & Filtering**: Fetches customer parcels sorted newest first with populated hub details, supports zero-API-call client-side status filtering, handles `401` auto-logout, and supports cancelling `booked` parcels with in-place state update.
- **Agent Panel (Lazy-Loaded)**: Role-restricted panel loaded on demand via `React.lazy` + `Suspense` (`Loading agent tools…`), enabling step-by-step forward status updates (`booked → in-transit → out-for-delivery → delivered`) and hub operational toggling.
- **Caching & Async Notifications**: `GET /api/v1/hubs` cached for 60s (`X-Cache: MISS/HIT`) and invalidated on `PATCH /api/v1/hubs/:id`; `POST /api/v1/parcels` emits `parcel-booked` to trigger an asynchronous 2-second SMS simulation without delaying the `201` HTTP response.

---

## Technologies Used

- **Frontend**: React 18, Vite 5, React Router DOM 6, Fetch API
- **Backend**: Node.js, Express.js, `jsonwebtoken`, `bcrypt`, `node-cache`, `cors`, `dotenv`, Node.js `events` (`EventEmitter`)
- **Database**: MongoDB, Mongoose 8

---

## Software Requirements

- Node.js v18+ (tested on Node v24.18.0)
- npm v9+ (tested on npm 11.16.0)
- MongoDB Server (local `mongod` or MongoDB Atlas) & MongoDB Compass / `mongosh`
- Postman or Thunder Client (for API testing & screenshots)

---

## Project Folder Structure

```text
itue301-exam-24ce068-C/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/
│   │   └── cache.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   └── routes/
│       ├── authRoutes.js
│       ├── hubRoutes.js
│       └── parcelRoutes.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── client.js
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ParcelCard.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── AgentPanel.jsx
            ├── BookParcelPage.jsx
            ├── LoginPage.jsx
            └── MyParcelsPage.jsx
```

---

## Installation & Setup

### 1. MongoDB Setup

1. Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_strong_secret_key
   PORT=5000
   SEED_AGENT_EMAIL=agent@swiftparcel.com
   SEED_AGENT_PASSWORD=your_strong_agent_password
   ```
3. Set a strong `SEED_AGENT_PASSWORD` in `backend/.env`, then seed the database (creates 4 hubs including 1 with `isOperational: false`, plus an agent using the configured email and password):
   ```bash
   cd backend
   npm install
   node seed.js
   ```
   *(Optional via `mongosh` to promote an existing registered user to agent)*:
   ```js
   use swiftparcel
   db.customers.updateOne({ email: "user@example.com" }, { $set: { role: "agent" } })
   ```

### 2. Backend Run Instructions

```bash
cd backend
npm install
npm start
# or: node server.js
```
The Express API starts on `http://localhost:5000` (or the `PORT` defined in `backend/.env`).

### 3. Frontend Run Instructions

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start Vite:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   To create a production build:
   ```bash
   npm run build
   ```

---

## API Endpoint Documentation (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, role forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials, return 1h JWT containing `{ id, role }` |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, sets `X-Cache: MISS \| HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Validate body, verify operational hub, compute charge, save, emit `parcel-booked`, return `201` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels sorted newest first (`populate('originHubId', 'name city')`) |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel parcel if `status === 'booked'` (`403` if not owner, `400` if not booked) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status forward only using a parcel's tracking ID or MongoDB `_id`: `booked → in-transit → out-for-delivery → delivered` |

---

## Richardson Maturity Model (Task 3)

**Level Reached: Level 2 (HTTP Verbs & Status Codes)**

Our API reaches Level 2 because it uses distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`) combined with proper HTTP verbs (`GET`, `POST`, `PATCH`) and semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia action links.

---

## Lazy Loading & Bundle Measurement (Task 2)

Measured using `npm run build` (`vite build`) before and after converting `AgentPanel` in `frontend/src/App.jsx` to `React.lazy(() => import('./pages/AgentPanel'))` wrapped in `<Suspense fallback={...}>`:

| Build State | Main JS Bundle File | Raw Size | Gzip Size | Separate AgentPanel Chunk |
| :--- | :--- | :--- | :--- | :--- |
| **Before Lazy Loading** | `dist/assets/index-DYCixsCf.js` | `180.61 kB` | `57.92 kB` | None (bundled in main JS) |
| **After Lazy Loading** | `dist/assets/index-aB6PbxFH.js` | `178.82 kB` | `57.77 kB` | `dist/assets/AgentPanel-Bq3TiDHZ.js` (`3.21 kB` / `1.32 kB` gzip) |

### Capturing Network Tab Evidence (Slow 3G)

1. Run `npm run build` and `npm run preview` (or `npm run dev`) in `/frontend`.
2. Open Chrome DevTools → **Network** tab → enable **Disable cache** and select **Slow 3G** throttling.
3. Log in using the agent email and password configured in `backend/.env`, then navigate to `/my-parcels` — observe that only the main bundle loads and `AgentPanel` is **not** downloaded.
4. Click **Agent Panel** (`/agent`) in the navbar — observe the `"Loading agent tools…"` fallback briefly and verify in the Network tab that `AgentPanel-*.js` downloads on demand.

---

## Hub Cache Timing Measurements (Task 5b)

Measured from backend `requestLogger` output across 3 cache misses (initial fetch + two fetches immediately after `PATCH /api/v1/hubs/:id` cache invalidation) and 3 cache hits for `GET /api/v1/hubs`:

| Request # | `X-Cache: MISS` (MongoDB) | `X-Cache: HIT` (`node-cache`) |
| :--- | :--- | :--- |
| 1 | `9.05 ms` | `0.84 ms` |
| 2 | `2.27 ms` | `0.62 ms` |
| 3 | `3.12 ms` | `0.50 ms` |
| **Average** | **`4.81 ms`** | **`0.65 ms`** |

**Interpretation**: Cache hits are roughly 7.4× faster on average (`0.65 ms` vs `4.81 ms`) because `node-cache` returns the hub list directly from in-process RAM, eliminating MongoDB query parsing, disk/index lookup, and BSON deserialization overhead.

---

## Event-Driven Notification Log Evidence (Task 5c)

Verified from live server console output during `POST /api/v1/parcels`:

```text
[NOTIFY] start 2026-12-08T08:17:54.837Z | Sending SMS for SP17967178748329541 to test_1796717874033@example.com (destination: Mumbai)
[POST] [/api/v1/parcels] [201] [9.40 ms]
...
[NOTIFY] done 2026-12-08T08:17:56.848Z | SMS sent for SP17967178748329541
```

The `requestLogger` line `[POST] [/api/v1/parcels] [201] [9.40 ms]` is logged immediately (~9.40 ms), ~2 seconds before `[NOTIFY] done`, confirming the HTTP `201` response is sent without waiting for the background notification.

---

## Scaling Analysis (Task 5d)

When SwiftParcel scales to 3 backend instances behind a load balancer, in-memory `node-cache` causes stale/inconsistent reads because each instance holds its own separate RAM cache—a `PATCH /api/v1/hubs/:id` invalidation on Instance A leaves stale hub data cached on Instances B and C until their TTLs expire. Similarly, Node's in-process `EventEmitter` only notifies listeners inside the single instance that handled the `POST /parcels` request, offering no durability, cross-process visibility, or retry guarantees if that instance restarts mid-notification. To keep the Express instances truly **stateless** (any instance can serve any request identically without local memory state), replace `node-cache` with a centralized shared cache such as **Redis**, and replace the in-process `EventEmitter` with a distributed message broker or job queue such as **RabbitMQ** (or Redis Streams / BullMQ).

---

## Important Implementation Details

- **Middleware Pipeline Order (`server.js`)**: `requestLogger` → `cors` → `express.json()` → `/api/v1/*` routers → `notFound` (404) → `errorHandler`.
- **Server-Side Charge Integrity**: `POST /api/v1/parcels` ignores any `charge` passed by the client and recalculates it using `Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1))`.
- **Structured Database Error Mapping**: `errorHandler.js` maps Mongoose `ValidationError` → `400` (with error message list), duplicate key `11000` → `409`, and `CastError` → `400`, without exposing stack traces.

---

## Screenshots Checklist (for Submission Report `[RollNo]_SetA_Report.pdf`)

Capture the following 7 screenshots during live demonstration:
1. `MyParcelsPage` displaying `ParcelCard` components with coloured status pills and the status filter dropdown.
2. Postman showing `POST /api/v1/parcels` returning `201 Created`.
3. Postman showing a `400` or `409` error response from Task 4 (e.g., `ValidationError`, `CastError`, or duplicate email `409`).
4. `npm run build` output showing the separate `AgentPanel` chunk and Chrome DevTools Network tab under **Slow 3G** proving it downloads only when `/agent` is opened.
5. Postman response headers showing `X-Cache: MISS` followed by `X-Cache: HIT` on `GET /api/v1/hubs`.
6. Backend console log showing `[POST] [/api/v1/parcels] [201]` logged before `[NOTIFY] done`.
7. MongoDB Compass / Atlas showing a saved `Parcel` document in the `parcels` collection.
