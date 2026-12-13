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
  Chip,
  Stack,
  Alert,
  Divider
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import docLogApi from '../services/api';

const MONO = 'var(--font-mono)';

const PRESETS = [
  {
    id: 'list_docs',
    label: 'List Documents (with search & filters)',
    method: 'GET',
    path: '/embedding/docs?page=1&page_size=10&search=',
    body: ''
  },
  {
    id: 'get_chunks',
    label: 'Inspect Document Chunks',
    method: 'GET',
    path: '/embedding/docs/01M9QQM3HXPH9KQT3MQHQBTWKW/chunks?page=1&page_size=10',
    body: ''
  },
  {
    id: 'update_metadata',
    label: 'Update Metadata & Cron Schedule',
    method: 'PATCH',
    path: '/embedding/docs/01M9QQM3HXPH9KQT3MQHQBTWKW/metadata',
    body: JSON.stringify(
      {
        owner: 'platform-ai',
        tier: 1,
        sensitivity: 'internal',
        refresh_cron: null
      },
      null,
      2
    )
  },
  {
    id: 'refresh_doc',
    label: 'Trigger Manual Refresh / Re-index',
    method: 'POST',
    path: '/embedding/docs/01M9QQM3HXPH9KQT3MQHQBTWKW/refresh',
    body: '{}'
  }
];

function PlaygroundPage({ user }) {
  const [presetId, setPresetId] = useState('list_docs');
  const [method, setMethod] = useState('GET');
  const [path, setPath] = useState(PRESETS[0].path);
  const [userIdHeader, setUserIdHeader] = useState(user?.id || 'admin');
  const [bodyText, setBodyText] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const baseUrl = import.meta.env.VITE_DOC_LOG_API_URL || 'http://localhost:8001';

  const handlePresetChange = (id) => {
    setPresetId(id);
    const found = PRESETS.find((p) => p.id === id);
    if (found) {
      setMethod(found.method);
      setPath(found.path);
      setBodyText(found.body);
      setResult(null);
    }
  };

  const curlSnippet = (() => {
    const parts = [`curl -X ${method}`, `-H "X-User-Id: ${userIdHeader}"`];
    if (['POST', 'PATCH', 'PUT'].includes(method) && bodyText.trim()) {
      parts.push('-H "Content-Type: application/json"');
      parts.push(`-d '${bodyText.replace(/\s+/g, ' ').trim()}'`);
    }
    parts.push(`"${baseUrl}${path}"`);
    return parts.join(' \\\n  ');
  })();

  const handleRun = async () => {
    setRunning(true);
    setResult(null);
    const started = performance.now();
    try {
      let parsedBody;
      if (['POST', 'PATCH', 'PUT'].includes(method) && bodyText.trim()) {
        parsedBody = JSON.parse(bodyText);
      }
      const response = await docLogApi.request({
        method,
        url: path,
        data: parsedBody,
        headers: { 'X-User-Id': userIdHeader }
      });
      setResult({
        ok: true,
        status: response.status,
        durationMs: Math.round(performance.now() - started),
        data: response.data
      });
    } catch (err) {
      setResult({
        ok: false,
        status: err?.response?.status || 'ERR',
        durationMs: Math.round(performance.now() - started),
        data: err?.response?.data || { error: err.message }
      });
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
        <Typography variant="h5">KB API Playground</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Test live requests against <code style={{ fontFamily: MONO }}>{baseUrl}</code> and copy ready-to-use <code style={{ fontFamily: MONO }}>curl</code> snippets.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          gap: 2.5,
          alignItems: 'start'
        }}
      >
        {/* Request Builder */}
        <Paper sx={{ p: 2.5 }}>
          <Stack spacing={2}>
            <FormControl size="small" fullWidth>
              <InputLabel>Endpoint Preset</InputLabel>
              <Select
                label="Endpoint Preset"
                value={presetId}
                onChange={(e) => handlePresetChange(e.target.value)}
              >
                {PRESETS.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <FormControl size="small" sx={{ minWidth: 110 }}>
                <InputLabel>Method</InputLabel>
                <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
                  <MenuItem value="GET">GET</MenuItem>
                  <MenuItem value="POST">POST</MenuItem>
                  <MenuItem value="PATCH">PATCH</MenuItem>
                  <MenuItem value="DELETE">DELETE</MenuItem>
                </Select>
              </FormControl>
              <TextField
                size="small"
                label="Endpoint Path"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                fullWidth
                InputProps={{ sx: { fontFamily: MONO, fontSize: '0.82rem' } }}
              />
            </Stack>

            <TextField
              size="small"
              label="X-User-Id Header"
              value={userIdHeader}
              onChange={(e) => setUserIdHeader(e.target.value)}
              fullWidth
              InputProps={{ sx: { fontFamily: MONO, fontSize: '0.82rem' } }}
            />

            {['POST', 'PATCH', 'PUT'].includes(method) && (
              <TextField
                size="small"
                label="JSON Request Body"
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                multiline
                minRows={6}
                fullWidth
                InputProps={{ sx: { fontFamily: MONO, fontSize: '0.8rem' } }}
              />
            )}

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
                variant="contained"
                startIcon={<PlayArrowIcon />}
                onClick={handleRun}
                disabled={running}
              >
                {running ? 'Sending...' : 'Send Request'}
              </Button>
            </Stack>

            <Divider />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: 'block', mb: 0.75 }}>
                Generated curl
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
                  fontSize: '0.75rem',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all'
                }}
              >
                {curlSnippet}
              </Box>
            </Box>
          </Stack>
        </Paper>

        {/* Response Viewer */}
        <Paper sx={{ p: 2.5, minHeight: 360 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Response
            </Typography>
            {result && (
              <Stack direction="row" spacing={1}>
                <Chip
                  size="small"
                  label={`HTTP ${result.status}`}
                  color={result.ok ? 'success' : 'error'}
                  sx={{ fontFamily: MONO }}
                />
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${result.durationMs} ms`}
                  sx={{ fontFamily: MONO, fontVariantNumeric: 'tabular-nums' }}
                />
              </Stack>
            )}
          </Box>

          {!result ? (
            <Alert severity="info" variant="outlined">
              Select a preset or customize a path and click <strong>Send Request</strong> to inspect live KB API output.
            </Alert>
          ) : (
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
                maxHeight: 480,
                overflowY: 'auto'
              }}
            >
              {JSON.stringify(result.data, null, 2)}
            </Box>
          )}
        </Paper>
      </Box>
    </Container>
  );
}

export default PlaygroundPage;
