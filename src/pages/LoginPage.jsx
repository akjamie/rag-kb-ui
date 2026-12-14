import { useState, useEffect } from 'react';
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

function LoginPage() {
  const [authCfg, setAuthCfg] = useState({ auth_mode: 'demo', oidc_enabled: false });
  const [name, setName] = useState('Team user');
  const [role, setRole] = useState('admin');
  const [error, setError] = useState('');

  useEffect(() => {
    getAuthConfig()
      .then((cfg) => setAuthCfg(cfg))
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

  const handleOidcLogin = () => {
    if (!authCfg.authorization_endpoint || !authCfg.client_id) {
      setError('OIDC is enabled on the backend, but authorization_endpoint or client_id is missing.');
      return;
    }
    const redirectUri = `${window.location.origin}/login`;
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: authCfg.client_id,
      redirect_uri: redirectUri,
      scope: authCfg.scopes || 'openid profile email'
    });
    window.location.href = `${authCfg.authorization_endpoint}?${params.toString()}`;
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
