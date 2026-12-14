# Spec: Normalized Retrieval Scores & Document Details Drawer

## Purpose
Display normalized 0-1 retrieval scores in Playground and replace chunk inspection with an O(1) Document Details drawer.

## ADDED Requirements

### Requirement: Normalized score display in Playground
`PlaygroundPage.jsx` MUST display normalized `[0, 1]` scores and relevance percentages (`0%–100%`), with `Min score` input constrained to `[0, 1]`.

#### Scenario: Search results show percentage relevance and 0-1 score
- **GIVEN** `POST /embedding/search` returns hits with `score` in `[0, 1]`
- **WHEN** `PlaygroundPage` renders the results
- **THEN** each hit displays a percentage relevance badge and normalized decimal (`0.000–1.000`), and `Min score` enforces `min=0`, `max=1`.

**Acceptance criteria**
- [ ] AC1: Retrieval result cards display `0%–100%` relevance percentages alongside `0.000–1.000` normalized scores, and `Min score` is bounded to `[0, 1]` (test: src/__tests__/corpusDetailsAndScores.test.jsx)

### Requirement: Document Details drawer and clean Corpus actions
`KnowledgeBasePage.jsx` MUST remove the per-row `Refresh / Re-index` button and replace `Inspect Chunks` with a `Document Details` drawer displaying metadata, O(1) embedding/chunk summary, and recent events via `GET /embedding/docs/{log_id}/details`.

#### Scenario: Admin opens Document Details from Corpus row
- **GIVEN** a document row in `KnowledgeBasePage`
- **WHEN** the user inspects the row actions and clicks `Document Details`
- **THEN** no per-row `Refresh / Re-index` button is present, and the `Document Details` drawer displays Overview, Embedding Summary (including `chunk_count`), Metadata & Labels, and Recent Events.

**Acceptance criteria**
- [ ] AC2: Corpus row actions omit `Refresh / Re-index` and open a `Document Details` drawer showing metadata, `chunk_count`, embedding config, and recent events (test: src/__tests__/corpusDetailsAndScores.test.jsx)

## Test Strategy
- `npm run build` verification in `rag-kb-ui` and browser E2E verification of `PlaygroundPage` score formatting and `KnowledgeBasePage` `Document Details` drawer.
