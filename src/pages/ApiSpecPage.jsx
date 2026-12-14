import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Chip,
  Stack,
  Alert,
  Button,
  Divider
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import docLogApi from '../services/api';

const MONO = 'var(--font-mono)';

const ENDPOINT_CATALOG = [
  {
    method: 'POST',
    path: '/embedding/search',
    summary: 'Read-only retrieval search supporting hybrid (dense+sparse RRF), semantic, sparse, reranking, and label filters.',
    params: 'JSON: { query, mode: "hybrid"|"semantic"|"sparse", top_k, rerank, min_score, filters: { labels, tier, sensitivity, source_type }, explain }',
    example: 'curl -X POST -H "Content-Type: application/json" -d \'{"query":"Acme reranker","mode":"hybrid","top_k":5,"rerank":true}\' http://localhost:8001/embedding/search'
  },
  {
    method: 'GET',
    path: '/embedding/events',
    summary: 'List structured KB ingestion/governance events (30-day retention).',
    params: 'Query: page, page_size, log_id, level (INFO|WARNING|ERROR), event_type, days (1..30)',
    example: 'curl "http://localhost:8001/embedding/events?page=1&page_size=20&days=30"'
  },
  {
    method: 'GET',
    path: '/embedding/docs',
    summary: 'List indexed documents with pagination, search (ID or source), status, and source_type filters.',
    params: 'page, page_size, search, status, source_type',
    example: 'curl -H "X-User-Id: admin" "http://localhost:8001/embedding/docs?page=1&page_size=10&search=e2e"'
  },
  {
    method: 'POST',
    path: '/embedding/docs/upload',
    summary: 'Ingest a file (.pdf, .txt, .docx, .csv, .json), web_page URL, confluence URL, or knowledge_snippet.',
    params: 'Header: X-User-Id | Form: category (file|web_page|confluence|knowledge_snippet), file|url|content',
    example: 'curl -X POST -H "X-User-Id: admin" -F "category=file" -F "file=@policy.txt" http://localhost:8001/embedding/docs/upload'
  },
  {
    method: 'GET',
    path: '/embedding/docs/{log_id}/chunks',
    summary: 'Retrieve indexed Qdrant chunks (parent/child) for a specific document log_id.',
    params: 'Path: log_id | Query: page, page_size | Header: X-User-Id',
    example: 'curl -H "X-User-Id: admin" http://localhost:8001/embedding/docs/01M9QQM3HXPH9KQT3MQHQBTWKW/chunks'
  },
  {
    method: 'PATCH',
    path: '/embedding/docs/{log_id}/metadata',
    summary: 'Update governance metadata (owner, tier, sensitivity) and refresh_cron (web_page & confluence only).',
    params: 'Header: X-User-Id | JSON: { owner, tier, sensitivity, refresh_cron }',
    example: 'curl -X PATCH -H "X-User-Id: admin" -H "Content-Type: application/json" -d \'{"owner":"platform-ai","tier":1,"refresh_cron":"0 */6 * * *"}\' http://localhost:8001/embedding/docs/{log_id}/metadata'
  },
  {
    method: 'POST',
    path: '/embedding/docs/{log_id}/refresh',
    summary: 'Queue an existing document for immediate re-indexing / refresh.',
    params: 'Path: log_id | Header: X-User-Id',
    example: 'curl -X POST -H "X-User-Id: admin" http://localhost:8001/embedding/docs/{log_id}/refresh'
  },
  {
    method: 'DELETE',
    path: '/embedding/docs/{log_id}',
    summary: 'Delete a document log and its vectors/graph nodes from Qdrant and Neo4j.',
    params: 'Path: log_id',
    example: 'curl -X DELETE http://localhost:8001/embedding/docs/{log_id}'
  }
];

const METHOD_COLOR = {
  GET: 'info',
  POST: 'success',
  PATCH: 'warning',
  DELETE: 'error'
};

