# rag-kb-ui

Knowledge Base management and retrieval playground UI (`Knowledge Base · AI Workspace`) for **`rag-chatbot-doc-preprocess`**.

> **Status**: Internal Pilot / POC (`v2.1.0`).

## Key Features
- **OIDC PKCE (`S256`) Login**: Shares Keycloak realm (`rag-portal`) and silent token refresh flow with `rag-chatbot-ui`.
- **Document Indexing Console**: Upload, browse, inspect metadata, and manage indexed documents via `rag-chatbot-doc-preprocess` (`port 8001`).
- **Document Details Drawer**: Quick inspection of chunk/source metadata without per-row forced refresh.
- **Retrieval Playground**: Displays percentage relevance and normalized `0–1` scores for debugging recall and reranking.
- **Role-Aware Profile Menu**: Displays user name, email, role badge (`Admin` / `Member`), auth mode (`OIDC` / `Demo`), and `Sign out`.

## Local Development
Requires Node `>= 20`.

```powershell
Copy-Item .env.example .env
npm ci
npm run dev -- --host 127.0.0.1 --port 5174
```

## Testing & Build
GitHub Actions CI (`.github/workflows/ci.yml`) runs on every push/PR to `main`:

```powershell
npm test       # Vitest tests
npm run build  # Vite production build
```
