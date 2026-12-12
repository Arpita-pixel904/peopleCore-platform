# Assessment 11 — End-to-End Frontend-to-Backend Live Integration & CORS/Env Wiring

## Integration Architecture
- **Environment-Driven CORS (`backend/src/app.js`):** Restricts cross-origin requests to `CORS_ORIGIN` (default `http://localhost:3000`, configurable for Vercel production URLs) and exposes `x-request-id` correlation headers.
- **Typed Frontend API Client (`frontend/src/lib/apiClient.ts`):** Connects the Next.js dashboard and AI Assistant panel to `/api/v1/leaves`, `/api/v1/leaves/:id/decision`, and `/api/v1/ai/assist` via `NEXT_PUBLIC_API_BASE_URL`, with automatic offline fallback when the backend is unavailable.