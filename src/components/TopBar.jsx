import { Box, Typography, IconButton, Tooltip, Chip } from '@mui/material';
import { useLocation } from 'react-router-dom';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import { useTheme } from '../contexts/ThemeContext';

const PAGE_TITLES = {
  '/': 'Corpus',
  '/playground': 'Playground',
  '/events': 'Events',
  '/api-spec': 'API Spec'
};

function TopBar() {
  const { isDarkMode, toggleTheme } = useTheme();
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'Corpus';

  return (
    <Box
      component="header"
      sx={{
        height: 54,
        px: { xs: 2, md: 3.5 },
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.85rem' }}>
          Knowledge Studio
        </Typography>
        <Typography variant="body2" sx={{ color: 'text.disabled', fontSize: '0.85rem' }}>
          /
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
          {pageTitle}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography
          variant="caption"
          sx={{
            color: 'text.secondary',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.75rem',
            display: { xs: 'none', sm: 'inline' }
          }}
        >
          Hybrid Vector Index
        </Typography>
        <Chip
          size="small"
          label="● KB Console"
          sx={{
            height: 24,
            fontSize: '0.74rem',
            fontWeight: 600,
            color: 'primary.main',
            bgcolor: 'rgba(14, 124, 102, 0.09)',
            border: 'none'
          }}
        />
        <Tooltip title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
          <IconButton onClick={toggleTheme} size="small" aria-label="Toggle color theme">
            {isDarkMode ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}

export default TopBar;
