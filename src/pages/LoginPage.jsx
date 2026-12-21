import { useState, useEffect, useRef } from 'react';
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  Alert,
  Chip,
  ToggleButtonGroup,
  ToggleButton
} from '@mui/material';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import { getAuthConfig } from '../services/api';
import { completeOidcCallback, startOidcLogin } from '../services/oidcAuth';

const DOC_LOG_API_URL = import.meta.env.VITE_DOC_LOG_API_URL || 'http://127.0.0.1:8001';

function LoginPage() {
  const [authCfg, setAuthCfg] = useState({ auth_mode: 'demo', oidc_enabled: false });
  const [name, setName] = useState('Team user');
  const [role, setRole] = useState('admin');
  const [error, setError] = useState('');
  const callbackHandledRef = useRef(false);

  useEffect(() => {
    getAuthConfig()
      .then(async (cfg) => {
        setAuthCfg(cfg);
        if (cfg.oidc_enabled && window.location.search.includes('code=') && !callbackHandledRef.current) {
          callbackHandledRef.current = true;
          try {
            const userObj = await completeOidcCallback(cfg, DOC_LOG_API_URL, '/login');
            if (userObj) {
              window.location.href = '/';
            }
          } catch (cbErr) {
            setError(cbErr.message || 'OIDC callback failed.');
          }
        }
      })
      .catch(() => setAuthCfg({ auth_mode: 'demo', oidc_enabled: false }));
  }, []);

  const handleDemoLogin = (e) => {
    e.preventDefault();
    const trimmed = name.trim() || 'Team user';
    const userObj = {
      id: trimmed.toLowerCase().replace(/\s+/g, '-'),
      username: trimmed,
      name: trimmed,
      role,
      auth_mode: 'demo'
    };
    try {
      localStorage.removeItem('token');
      localStorage.setItem('user', JSON.stringify(userObj));
      window.location.href = '/';
    } catch {
      setError('Failed to save session.');
    }
  };

  const handleOidcLogin = async () => {
    try {
      await startOidcLogin(authCfg, '/login');
    } catch (err) {
      setError(err.message || 'Failed to start OIDC login.');
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        p: 2
      }}
    >
      <Paper
        component="form"
        onSubmit={handleDemoLogin}
        sx={{
          p: 4,
          width: '100%',
          maxWidth: 420,
          borderRadius: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 2.25
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '10px',
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <GridViewOutlinedIcon sx={{ fontSize: 20 }} />
          </Box>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Knowledge Studio
            </Typography>
            <Typography variant="caption" color="text.secondary">
              KB Console · RAG Workspace
            </Typography>
          </Box>
          <Chip
            size="small"
            label={authCfg.oidc_enabled ? 'OIDC SSO' : 'POC Demo'}
            color="primary"
            variant="outlined"
          />
        </Box>

        {error && <Alert severity="error">{error}</Alert>}

        {authCfg.oidc_enabled ? (
          <Button
            type="button"
            variant="contained"
            fullWidth
            size="large"
            onClick={handleOidcLogin}
          >
            Continue with SSO (OIDC)
          </Button>
        ) : (
          <>
            <TextField
              label="Display name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              size="small"
              fullWidth
            />
            <Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.75, fontWeight: 600 }}>
                Role (API RBAC)
              </Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                value={role}
                onChange={(_, val) => val && setRole(val)}
              >
                <ToggleButton value="admin">Admin (Read + Write)</ToggleButton>
                <ToggleButton value="member">Member (Read-only)</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <Button type="submit" variant="contained" fullWidth size="large">
              Enter Knowledge Studio
            </Button>
          </>
        )}
      </Paper>
    </Box>
  );
}

export default LoginPage;
