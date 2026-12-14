# Tasks: display-normalized-retrieval-scores-docu

- [x] Add `getDocumentDetails(logId)` in `src/services/api.js` calling `GET /embedding/docs/{logId}/details` (verified: `npm test -- --run` -> 2/2 passed in `src/__tests__/corpusDetailsAndScores.test.jsx`).
- [x] Update `PlaygroundPage.jsx` to format normalized scores as `0%–100%` relevance badges (`0.000–1.000`) and constrain `min_score` to `[0, 1]` (verified: `npm test -- --run` -> AC1 passed in `src/__tests__/corpusDetailsAndScores.test.jsx`).
- [x] Update `KnowledgeBasePage.jsx` to remove per-row `Refresh / Re-index` and replace `Inspect Chunks` with the `Document Details` drawer (verified: `npm test -- --run` -> AC2 passed in `src/__tests__/corpusDetailsAndScores.test.jsx`).
- [x] [TEST] Verify Vitest (`npm test -- --run`) passes all spec-mapped tests (verified: `npm test -- --run` -> 2/2 passed).
