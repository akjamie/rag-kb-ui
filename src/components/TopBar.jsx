import { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Tooltip,
  Button,
  Chip,
  Tabs,
  Tab,
  Menu,
  MenuItem
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import { useTheme } from '../contexts/ThemeContext';
import UserAvatar from './UserAvatar';

const CHAT_UI_URL = import.meta.env.VITE_CHAT_UI_URL || 'http://127.0.0.1:5173';

function TopBar({ user }) {
  const { isDarkMode, toggleTheme } = useTheme();
  const [anchorEl, setAnchorEl] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const currentTab = ['/playground', '/events', '/api-spec'].includes(location.pathname)
    ? location.pathname
    : '/';

  const handleLogout = () => {
    setAnchorEl(null);
    localStorage.removeItem('user');
    window.location.reload();
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark' ? 'rgba(11, 17, 32, 0.85)' : 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(12px)',
        borderBottom: 1,
        borderColor: 'divider',
        color: 'text.primary'
      }}
    >
      <Toolbar sx={{ minHeight: 60, px: { xs: 2, md: 3 }, gap: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexGrow: 1 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: '8px',
              bgcolor: 'primary.main',
              color: '#fff',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <StorageOutlinedIcon sx={{ fontSize: 18 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.15 }}>
              Knowledge Base Studio
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: 'text.secondary', fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}
            >
              BAAI/bge-m3 · rag_docs_bge_m3
            </Typography>
          </Box>
          <Chip
            size="small"
            label="KB Console"
            color="primary"
            variant="outlined"
            sx={{ ml: 1, display: { xs: 'none', sm: 'inline-flex' }, height: 22, fontSize: '0.72rem' }}
          />
        </Box>

        <Tabs
          value={currentTab}
          onChange={(_, nextPath) => navigate(nextPath)}
          textColor="primary"
          indicatorColor="primary"
          sx={{
            minHeight: 40,
            '& .MuiTab-root': { minHeight: 40, py: 0.5, px: 1.5, fontSize: '0.84rem', fontWeight: 600 }
          }}
        >
          <Tab label="Corpus" value="/" />
          <Tab label="Playground" value="/playground" />
          <Tab label="Events" value="/events" />
          <Tab label="API Spec" value="/api-spec" />
        </Tabs>

        <Button
          component="a"
          href={CHAT_UI_URL}
          target="_blank"
          rel="noopener noreferrer"
          size="small"
          variant="outlined"
          endIcon={<OpenInNewIcon sx={{ fontSize: 15 }} />}
          sx={{ borderColor: 'divider', color: 'text.primary' }}
        >
          Open Chatbot
        </Button>

        <Tooltip title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          <IconButton onClick={toggleTheme} size="small" aria-label="Toggle color theme">
            {isDarkMode ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>

        <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} size="small" aria-label="Account menu">
          <UserAvatar name={user?.name || 'User'} />
        </IconButton>
        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
          <MenuItem disabled sx={{ fontSize: '0.8rem', opacity: 0.8 }}>
            User: {user?.name || user?.id || 'admin'}
          </MenuItem>
          <MenuItem onClick={handleLogout}>Sign out</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}

export default TopBar;
