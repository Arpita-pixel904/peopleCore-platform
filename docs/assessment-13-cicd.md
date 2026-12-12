# Assessment 13 — CI/CD Pipeline with GitHub Actions

## Workflow Architecture (`.github/workflows/ci-cd.yml`)
- **Triggers:** Runs automatically on every `push` and `pull_request` targeting `main`.
- **Parallel Verification Jobs:**
  1. `frontend-ci`: Installs dependencies, runs Vitest (`npm test`), and builds the Next.js production bundle (`npm run build`).
  2. `backend-ci`: Executes the complete Node.js test suite covering APIs, RBAC, SQL repository transactions, RAG, AI guardrails, async workflows, resilience, and observability.
  3. `analytics-ci`: Sets up Python 3.12, installs `requirements.txt`, and executes `pytest` against FastAPI endpoints.
  4. `docker-compose-check`: Runs after all test suites succeed to validate `docker-compose.yml` configuration.