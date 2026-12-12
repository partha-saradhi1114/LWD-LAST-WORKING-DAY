# LWD — Last Working Day

Enterprise-grade employer recruitment & candidate discovery platform integrated with **Job360**.

## Architecture

- **Frontend (`frontend/`)**: React + Vite + Tailwind CSS + Recharts + Lucide Icons + Axios
  - Light & Dark appearance toggle with deep navy sidebar, cobalt accents, and responsive enterprise UI
  - Candidate Database (inspired by Naukri/WorkIndia recruiter workflows with LWD's own identity), 20+ filters, tabs, sorting, list/grid views, consent-gated resume preview, duplicate-safe contact unlock, Employer Dashboard analytics, Jobs, Shortlists, Applications pipeline, Company Profile, Contact Activity, Plans & Credits, Settings & Job360 Console.
- **Backend (`backend/`)**: Node.js + Express + MongoDB (`lwd_database`) + Mongoose + JWT + OTP + RBAC + Socket.IO + Helmet + Rate Limiting
  - Separated Job360 Integration Layer (`backend/src/integrations/job360/`) supporting authenticated REST pulls, Zod validation, consent gating, duplicate-safe MongoDB upserts by `job360CandidateId`, signed HMAC webhooks, and `synclogs`.

## Quick Start

### 1. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```
