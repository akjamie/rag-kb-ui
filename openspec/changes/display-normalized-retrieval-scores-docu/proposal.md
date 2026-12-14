# Proposal: Display Normalized Retrieval Scores and Document Details Drawer

## Problem
1. Retrieval Playground displays raw negative/unbounded reranker logits and defaults `min_score` without clear `[0, 1]` / percentage guidance.
2. Corpus page includes a redundant per-row `Refresh / Re-index` action (despite supporting cron & manual upload) and an `Inspect Chunks` drawer that dumps raw chunks, scaling poorly for large documents.

## Solution
1. Update `PlaygroundPage.jsx` to display scores cleanly as relevance percentages (`0% – 100%`) alongside `0.000–1.000` normalized scores, with `Min score` bounded `0.0 – 1.0` (`step: 0.05`).
2. Remove the per-row `Refresh / Re-index` button in `KnowledgeBasePage.jsx` and replace `Inspect Chunks` with a `Document Details` drawer powered by `GET /embedding/docs/{log_id}/details` (Overview & Status, Embedding & Vector Summary with O(1) chunk count, Metadata & Labels, Recent Events).
