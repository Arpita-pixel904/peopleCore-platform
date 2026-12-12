# PeopleCore — Employee Lifecycle, Attendance, Leave & Payroll Platform

Enterprise HRMS platform built with **Next.js (TypeScript)**, **Node.js/Express (ES Modules)**, **Python/FastAPI**, and **PostgreSQL**.

Repository: [Arpita-pixel904/peopleCore-platform](https://github.com/Arpita-pixel904/peopleCore-platform)

## Completed Assessments
- [x] **Assessment 01 — HRMS Frontend & AI UX**: Employee self-service dashboard, role-based leave approvals, payslip & performance views, and toggleable AI HR Assistant (`docs/assessment-01-frontend.md`).
- [x] **Assessment 02 — HRMS Backend APIs & LLM Orchestration**: Express REST APIs with Zod validation, RBAC authorization, payroll calculation, audit logs, and grounded AI assistant with fallback (`docs/assessment-02-backend-apis.md`).
- [x] **Assessment 03 — Relational Database Schema & Repository Layer**: PostgreSQL DDL schema, seed script, indexes, parameterized repository queries, and atomic transaction rollback handling (`docs/assessment-03-database.md`).
- [x] **Assessment 04 — Authentication, RBAC & HR Data Security**: Salted `scrypt` password hashing, JWT Bearer auth, horizontal privilege protection, compensation masking, and security audit logs (`docs/assessment-04-security.md`).
- [x] **Assessment 05 — Policy Ingestion & HR Knowledge Retrieval (RAG)**: Section-level policy chunking, hybrid vector/keyword retrieval, role-filtered access boundaries, and cited policy answers (`docs/assessment-05-rag-knowledge.md`).
- [x] **Assessment 06 — AI Guardrails, Grounding & Policy Verification**: Prompt injection filtering, cross-employee PII isolation, human-in-the-loop mutation blocks, and strict citation verification (`docs/assessment-06-ai-guardrails.md`).
- [x] **Assessment 07 — Asynchronous Workforce Workflows & Event Processing**: Idempotent event queue, onboarding/leave/payroll background workers, retry policy, and Dead-Letter Queue replay (`docs/assessment-07-async-workflows.md`).
- [x] **Assessment 08 — Python / FastAPI Workforce Analytics & Payroll Forecasting**: FastAPI analytics microservice with Pydantic validation, attrition risk scoring, and multi-month payroll spend projections (`docs/assessment-08-python-analytics.md`).
- [x] **Assessment 09 — Backend-to-Python Service Integration & Resilience**: Timeout/retry HTTP client connecting Express to FastAPI with automatic degraded-mode fallback (`docs/assessment-09-service-integration.md`).
- [x] **Assessment 10 — Observability, Audit Logging & Evaluation Metrics**: Correlation ID tracing, structured request logs, p50/p95 latency telemetry, and AI grounding evaluation metrics (`docs/assessment-10-observability.md`).
- [x] **Assessment 11 — End-to-End Frontend-to-Backend Live Integration**: Typed Next.js API client wired to Express routes with environment-driven CORS allowlist and offline fallback (`docs/assessment-11-e2e-integration.md`).
- [x] **Assessment 12 — Docker Containerization & Multi-Service Orchestration**: Multi-stage Dockerfiles and `docker-compose.yml` orchestrating PostgreSQL, FastAPI analytics, Express API, and Next.js UI (`docs/assessment-12-docker.md`).
- [x] **Assessment 13 — CI/CD Pipeline with GitHub Actions**: Automated multi-service test, build, and Docker Compose validation pipeline in `.github/workflows/ci-cd.yml` (`docs/assessment-13-cicd.md`).
- [x] **Assessment 14 — Production Deployment Configuration**: Vercel (`frontend/vercel.json`) and Render Blueprint (`render.yaml`) configs for multi-service cloud hosting (`docs/assessment-14-deployment.md`).
- [x] **Assessment 15 — Final Capstone Release & End-to-End Verification**: Full lifecycle E2E smoke test suite and live cloud deployment verification (`docs/assessment-15-capstone-release.md`).

## Quick Start

### 1. Frontend
```bash
cd frontend
npm install
npm run dev