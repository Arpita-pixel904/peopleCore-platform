# Assessment 05 — Document/Policy Ingestion & HR Knowledge Retrieval (RAG)

## Architecture & Safeguards
- **Document Chunking & Metadata (`backend/src/rag/vectorRagEngine.js`):** Markdown HR policies are parsed by section into structured chunks tagged with `docId`, `title`, `section`, `effectiveDate`, and `allowedRoles`.
- **Hybrid Retrieval:** Combines normalized hashed-token cosine vector similarity (`0.6` weight) with lexical term overlap (`0.4` weight) for deterministic, low-latency retrieval.
- **Role-Based Retrieval Filtering:** Confidential SOPs (e.g., `SOP-PAYROLL-CONF`) are restricted to `PAYROLL_SPECIALIST`, `HR_OFFICER`, and `ADMIN` roles during vector search so unauthorized employees never receive restricted policy text.
- **Grounded Citations & Empty-State Handling:** Every grounded answer includes `docId`, `chunkId`, `section`, and relevance score; zero-match or empty-corpus queries return an explicit ungrounded notice without hallucination.