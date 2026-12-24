# Changelog

## [2.1.0] - 2026-12-24

### Added
- **GitHub Actions CI**: Added `.github/workflows/ci.yml` running `npm ci`, `npm test`, and `npm run build` on Node 20.
- **Environment Template**: Added secret-free `.env.example` aligned with the shared `v2.1.0` stack.

## [2.0.0] - 2026-12-21

### Added
- **Zero-Dependency OIDC PKCE (`S256`) Client**: Added `src/services/oidcAuth.js` using Web Crypto (`crypto.subtle`), CSRF `state` validation, `sessionStorage` token storage, and `/auth/me` profile hydration.
- **Silent Token Refresh**: Added proactive `refresh_token` renewal (60s skew) with single-flight concurrency lock and single 401 retry guard in `api.js`.
- **Profile Menu**: Upgraded `StudioSidebar.jsx` user menu to display user name, email, role badge (`Admin` / `Member`), auth mode (`OIDC` / `Demo`), and `Sign out` (clears OIDC session).

### Changed
- **Unified Branding (`Knowledge Base · AI Workspace`)**: Renamed app title, login screen, sidebar, and breadcrumb copy to `Knowledge Base` under `AI Workspace` with crisp `OIDC` / `Sign in with OIDC` labels.
- **Cleaner Metadata & Sidebar**: Removed hardcoded internal index name (`rag_docs_bge_m3` → `Default Index`), removed static dot indicator from topbar chip, and hid noisy `Unassigned` chip when a document has no `tier`.

### Fixed
- Fixed PKCE `state` validation failure caused by `clearOidcSession()` wiping in-flight `oidc_oauth_state` / `oidc_pkce_verifier` on boot (split into `clearAuthTokens()`).
- Rejected stale `demo` users in `localStorage` when backend `/auth/config` reports `oidc_enabled: true`.
- Cleared stale `?code=...` / `?state=...` callback params on errors and guarded `LoginPage` callback against React `StrictMode` double invocation.
- Removed unused legacy `src/components/Login.jsx`.
