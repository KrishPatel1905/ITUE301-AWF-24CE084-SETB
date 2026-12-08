# MediSlot — Clinic Appointment Booking System

**ITUE301: Advanced Web Development Frameworks (Set B)**

MediSlot is a full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**, featuring JWT authentication, role-based access control, in-memory caching (`node-cache`), and event-driven asynchronous reminders (`EventEmitter`).

---

## Setup & Run Instructions

### 1. MongoDB Setup (MongoDB Compass / Local)
1. Start your local MongoDB server (`mongodb://127.0.0.1:27017`).
2. Open **MongoDB Compass** and connect to `mongodb://127.0.0.1:27017`.
3. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   ```
4. Seed initial doctors (4 doctors, including 1 with `isAvailable: false`) and a doctor account (`doctor@medislot.com` / `Doctor@123`):
   ```bash
   cd backend
   npm run seed
   ```

### 2. Backend (`/backend`)
```bash
cd backend
npm install
npm start   # or: node server.js
```
The API runs on `http://localhost:5000/api/v1`.

### 3. Frontend (`/frontend`)
1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install and start Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Richardson Maturity Model (Task 3)
**Level Reached: Level 2 (HTTP Verbs & Status Codes)**  
The MediSlot API models distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/auth`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not implement HATEOAS hypermedia links required for Level 3.

---

## Lazy Loading & Bundle Size Evidence (Task 2)

`DoctorPanel` is lazy-loaded using `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<Suspense fallback={...}>`, producing a separate chunk (`dist/assets/DoctorPanel-CDMHWZiy.js`, `1.31 kB`).

| Build Stage | Main JS Bundle (`index-*.js`) | Gzipped Size | Separate `DoctorPanel` Chunk |
| :--- | :---: | :---: | :---: |
| Before Lazy Loading | `287.61 kB` | `91.32 kB` | None |
| After Lazy Loading (`React.lazy`) | `286.30 kB` | `90.66 kB` | `1.31 kB` (`0.66 kB` gzip) |

---

## In-Memory Caching Response-Time Evidence (Task 5)

`GET /api/v1/doctors` caches the doctor list in `node-cache` (`doctors:all`, TTL 60s) and sets `X-Cache: MISS` or `X-Cache: HIT`.

| Request | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| :--- | :---: | :---: |
| Run 1 | `1.02 ms` | `1.03 ms` |
| Run 2 | `1.15 ms` | `0.78 ms` |
| Run 3 | `1.08 ms` | `0.61 ms` |
| **Average** | **`1.08 ms`** | **`0.81 ms`** |

Cache hits are faster because `node-cache` serves the serialized doctor list directly from process memory without querying MongoDB.

---

## Scaling Analysis (Task 5)

Running 3 backend instances behind a load balancer breaks stateful in-process mechanisms: each instance has an isolated `node-cache` (causing stale reads after a `PATCH /doctors/:id` invalidation on another instance), an isolated `EventEmitter` (making background work non-durable and invisible across instances), and a non-atomic read-then-write slot-clash check (allowing two concurrent requests on different instances to double-book the same slot). To restore stateless service design, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a durable message broker/queue (e.g. **BullMQ/Redis** or **RabbitMQ**), and enforce slot uniqueness atomically in MongoDB using a **partial unique index** on `{ doctorId, date, timeSlot }` where `status != 'cancelled'`.
