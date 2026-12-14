import { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormControlLabel,
  Switch,
  Chip,
  Stack,
  Alert,
  Divider,
  Skeleton
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { searchKnowledgeBase } from '../services/api';

const MONO = 'var(--font-mono)';

function PlaygroundPage() {
  const [query, setQuery] = useState('Which reranker model and Qdrant collection does Acme Inference use?');
  const [mode, setMode] = useState('hybrid');
  const [topK, setTopK] = useState(5);
  const [minScore, setMinScore] = useState(0);
  const [rerank, setRerank] = useState(true);
  const [labelsInput, setLabelsInput] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showRawJson, setShowRawJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const baseUrl = import.meta.env.VITE_DOC_LOG_API_URL || 'http://localhost:8001';

  const parsedLabels = labelsInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const requestPayload = {
    query: query.trim(),
    mode,
    top_k: Number(topK) || 5,
    rerank,
    min_score: Number(minScore) || 0,
    ...(parsedLabels.length > 0 ? { filters: { labels: parsedLabels } } : {}),
    explain: true
  };

  const curlSnippet = `curl -X POST \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(requestPayload)}' \\\n  "${baseUrl}/embedding/search"`;

  const handleRunSearch = async (e) => {
    e?.preventDefault();
    if (!query.trim()) {
      setError('Search query must not be empty.');
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const data = await searchKnowledgeBase(requestPayload);
      setResult(data);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : err?.message || 'Search failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleCopyCurl = () => {
    navigator.clipboard?.writeText(curlSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3.5 }}>
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Typography variant="h5">KB Retrieval Playground</Typography>
          <Chip size="small" label="Read-Only" color="success" variant="outlined" />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Test read-only retrieval against <code style={{ fontFamily: MONO }}>{baseUrl}/embedding/search</code> using Hybrid, Semantic, or Sparse search with cross-encoder reranking and label filters.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '420px 1fr' },
          gap: 2.5,
          alignItems: 'start'
        }}
      >
        {/* Read-Only Search Controls */}
        <Paper component="form" onSubmit={handleRunSearch} sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              size="small"
              label="Search Query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              multiline
              minRows={3}
              fullWidth
            />

            <FormControl size="small" fullWidth>
              <InputLabel>Retrieval Mode</InputLabel>
              <Select label="Retrieval Mode" value={mode} onChange={(e) => setMode(e.target.value)}>
                <MenuItem value="hybrid">Hybrid (Dense + Sparse RRF)</MenuItem>
                <MenuItem value="semantic">Semantic (Dense bge-m3)</MenuItem>
                <MenuItem value="sparse">Sparse (Keyword / Lexical)</MenuItem>
              </Select>
            </FormControl>

            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="Top K"
                type="number"
                inputProps={{ min: 1, max: 50 }}
                value={topK}
                onChange={(e) => setTopK(e.target.value)}
                fullWidth
              />
              <TextField
                size="small"
                label="Min Score"
                type="number"
                inputProps={{ min: 0, max: 1, step: 0.05 }}
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
                fullWidth
              />
            </Stack>

            <TextField
              size="small"
              label="Filter by Labels (comma-separated)"
              placeholder="e.g. domain:rag, prod"
              value={labelsInput}
              onChange={(e) => setLabelsInput(e.target.value)}
              fullWidth
            />

            <FormControlLabel
              control={<Switch checked={rerank} onChange={(e) => setRerank(e.target.checked)} />}
              label="Enable Cross-Encoder Reranking (bge-reranker-v2-m3)"
            />

            <Stack direction="row" spacing={1.25} justifyContent="flex-end">
              <Button
                variant="outlined"
                startIcon={<ContentCopyIcon />}
                onClick={handleCopyCurl}
                sx={{ borderColor: 'divider', color: 'text.primary' }}
              >
                {copied ? 'Copied curl' : 'Copy curl'}
              </Button>
              <Button
                type="submit"
                variant="contained"
                startIcon={<SearchIcon />}
                disabled={running}
              >
                {running ? 'Searching...' : 'Run Search'}
              </Button>
            </Stack>

            <Divider />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.75 }}>
                Read-Only curl
              </Typography>
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 1.5,
                  borderRadius: '8px',
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                  fontFamily: MONO,
                  fontSize: '0.73rem',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all'
                }}
              >
                {curlSnippet}
              </Box>
            </Box>
          </Stack>
        </Paper>

        {/* Ranked Hits / Results Viewer */}
        <Paper sx={{ p: 2.5, minHeight: 380 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 2 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Retrieval Results
            </Typography>
            {result && (
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip size="small" color="success" label={`${result.total_hits} hits`} sx={{ fontFamily: MONO }} />
                <Chip size="small" variant="outlined" label={result.mode} sx={{ fontFamily: MONO }} />
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${result.timing_ms} ms`}
                  sx={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}
                />
                <Button size="small" onClick={() => setShowRawJson((p) => !p)}>
                  {showRawJson ? 'Cards' : 'Raw JSON'}
                </Button>
              </Stack>
            )}
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {!result && !error && !running ? (
            <Alert severity="info" variant="outlined">
              Choose a retrieval mode (<strong>Hybrid</strong>, <strong>Semantic</strong>, or <strong>Sparse</strong>) and click <strong>Run Search</strong> to inspect ranked chunks and scores.
            </Alert>
          ) : running ? (
            <Stack spacing={1.5}>
              <Skeleton variant="rounded" height={96} />
              <Skeleton variant="rounded" height={96} />
            </Stack>
          ) : result && showRawJson ? (
            <Box
              component="pre"
              data-testid="playground-response"
              sx={{
                m: 0,
                p: 1.75,
                borderRadius: '10px',
                bgcolor: 'background.default',
                border: '1px solid',
                borderColor: 'divider',
                fontFamily: MONO,
                fontSize: '0.76rem',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                maxHeight: 520,
                overflowY: 'auto'
              }}
            >
              {JSON.stringify(result, null, 2)}
            </Box>
          ) : result && result.hits.length === 0 ? (
            <Alert severity="warning" variant="outlined">
              No chunks matched your query/filters. Try lowering Min Score or switching retrieval mode.
            </Alert>
          ) : result ? (
            <Stack spacing={1.5} data-testid="playground-response">
              {result.hits.map((hit, idx) => (
                <Paper key={hit.chunk_id || idx} sx={{ p: 2, bgcolor: 'background.default' }}>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                    <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip size="small" color="primary" label={`#${idx + 1}`} sx={{ fontFamily: MONO }} />
                      <Typography variant="body2" fontWeight={700}>
                        {hit.source || hit.doc_id}
                      </Typography>
                      {(hit.labels || []).map((lbl) => (
                        <Chip key={lbl} size="small" label={lbl} variant="outlined" />
                      ))}
                    </Stack>
                    <Stack direction="row" spacing={0.75} flexWrap="wrap">
                      {(() => {
                        const rawScore = Number(hit.score || 0);
                        const normScore = Math.max(0, Math.min(1, rawScore));
                        const pct = Math.round(normScore * 100);
                        return (
                          <Chip
                            size="small"
                            label={`${pct}% match (${normScore.toFixed(3)})`}
                            color={pct >= 70 ? 'success' : pct >= 40 ? 'primary' : 'default'}
                            variant="outlined"
                            sx={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}
                          />
                        );
                      })()}
                      {hit.vector_score !== null && hit.vector_score !== undefined && (
                        <Chip
                          size="small"
                          label={`retrieval: ${Number(hit.vector_score).toFixed(3)}`}
                          variant="outlined"
                          sx={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}
                        />
                      )}
                    </Stack>
                  </Box>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {hit.content}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          ) : null}
        </Paper>
      </Box>
    </Container>
  );
}

export default PlaygroundPage;
