# Assessment 14 — Production Deployment Configuration (Vercel, Render & PostgreSQL)

## Cloud Topology
1. **Frontend (Vercel — `frontend/vercel.json`):**
   - Root Directory: `frontend`
   - Environment Variable: `NEXT_PUBLIC_API_BASE_URL=https://<your-render-backend>.onrender.com/api/v1`
   - Security Headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
2. **Backend & Python Analytics + Managed PostgreSQL (Render — `render.yaml`):**
   - `peoplecore-db`: Managed PostgreSQL instance initialized via `backend/db/schema.sql` and `backend/db/seed.sql`.
   - `peoplecore-analytics`: Python FastAPI service (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
   - `peoplecore-backend`: Node.js/Express API service connected to `peoplecore-db` and `peoplecore-analytics` with auto-generated `JWT_SECRET` and strict `CORS_ORIGIN`.