function ApiSpecPage() {
  const baseUrl = import.meta.env.VITE_DOC_LOG_API_URL || 'http://localhost:8001';
  const [openApiStatus, setOpenApiStatus] = useState('loading');
  const [openApiInfo, setOpenApiInfo] = useState(null);
  const [copiedPath, setCopiedPath] = useState(null);

  useEffect(() => {
    let active = true;
    docLogApi
      .get('/openapi.json')
      .then((res) => {
        if (!active) return;
        setOpenApiInfo(res.data);
        setOpenApiStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setOpenApiStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (key, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedPath(key);
    setTimeout(() => setCopiedPath(null), 1500);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3.5 }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3
        }}
      >
        <Box>
          <Typography variant="h5">Knowledge Base API Specification</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Integration contract for external pipelines, ingestion jobs, and governance automation.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25}>
          <Button
            component="a"
            href={`${baseUrl}/docs`}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            size="small"
            endIcon={<OpenInNewIcon sx={{ fontSize: 15 }} />}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
          >
            Swagger UI
          </Button>
          <Button
            component="a"
            href={`${baseUrl}/openapi.json`}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            size="small"
            endIcon={<OpenInNewIcon sx={{ fontSize: 15 }} />}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
          >
            openapi.json
          </Button>
        </Stack>
      </Box>

      {/* Connection & Schema Banner */}
      <Paper sx={{ p: 2.25, mb: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              Base URL &amp; Required Header
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: MONO, mt: 0.5 }}>
              {baseUrl} · Header: X-User-Id: &lt;user_id&gt;
            </Typography>
          </Box>
          <Chip
            size="small"
            color={openApiStatus === 'ready' ? 'success' : openApiStatus === 'loading' ? 'default' : 'warning'}
            variant="outlined"
            label={
              openApiStatus === 'ready'
                ? `Live OpenAPI ${openApiInfo?.openapi || '3.x'} · ${Object.keys(openApiInfo?.paths || {}).length} paths`
                : openApiStatus === 'loading'
                ? 'Checking /openapi.json...'
                : 'Offline Catalog (backend unreachable)'
            }
            sx={{ fontFamily: MONO }}
          />
        </Stack>
      </Paper>

      {openApiStatus === 'unavailable' && (
        <Alert severity="warning" sx={{ mb: 2.5 }}>
          Could not fetch live <code>{baseUrl}/openapi.json</code>; displaying the documented integration catalog below.
        </Alert>
      )}

      {/* Endpoint Cards */}
      <Stack spacing={2}>
        {ENDPOINT_CATALOG.map((ep) => {
          const key = `${ep.method}:${ep.path}`;
          return (
            <Paper key={key} sx={{ p: 2.25 }}>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Chip
                    size="small"
                    label={ep.method}
                    color={METHOD_COLOR[ep.method] || 'default'}
                    sx={{ fontFamily: MONO, fontWeight: 700, minWidth: 68 }}
                  />
                  <Typography variant="subtitle2" sx={{ fontFamily: MONO, fontWeight: 700 }}>
                    {ep.path}
                  </Typography>
                </Stack>
                <Button
                  size="small"
                  variant="text"
                  startIcon={<ContentCopyIcon sx={{ fontSize: 14 }} />}
                  onClick={() => handleCopy(key, ep.example)}
                >
                  {copiedPath === key ? 'Copied' : 'Copy curl'}
                </Button>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {ep.summary}
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: MONO, color: 'text.secondary', display: 'block', mb: 1.25 }}>
                {ep.params}
              </Typography>
              <Divider sx={{ mb: 1.25 }} />
              <Box
                component="pre"
                sx={{
                  m: 0,
                  p: 1.25,
                  borderRadius: '8px',
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                  fontFamily: MONO,
                  fontSize: '0.75rem',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all'
                }}
              >
                {ep.example}
              </Box>
            </Paper>
          );
        })}
      </Stack>
    </Container>
  );
}

export default ApiSpecPage;
