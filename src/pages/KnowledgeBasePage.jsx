import { useState, useEffect, useCallback, useRef } from 'react';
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
  IconButton,
  Tooltip,
  Alert,
  Skeleton,
  Drawer,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  Stack,
  InputAdornment
} from '@mui/material';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import SyncIcon from '@mui/icons-material/Sync';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import CloseIcon from '@mui/icons-material/Close';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import {
  getDocuments,
  uploadDocument,
  deleteDocument,
  getDocumentDetails,
  updateDocumentMetadata
} from '../services/api';

const STATUS_COLOR = {
  COMPLETED: 'success',
  INDEXED: 'success',
  PENDING: 'warning',
  PROCESSING: 'info',
  FAILED: 'error',
  QUARANTINED: 'error'
};

const supportsCronRefresh = (sourceType) =>
  ['web_page', 'confluence'].includes((sourceType || '').toLowerCase());

function formatApiError(err, fallback) {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (detail && typeof detail === 'object') {
    return detail.error_message || detail.message || JSON.stringify(detail);
  }
  return err?.message || fallback;
}

function KnowledgeBasePage({ user }) {
  const isAdmin = (user?.role || 'admin') === 'admin';
  const [docs, setDocs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceTypeFilter, setSourceTypeFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [banner, setBanner] = useState(null);

  // Chunk drawer state
  const [chunkDrawerOpen, setChunkDrawerOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [chunksLoading, setChunksLoading] = useState(false);
  const [chunksError, setChunksError] = useState(null);

  // Upload dialog state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [category, setCategory] = useState('file');
  const [selectedFile, setSelectedFile] = useState(null);
  const [urlInput, setUrlInput] = useState('');
  const [snippetTitle, setSnippetTitle] = useState('');
  const [snippetContent, setSnippetContent] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // Metadata & Cron dialog state
  const [metaTarget, setMetaTarget] = useState(null);
  const [metaOwner, setMetaOwner] = useState('');
  const [metaTier, setMetaTier] = useState('');
  const [metaSensitivity, setMetaSensitivity] = useState('internal');
  const [metaCron, setMetaCron] = useState('');
  const [metaLabels, setMetaLabels] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaError, setMetaError] = useState(null);
  const [refreshingId, setRefreshingId] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchSeqRef = useRef(0);

  const fetchDocs = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const data = await getDocuments({
        page: page + 1,
        page_size: rowsPerPage,
        search: debouncedSearch,
        status: statusFilter,
        source_type: sourceTypeFilter
      });
      if (seq !== fetchSeqRef.current) return;
      const items = data.items || data.documents || data.logs || [];
      setDocs(items);
      setTotalCount(data.total ?? data.total_count ?? items.length);
      setError(null);
    } catch (err) {
      if (seq !== fetchSeqRef.current) return;
      setError(formatApiError(err, 'Unable to reach Knowledge Base service (:8001).'));
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [page, rowsPerPage, debouncedSearch, statusFilter, sourceTypeFilter]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleOpenDetails = async (doc) => {
    setSelectedDoc(doc);
    setChunkDrawerOpen(true);
    setChunks([]);
    setChunksError(null);
    setChunksLoading(true);
    try {
      const data = await getDocumentDetails(doc.id);
      setChunks(data);
    } catch (err) {
      setChunksError(formatApiError(err, 'Failed to load document details.'));
    } finally {
      setChunksLoading(false);
    }
  };

  const handleUploadSubmit = async () => {
    setUploadError(null);
    const formData = new FormData();
    formData.append('category', category);

    if (category === 'file') {
      if (!selectedFile) {
        setUploadError('Please select a file (.pdf, .txt, .docx, .csv, .json).');
        return;
      }
      formData.append('file', selectedFile);
    } else if (category === 'knowledge_snippet') {
      if (!snippetContent.trim()) {
        setUploadError('Snippet content is required.');
        return;
      }
      formData.append('title', snippetTitle.trim() || 'Untitled Snippet');
      formData.append('content', snippetContent.trim());
    } else {
      if (!urlInput.trim()) {
        setUploadError('A valid http:// or https:// URL is required.');
        return;
      }
      formData.append('url', urlInput.trim());
    }

    setUploading(true);
    try {
      const res = await uploadDocument(formData);
      setUploadOpen(false);
      setSelectedFile(null);
      setUrlInput('');
      setSnippetTitle('');
      setSnippetContent('');
      setBanner({
        severity: 'success',
        text: res?.message || 'Document queued for indexing.'
      });
      fetchDocs();
    } catch (err) {
      setUploadError(formatApiError(err, 'Upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDocument(deleteTarget.id);
      setBanner({
        severity: 'success',
        text: `Deleted "${deleteTarget.source}" from knowledge base.`
      });
      setDeleteTarget(null);
      fetchDocs();
    } catch (err) {
      setDeleteError(formatApiError(err, 'Failed to delete document.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleRefreshDoc = async (doc) => {
    setRefreshingId(doc.id);
    try {
      const res = await refreshDocument(doc.id);
      setBanner({
        severity: 'success',
        text: res?.message || `Queued "${doc.source}" for refresh.`
      });
      fetchDocs();
    } catch (err) {
      setBanner({
        severity: 'error',
        text: formatApiError(err, 'Failed to queue document refresh.')
      });
    } finally {
      setRefreshingId(null);
    }
  };

  const handleOpenMetadata = (doc) => {
    setMetaTarget(doc);
    setMetaError(null);
    setMetaOwner(doc.owner || '');
    setMetaTier(doc.tier !== null && doc.tier !== undefined ? String(doc.tier) : '');
    setMetaSensitivity(doc.sensitivity || 'internal');
    setMetaCron(doc.refresh_cron || '');
    setMetaLabels(Array.isArray(doc.labels) ? doc.labels.join(', ') : '');
  };

  const handleSaveMetadata = async () => {
    if (!metaTarget) return;
    setSavingMeta(true);
    setMetaError(null);
    try {
      const parsedLabels = metaLabels
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateDocumentMetadata(metaTarget.id, {
        owner: metaOwner.trim() || null,
        tier: metaTier ? parseInt(metaTier, 10) : null,
        sensitivity: metaSensitivity || null,
        refresh_cron: supportsCronRefresh(metaTarget.source_type)
          ? metaCron.trim() || null
          : null,
        labels: parsedLabels
      });
      setBanner({
        severity: 'success',
        text: `Updated metadata & refresh schedule for "${metaTarget.source}".`
      });
      setMetaTarget(null);
      fetchDocs();
    } catch (err) {
      setMetaError(formatApiError(err, 'Failed to update document metadata.'));
    } finally {
      setSavingMeta(false);
    }
  };

  const completedCount = docs.filter((d) =>
    ['COMPLETED', 'INDEXED'].includes((d.status || '').toUpperCase())
  ).length;
  const pendingCount = docs.filter((d) =>
    ['PENDING', 'PROCESSING'].includes((d.status || '').toUpperCase())
  ).length;
  const failedCount = docs.filter((d) =>
    ['FAILED', 'QUARANTINED'].includes((d.status || '').toUpperCase())
  ).length;

  return (
    <Container maxWidth="xl" sx={{ py: 3.5 }}>
      {/* Header Row */}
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
          <Typography variant="h5">Document corpus</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Ingest, inspect and manage the documents in your knowledge base.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchDocs}
            disabled={loading}
            sx={{ borderColor: 'divider', color: 'text.primary' }}
          >
            Refresh
          </Button>
          <Tooltip title={isAdmin ? '' : 'Admin role required'}>
            <span>
              <Button
                variant="contained"
                startIcon={<UploadFileOutlinedIcon />}
                disabled={!isAdmin}
                onClick={() => {
                  setUploadError(null);
                  setUploadOpen(true);
                }}
              >
                + Ingest document
              </Button>
            </span>
          </Tooltip>
        </Stack>
      </Box>

      {banner && (
        <Alert severity={banner.severity} onClose={() => setBanner(null)} sx={{ mb: 2.5 }}>
          {banner.text}
        </Alert>
      )}

      {/* KPI Strip */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3
        }}
      >
        {[
          {
            label: 'Total Indexed Records',
            value: totalCount,
            icon: <InsertDriveFileOutlinedIcon color="primary" fontSize="small" />
          },
          {
            label: 'Completed (Page)',
            value: completedCount,
            icon: <CheckCircleOutlineIcon color="success" fontSize="small" />
          },
          {
            label: 'Pending (Page)',
            value: pendingCount,
            icon: <HourglassEmptyIcon color="warning" fontSize="small" />
          },
          {
            label: 'Failed / Quarantined (Page)',
            value: failedCount,
            icon: <ErrorOutlineIcon color="error" fontSize="small" />
          }
        ].map((kpi) => (
          <Paper key={kpi.label} sx={{ p: 2.25 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {kpi.label}
              </Typography>
              {kpi.icon}
            </Box>
            <Typography
              variant="h5"
              sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}
            >
              {loading ? <Skeleton width={48} /> : kpi.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Filter Bar */}
      <Paper sx={{ p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField
            size="small"
            placeholder="Search by source path or ID..."
            value={search}
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
            sx={{ flexGrow: 1 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              )
            }}
          />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => {
                setPage(0);
                setStatusFilter(e.target.value);
              }}
            >
              <MenuItem value="">All Statuses</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
              <MenuItem value="INDEXED">Indexed</MenuItem>
              <MenuItem value="PENDING">Pending</MenuItem>
              <MenuItem value="PROCESSING">Processing</MenuItem>
              <MenuItem value="FAILED">Failed</MenuItem>
              <MenuItem value="QUARANTINED">Quarantined</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Source Type</InputLabel>
            <Select
              label="Source Type"
              value={sourceTypeFilter}
              onChange={(e) => {
                setPage(0);
                setSourceTypeFilter(e.target.value);
              }}
            >
              <MenuItem value="">All Types</MenuItem>
              <MenuItem value="text">Text</MenuItem>
              <MenuItem value="pdf">PDF</MenuItem>
              <MenuItem value="docx">DOCX</MenuItem>
              <MenuItem value="csv">CSV</MenuItem>
              <MenuItem value="json">JSON</MenuItem>
              <MenuItem value="web_page">Web Page</MenuItem>
              <MenuItem value="confluence">Confluence</MenuItem>
              <MenuItem value="knowledge_snippet">Snippet</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Paper>

      {/* Error State */}
      {error && (
        <Alert
          severity="error"
          sx={{ mb: 2.5 }}
          action={
            <Button color="inherit" size="small" onClick={fetchDocs}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Document Table */}
      <Paper sx={{ overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Source</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Labels &amp; Metadata</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Refresh Cron</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Modified</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <Skeleton height={34} />
                    </TableCell>
                  </TableRow>
                ))
              ) : docs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} sx={{ py: 6, textAlign: 'center' }}>
                    <InsertDriveFileOutlinedIcon
                      sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }}
                    />
                    <Typography variant="subtitle1" fontWeight={600}>
                      No documents found
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {search || statusFilter || sourceTypeFilter
                        ? 'No documents match your active search or filters.'
                        : 'Upload a supported document (.pdf, .txt, .docx, .csv, .json) to populate the vector store.'}
                    </Typography>
                    {search || statusFilter || sourceTypeFilter ? (
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('');
                          setSourceTypeFilter('');
                          setPage(0);
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : (
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<UploadFileOutlinedIcon />}
                        onClick={() => {
                          setUploadError(null);
                          setUploadOpen(true);
                        }}
                      >
                        Ingest Document
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                docs.map((doc) => {
                  const statusUpper = (doc.status || 'UNKNOWN').toUpperCase();
                  return (
                    <TableRow key={doc.id} hover>
                      <TableCell sx={{ maxWidth: 320 }}>
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                          title={doc.source}
                        >
                          {doc.source}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: 'var(--font-mono)', color: 'text.secondary', fontSize: '0.7rem' }}
                        >
                          {doc.id}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={doc.source_type || 'file'} variant="outlined" />
                      </TableCell>
                      <TableCell>
                        <Tooltip title={doc.error_message || statusUpper}>
                          <Chip
                            size="small"
                            label={statusUpper}
                            color={STATUS_COLOR[statusUpper] || 'default'}
                          />
                        </Tooltip>
                        {doc.error_message && (
                          <Typography
                            variant="caption"
                            color="error"
                            sx={{
                              display: 'block',
                              mt: 0.35,
                              maxWidth: 180,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                            title={doc.error_message}
                          >
                            {doc.error_message}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap alignItems="center">
                          {doc.tier && (
                            <Chip
                              size="small"
                              label={`Tier ${doc.tier}`}
                              variant="outlined"
                            />
                          )}
                          {doc.sensitivity && (
                            <Chip
                              size="small"
                              label={doc.sensitivity}
                              sx={{ bgcolor: 'action.hover', border: 'none' }}
                            />
                          )}
                          {Array.isArray(doc.labels) &&
                            doc.labels.map((lbl) => (
                              <Chip
                                key={lbl}
                                size="small"
                                label={lbl}
                                color="primary"
                                variant="outlined"
                              />
                            ))}
                          {!doc.tier && !doc.sensitivity && (!Array.isArray(doc.labels) || doc.labels.length === 0) && !doc.owner && (
                            <Typography variant="caption" color="text.disabled">—</Typography>
                          )}
                        </Stack>
                        {doc.owner && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                            Owner: {doc.owner}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {supportsCronRefresh(doc.source_type) ? (
                          <Chip
                            size="small"
                            label={doc.refresh_cron || 'Manual'}
                            color={doc.refresh_cron ? 'primary' : 'default'}
                            variant="outlined"
                            sx={{ fontFamily: doc.refresh_cron ? 'var(--font-mono)' : 'inherit' }}
                          />
                        ) : (
                          <Chip
                            size="small"
                            label="Static (N/A)"
                            variant="outlined"
                            sx={{ color: 'text.disabled', borderColor: 'divider' }}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography
                          variant="caption"
                          sx={{ fontFamily: 'var(--font-mono)', color: 'text.secondary', fontVariantNumeric: 'tabular-nums' }}
                        >
                          {doc.modified_at ? new Date(doc.modified_at).toLocaleString() : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Tooltip title={isAdmin ? 'Metadata & Refresh Schedule' : 'Admin role required'}>
                          <span>
                            <IconButton
                              size="small"
                              disabled={!isAdmin}
                              onClick={() => handleOpenMetadata(doc)}
                              aria-label={`Edit metadata for ${doc.source}`}
                            >
                              <TuneOutlinedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Document Details">
                          <IconButton
                            size="small"
                            onClick={() => handleOpenDetails(doc)}
                            aria-label={`Document details for ${doc.source}`}
                          >
                            <ViewAgendaOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={isAdmin ? 'Delete Document' : 'Admin role required'}>
                          <span>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={!isAdmin}
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(doc);
                              }}
                              aria-label={`Delete ${doc.source}`}
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={totalCount}
          page={page}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      </Paper>

      {/* Document Details Drawer */}
      <Drawer
        anchor="right"
        open={chunkDrawerOpen}
        onClose={() => setChunkDrawerOpen(false)}
        PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            <Typography variant="h6">Document Details</Typography>
            <Typography
              variant="caption"
              sx={{ fontFamily: 'var(--font-mono)', color: 'text.secondary' }}
            >
              {selectedDoc?.source} ({selectedDoc?.id})
            </Typography>
          </Box>
          <IconButton onClick={() => setChunkDrawerOpen(false)} aria-label="Close document details">
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider sx={{ mb: 2 }} />
        {chunksLoading ? (
          <Stack spacing={1.5}>
            <Skeleton height={90} />
            <Skeleton height={90} />
            <Skeleton height={90} />
          </Stack>
        ) : chunksError ? (
          <Alert severity="error">{chunksError}</Alert>
        ) : !chunks || Array.isArray(chunks) ? (
          <Alert severity="info">No details available for this document.</Alert>
        ) : (
          <Stack spacing={2} sx={{ overflowY: 'auto', pr: 0.5 }}>
            {/* Overview & Status */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.25 }}>
                Overview &amp; Status
              </Typography>
              <Stack spacing={0.75}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary">Status</Typography>
                  <Chip size="small" label={chunks.document?.status} color={STATUS_COLOR[chunks.document?.status] || 'default'} />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Typography variant="caption" color="text.secondary">Source type</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>{chunks.document?.source_type}</Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Typography variant="caption" color="text.secondary">Checksum</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all', textAlign: 'right' }}>
                    {chunks.document?.checksum || '—'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                  <Typography variant="caption" color="text.secondary">Modified</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {chunks.document?.modified_at ? new Date(chunks.document.modified_at).toLocaleString() : '—'}
                    {chunks.document?.modified_by ? ` (${chunks.document.modified_by})` : ''}
                  </Typography>
                </Box>
                {chunks.document?.error_message && (
                  <Alert severity="error" sx={{ mt: 1 }}>{chunks.document.error_message}</Alert>
                )}
              </Stack>
            </Paper>

            {/* Embedding & Vector Summary */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.25 }}>
                Embedding &amp; Vector Summary
              </Typography>
              <Stack spacing={0.75}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Collection</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {chunks.embedding?.collection_name}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Embedding model</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {chunks.embedding?.embedding_model}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Vector schema</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {chunks.embedding?.vector_schema}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Indexed chunks</Typography>
                  <Chip size="small" color="primary" variant="outlined" label={`${chunks.embedding?.chunk_count ?? 0} chunks`} />
                </Box>
              </Stack>
            </Paper>

            {/* Metadata & Labels */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.25 }}>
                Metadata &amp; Labels
              </Typography>
              <Stack spacing={0.75}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Owner / Sensitivity / Tier</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {chunks.document?.owner || '—'} · {chunks.document?.sensitivity || '—'} · {chunks.document?.tier ? `Tier ${chunks.document.tier}` : '—'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant="caption" color="text.secondary">Refresh cron</Typography>
                  <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)' }}>
                    {chunks.document?.refresh_cron || 'Static (N/A)'}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, pt: 0.5 }}>
                  {(chunks.document?.labels || []).length > 0 ? (
                    chunks.document.labels.map((lbl) => (
                      <Chip key={lbl} size="small" label={lbl} color="primary" variant="outlined" />
                    ))
                  ) : (
                    <Typography variant="caption" color="text.secondary">No labels assigned</Typography>
                  )}
                </Box>
              </Stack>
            </Paper>

            {/* Recent Events */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.25 }}>
                Recent Events
              </Typography>
              {(chunks.recent_events || []).length === 0 ? (
                <Typography variant="caption" color="text.secondary">No recent events recorded for this document.</Typography>
              ) : (
                <Stack spacing={1}>
                  {chunks.recent_events.map((ev) => (
                    <Box key={ev.id} sx={{ pb: 0.75, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Chip size="small" label={ev.event_type} variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'var(--font-mono)' }}>
                          {ev.created_at ? new Date(ev.created_at).toLocaleString() : ''}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                        {ev.message}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Paper>
          </Stack>
        )}
      </Drawer>

      {/* Ingest Document Modal */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Ingest Document to Knowledge Base</DialogTitle>
        <DialogContent dividers>
          {uploadError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {uploadError}
            </Alert>
          )}
          <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
            <InputLabel>Category</InputLabel>
            <Select
              label="Category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setUploadError(null);
              }}
            >
              <MenuItem value="file">File Upload (.pdf, .txt, .docx, .csv, .json)</MenuItem>
              <MenuItem value="web_page">Web Page URL</MenuItem>
              <MenuItem value="confluence">Confluence Page URL</MenuItem>
              <MenuItem value="knowledge_snippet">Knowledge Snippet</MenuItem>
            </Select>
          </FormControl>

          {category === 'file' ? (
            <Box
              sx={{
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 2,
                p: 3,
                textAlign: 'center'
              }}
            >
              <Button variant="outlined" component="label">
                Choose File
                <input
                  type="file"
                  hidden
                  accept=".pdf,.txt,.docx,.csv,.json"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </Button>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                {selectedFile
                  ? `Selected: ${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                  : 'Supported formats: .pdf, .txt, .docx, .csv, .json'}
              </Typography>
            </Box>
          ) : category === 'knowledge_snippet' ? (
            <Stack spacing={2}>
              <TextField
                size="small"
                label="Title"
                value={snippetTitle}
                onChange={(e) => setSnippetTitle(e.target.value)}
                fullWidth
              />
              <TextField
                size="small"
                label="Content (max 2000 chars)"
                value={snippetContent}
                onChange={(e) => setSnippetContent(e.target.value)}
                inputProps={{ maxLength: 2000 }}
                helperText={`${snippetContent.length} / 2000 characters`}
                multiline
                minRows={4}
                fullWidth
              />
            </Stack>
          ) : (
            <TextField
              size="small"
              label="Document URL"
              placeholder="https://..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              fullWidth
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)} disabled={uploading}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleUploadSubmit} disabled={uploading}>
            {uploading ? 'Uploading...' : 'Upload & Index'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete Document</DialogTitle>
        <DialogContent>
          {deleteError && (
            <Alert severity="error" sx={{ mb: 1.5 }}>
              {deleteError}
            </Alert>
          )}
          <Typography variant="body2">
            Remove <strong>{deleteTarget?.source}</strong> and its vectors from Qdrant and Neo4j?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={handleConfirmDelete} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Metadata & Refresh Schedule Modal */}
      <Dialog open={Boolean(metaTarget)} onClose={() => setMetaTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Document Metadata &amp; Refresh Schedule</DialogTitle>
        <DialogContent dividers>
          {metaError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {metaError}
            </Alert>
          )}
          {metaTarget && (
            <Stack spacing={2}>
              <Paper sx={{ p: 1.5, bgcolor: 'background.default' }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
                  System Metadata
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', display: 'block', mt: 0.5 }}>
                  ID: {metaTarget.id}
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', display: 'block', wordBreak: 'break-all' }}>
                  Checksum: {metaTarget.checksum}
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', display: 'block' }}>
                  Created: {metaTarget.created_at} ({metaTarget.created_by})
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'var(--font-mono)', display: 'block' }}>
                  Modified: {metaTarget.modified_at} ({metaTarget.modified_by})
                </Typography>
              </Paper>

              <TextField
                size="small"
                label="Owner"
                placeholder="e.g. platform-team"
                value={metaOwner}
                onChange={(e) => setMetaOwner(e.target.value)}
                fullWidth
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Tier</InputLabel>
                  <Select
                    label="Tier"
                    value={metaTier}
                    onChange={(e) => setMetaTier(e.target.value)}
                  >
                    <MenuItem value="">Unassigned</MenuItem>
                    <MenuItem value="1">Tier 1 (Critical)</MenuItem>
                    <MenuItem value="2">Tier 2 (Standard)</MenuItem>
                    <MenuItem value="3">Tier 3 (Reference)</MenuItem>
                  </Select>
                </FormControl>
                <FormControl size="small" fullWidth>
                  <InputLabel>Sensitivity</InputLabel>
                  <Select
                    label="Sensitivity"
                    value={metaSensitivity}
                    onChange={(e) => setMetaSensitivity(e.target.value)}
                  >
                    <MenuItem value="public">Public</MenuItem>
                    <MenuItem value="internal">Internal</MenuItem>
                    <MenuItem value="confidential">Confidential</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
              <TextField
                size="small"
                label="Labels / Tags"
                placeholder="e.g. domain:rag, team:ai, prod"
                helperText="Comma-separated labels for search filtering and integration"
                value={metaLabels}
                onChange={(e) => setMetaLabels(e.target.value)}
                fullWidth
              />
              <TextField
                size="small"
                label="Refresh Cron Schedule"
                disabled={!supportsCronRefresh(metaTarget.source_type)}
                placeholder={
                  supportsCronRefresh(metaTarget.source_type)
                    ? "e.g. 0 */6 * * * (leave empty for manual)"
                    : "Not available for static files or snippets"
                }
                helperText={
                  supportsCronRefresh(metaTarget.source_type)
                    ? "Standard 5-field cron (e.g. '0 */6 * * *' every 6h, '0 2 * * *' daily 02:00)"
                    : "Cron refresh is only supported for web_page and confluence sources."
                }
                value={supportsCronRefresh(metaTarget.source_type) ? metaCron : ''}
                onChange={(e) => setMetaCron(e.target.value)}
                fullWidth
                InputProps={{ sx: { fontFamily: 'var(--font-mono)' } }}
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setMetaTarget(null)} disabled={savingMeta}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSaveMetadata} disabled={savingMeta}>
            {savingMeta ? 'Saving...' : 'Save Metadata'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default KnowledgeBasePage;
