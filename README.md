# CareerCoach

A MERN-stack career assistance application that helps users prepare for career opportunities by maintaining a professional profile, generating resume content, practicing role-specific interview questions, and managing generation history. An admin analytics dashboard provides aggregated usage metrics.

## Features

- **User authentication:** Registration, login, HTTP-only refresh token cookie rotation, logout revocation, and brute-force rate limiting via `express-rate-limit`.
- **Professional profile:** Save education, deduplicated skills (up to 40), experience, and a target role with server- and client-side validation.
- **Resume studio:** Generate a tailored professional summary and bullet points from your profile, with one-click Copy and `.md` download.
- **Interview practice:** Generate 6 practical, skill- and role-oriented mock interview questions and guidance ("what to cover").
- **Multi-provider AI + Demo Mode:** Supports `anthropic`, `openai`, and `gemini` via `AI_PROVIDER`, and automatically falls back to a profile-aware Demo Mode when no API key is set.
- **Generation history:** Filter by type (`All`, `Resume`, `Interview`), search by role or keyword, view formatted outputs, copy/download, or delete entries.
- **Admin analytics:** Role-protected dashboard displaying total generations, resume vs. interview counts, live vs. demo counts, total users/profiles, and most active users.

## Technology Stack

- **MongoDB & Mongoose** – data persistence
- **Express.js** – REST API, validation, rate limiting, security headers
- **React.js & Vite** – single-page frontend
- **Node.js** – server runtime & built-in `node --test` test suite
- **JWT & bcryptjs** – access/refresh token authentication and password hashing

## Application Screenshots

All screenshots are stored in [`screenshots/`](screenshots/).

### 1. Professional Profile

Users enter their education, skills, experience, and target role.

![CareerCoach professional profile](screenshots/01-professional-profile.png)

### 2. Resume and Interview Generation

The Generate page creates resume content and mock interview questions from the saved profile.

![CareerCoach resume and interview generation](screenshots/02-resume-and-interview-generation.png)

### 3. Generation History

Saved resume and interview outputs can be reviewed, filtered, searched, copied, downloaded, or deleted.

![CareerCoach generation history](screenshots/03-generation-history.png)

### 4. Admin Analytics Dashboard

The admin dashboard displays aggregate usage statistics and most active users.

![CareerCoach admin analytics dashboard](screenshots/04-admin-analytics-dashboard.png)

## Database Design and ER Diagram

CareerCoach uses MongoDB with three main collections:

1. **User** (`name`, `email`, `password`, `role`, `refreshTokenHash`)
2. **Profile** (`user` ref, `education`, `skills`, `experience`, `targetRole`)
3. **Generation** (`user` ref, `type`, `targetRole`, `mode`, `provider`, `inputSnapshot`, `content`)

### Relationships

- One `User` can have zero or one `Profile` (`profiles.user` unique reference).
- One `User` can have zero or many `Generation` records (`generations.user` indexed reference).

```mermaid
erDiagram
    USERS ||--o| PROFILES : "has one"
    USERS ||--o{ GENERATIONS : "creates many"

    USERS {
        ObjectId _id PK
        String name
        String email UK
        String password
        String role
        String refreshTokenHash
        Date createdAt
        Date updatedAt
    }

    PROFILES {
        ObjectId _id PK
        ObjectId user FK
        String education
        String[] skills
        String experience
        String targetRole
        Date createdAt
        Date updatedAt
    }

    GENERATIONS {
        ObjectId _id PK
        ObjectId user FK
        String type
        String targetRole
        String mode
        String provider
        Mixed inputSnapshot
        Mixed content
        Date createdAt
        Date updatedAt
    }
```

![CareerCoach ER Diagram](screenshots/05-er-diagram.png)

## Local Development Setup

### Prerequisites

- Node.js (v18+ recommended; tested on v24) and npm
- MongoDB (local `mongod` instance or MongoDB Atlas connection URI)

### 1. Configure the backend environment

Copy `server/.env.example` to `server/.env` and customize values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/careercoach
JWT_ACCESS_SECRET=replace_with_a_long_random_secret
JWT_REFRESH_SECRET=replace_with_another_long_random_secret
CLIENT_URL=http://localhost:5173
ADMIN_EMAIL=admin@example.com
GENERATION_LIMIT_PER_HOUR=10
AUTH_RATE_LIMIT_MAX=30

# Supported AI_PROVIDER values: anthropic | openai | gemini
# Leave the API key blank to run in tailored Demo Mode.
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
GEMINI_API_KEY=
AI_MODEL=claude-3-5-haiku-latest
```

### 2. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Run the backend and frontend

In terminal 1:

```bash
cd server
npm run dev
```

The API listens on `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

In terminal 2:

```bash
cd client
npm run dev
```

The React app runs at `http://localhost:5173`.

## API Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check + active AI mode (`live` / `demo`) |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user (or admin if email matches `ADMIN_EMAIL`) |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate and set `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Cookie | Revoke refresh token and clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Return current user |
| `GET` | `/api/profile` | Authenticated | Fetch saved profile |
| `PUT` | `/api/profile` | Authenticated | Create or update profile |
| `GET` | `/api/generations` | Authenticated | List generation history (supports `?type=resume|interview`) |
| `POST` | `/api/generations/resume` | Authenticated (hourly limit) | Generate and save resume content |
| `POST` | `/api/generations/interview` | Authenticated (hourly limit) | Generate and save interview questions |
| `DELETE` | `/api/generations/:id` | Authenticated | Delete a saved generation owned by the user |
| `GET` | `/api/admin/usage` | Admin only | Usage summary and top users table |

A complete Postman collection is included in [`CareerCoach.postman_collection.json`](CareerCoach.postman_collection.json).

## Testing & Verification

Run automated tests and production build checks:

```bash
# Backend unit & API tests
cd server
npm test

# Frontend utility tests & production build
cd ../client
npm test
npm run build
```

> Note: Backend end-to-end API integration tests (`server/tests/api.test.js`) run against a live MongoDB instance when `TEST_MONGO_URI` is set, or automatically use an in-memory Mongoose adapter when `mongod` is unavailable.

## Project Structure

```text
CareerCoach/
├── client/
│   ├── src/
│   │   ├── components/      # Layout, ProtectedRoute, GenerationResult
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Home, Auth, Profile, Generate, History, Admin
│   │   ├── utils/           # Markdown formatting & download helpers
│   │   ├── api.js           # Fetch wrapper with concurrent refresh-token lock
│   │   └── App.jsx
│   ├── tests/
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/          # MongoDB connection
│   │   ├── controllers/     # auth, profile, generation, admin
│   │   ├── middleware/      # JWT protect/authorize, rateLimit, errorHandler
│   │   ├── models/          # User, Profile, Generation
│   │   ├── routes/          # Express route modules
│   │   ├── services/        # Multi-provider AI + tailored Demo Mode
│   │   └── utils/           # Token generation & hashing
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── screenshots/
├── CareerCoach.postman_collection.json
└── README.md
```

## Security Notes

- Never commit `.env` files, JWT secrets, database URIs, or AI API keys (already excluded via `.gitignore`).
- Admin access is enforced server-side via `authorize('admin')` middleware, not only on the frontend.
- Authentication routes use `express-rate-limit` and generation endpoints enforce per-user hourly caps.
