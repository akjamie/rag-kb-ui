import { useState, useEffect, useCallback } from 'react';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  Alert,
  Skeleton,
  Stack
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { getEvents } from '../services/api';

const LEVEL_COLOR = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error'
};

function EventsPage() {
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [levelFilter, setLevelFilter] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('');
  const [logIdFilter, setLogIdFilter] = useState('');
  const [debouncedLogId, setDebouncedLogId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedLogId(logIdFilter.trim()), 300);
    return () => clearTimeout(t);
  }, [logIdFilter]);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEvents({
        page: page + 1,
        page_size: rowsPerPage,
        level: levelFilter,
        event_type: eventTypeFilter,
        log_id: debouncedLogId,
        days: 30
      });
      setEvents(data.items || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err?.response?.data?.detail || err?.message || 'Failed to load KB events.');
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, levelFilter, eventTypeFilter, debouncedLogId]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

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
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Typography variant="h5">KB Ingestion &amp; Governance Events</Typography>
            <Chip size="small" label="30-day retention" color="primary" variant="outlined" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Structured lifecycle events (ingest queued, completed, failed, quarantined, refresh, metadata updates).
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={fetchEvents}
          disabled={loading}
          sx={{ borderColor: 'divider', color: 'text.primary' }}
        >
          Refresh
        </Button>
      </Box>

      <Paper sx={{ p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            size="small"
            label="Filter by Document ID (log_id)"
            placeholder="e.g. 01M9QQM3HXPH9KQT3MQHQBTWKW"
            value={logIdFilter}
            onChange={(e) => {
              setPage(0);
              setLogIdFilter(e.target.value);
            }}
            sx={{ flexGrow: 1 }}
            InputProps={{ sx: { fontFamily: 'var(--font-mono)' } }}
          />
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Event Type</InputLabel>
            <Select
              label="Event Type"
              value={eventTypeFilter}
              onChange={(e) => {
                setPage(0);
                setEventTypeFilter(e.target.value);
              }}
            >
              <MenuItem value="">All Events</MenuItem>
              <MenuItem value="INGEST_QUEUED">INGEST_QUEUED</MenuItem>
              <MenuItem value="INGEST_COMPLETED">INGEST_COMPLETED</MenuItem>
              <MenuItem value="INGEST_FAILED">INGEST_FAILED</MenuItem>
              <MenuItem value="INGEST_QUARANTINED">INGEST_QUARANTINED</MenuItem>
              <MenuItem value="REFRESH_QUEUED">REFRESH_QUEUED</MenuItem>
              <MenuItem value="METADATA_UPDATED">METADATA_UPDATED</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Level</InputLabel>
            <Select
              label="Level"
              value={levelFilter}
              onChange={(e) => {
                setPage(0);
                setLevelFilter(e.target.value);
              }}
            >
              <MenuItem value="">All Levels</MenuItem>
              <MenuItem value="INFO">INFO</MenuItem>
              <MenuItem value="WARNING">WARNING</MenuItem>
              <MenuItem value="ERROR">ERROR</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" onClick={fetchEvents}>
              Retry
            </Button>
          }
        >
          {typeof error === 'string' ? error : JSON.stringify(error)}
        </Alert>
      )}

      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Time</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Level</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Event</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Document</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Message</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Actor</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton height={32} />
                    </TableCell>
                  </TableRow>
                ))
              ) : events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} sx={{ py: 5, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      No events recorded in the last 30 days matching your filters.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>
                        {new Date(ev.created_at).toLocaleString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={ev.level}
                        color={LEVEL_COLOR[ev.level] || 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={ev.event_type} variant="outlined" sx={{ fontFamily: 'var(--font-mono)' }} />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 220 }}>
                      <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ev.source || ev.log_id || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 420 }}>
                      <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
                        {ev.message}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {ev.actor || 'system'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, next) => setPage(next)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>
    </Container>
  );
}

export default EventsPage;
