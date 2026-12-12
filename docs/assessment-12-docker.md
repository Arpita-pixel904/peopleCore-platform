# Assessment 12 — Docker Containerization & Multi-Service Orchestration

## Container Architecture (`docker-compose.yml`)
- **`postgres` (PostgreSQL 16 Alpine):** Automatically initializes `backend/db/schema.sql` and `backend/db/seed.sql` on first boot with persistent volume storage (`peoplecore_pgdata`) and `pg_isready` healthchecks.
- **`analytics-service` (Python 3.12 Slim):** Runs FastAPI on port `8000` with built-in HTTP `/health` probe.
- **`backend` (Node 20 Alpine):** Waits for healthy `postgres` and `analytics-service` containers before starting Express on port `5000`.
- **`frontend` (Multi-stage Node 20 Alpine):** Builds optimized Next.js production bundle and serves UI on port `3000`.

## Running the Full Stack with Docker
```bash
docker compose up --build -d
docker compose ps