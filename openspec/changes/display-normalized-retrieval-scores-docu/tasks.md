# Tasks: display-normalized-retrieval-scores-docu

- [ ] Add `getDocumentDetails(logId)` in `src/services/api.js` calling `GET /embedding/docs/{logId}/details`.
- [ ] Update `PlaygroundPage.jsx` to format normalized scores as `0%–100%` relevance badges (`0.000–1.000`) and constrain `min_score` to `[0, 1]`.
- [ ] Update `KnowledgeBasePage.jsx` to remove per-row `Refresh / Re-index` and replace `Inspect Chunks` with the `Document Details` drawer.
- [ ] Verify build (`npm run build`) and browser E2E tests.
