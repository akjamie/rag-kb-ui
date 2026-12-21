import { useState } from 'react';
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Divider,
  Chip
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import SearchIcon from '@mui/icons-material/Search';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import CodeIcon from '@mui/icons-material/Code';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import UserAvatar from './UserAvatar';
import { clearOidcSession } from '../services/oidcAuth';

const CHAT_UI_URL = import.meta.env.VITE_CHAT_UI_URL || 'http://127.0.0.1:5173';

const NAV_ITEMS = [
  { label: 'Corpus', path: '/', icon: <GridViewOutlinedIcon sx={{ fontSize: 18 }} /> },
  { label: 'Playground', path: '/playground', icon: <SearchIcon sx={{ fontSize: 18 }} /> },
  { label: 'Events', path: '/events', icon: <AccessTimeIcon sx={{ fontSize: 18 }} /> },
  { label: 'API Spec', path: '/api-spec', icon: <CodeIcon sx={{ fontSize: 18 }} /> }
];

function StudioSidebar({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);

  const handleLogout = () => {
    setAnchorEl(null);
    clearOidcSession();
    window.location.reload();
  };

  return (
    <Box
      component="aside"
      sx={{
        width: 236,
        flexShrink: 0,
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'divider',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0
      }}
    >
      {/* Brand */}
      <Box sx={{ px: 2.25, py: 2, display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '9px',
            bgcolor: 'primary.main',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0
          }}
        >
          <GridViewOutlinedIcon sx={{ fontSize: 19 }} />
        </Box>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.15, fontSize: '0.95rem' }}>
            Knowledge Base
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: 'text.secondary',
              letterSpacing: '0.08em',
              fontSize: '0.65rem',
              fontWeight: 600,
              display: 'block'
            }}
          >
            AI WORKSPACE
          </Typography>
        </Box>
      </Box>

      {/* Workspace Navigation */}
      <Box sx={{ px: 1.5, pt: 1, flexGrow: 1 }}>
        <Typography
          variant="caption"
          sx={{
            px: 1.25,
            mb: 0.75,
            display: 'block',
            color: 'text.secondary',
            fontWeight: 600,
            fontSize: '0.68rem',
            letterSpacing: '0.06em'
          }}
        >
          WORKSPACE
        </Typography>

        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path);
            return (
              <ListItemButton
                key={item.path}
                selected={active}
                onClick={() => navigate(item.path)}
                sx={{
                  borderRadius: '8px',
                  py: 0.85,
                  px: 1.25,
                  color: active ? 'primary.main' : 'text.primary',
                  bgcolor: active ? 'rgba(14, 124, 102, 0.08)' : 'transparent',
                  '&.Mui-selected': {
                    bgcolor: 'rgba(14, 124, 102, 0.08)',
                    '&:hover': { bgcolor: 'rgba(14, 124, 102, 0.12)' }
                  },
                  '&:hover': { bgcolor: 'action.hover' }
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 30,
                    color: active ? 'primary.main' : 'text.secondary'
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.875rem',
                    fontWeight: active ? 600 : 500
                  }}
                />
              </ListItemButton>
            );
          })}

          {/* Cross-link to Chatbot UI */}
          <ListItemButton
            component="a"
            href={CHAT_UI_URL}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              borderRadius: '8px',
              py: 0.85,
              px: 1.25,
              color: 'text.primary',
              '&:hover': { bgcolor: 'action.hover' }
            }}
          >
            <ListItemIcon sx={{ minWidth: 30, color: 'text.secondary' }}>
              <ChatBubbleOutlineIcon sx={{ fontSize: 18 }} />
            </ListItemIcon>
            <ListItemText
              primary="AI Chat"
              primaryTypographyProps={{ fontSize: '0.875rem', fontWeight: 500 }}
            />
            <OpenInNewIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
          </ListItemButton>
        </List>
      </Box>

      {/* Footer: Active Collection & User */}
      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <Typography
          variant="caption"
          sx={{
            color: 'text.secondary',
            fontWeight: 600,
            fontSize: '0.65rem',
            letterSpacing: '0.06em',
            display: 'block',
            mb: 0.5
          }}
        >
          ACTIVE COLLECTION
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600, fontSize: '0.82rem' }}
        >
          Default Index
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: 'text.secondary', fontSize: '0.72rem', display: 'block', mb: 1.75 }}
        >
          Hybrid Vector Index
        </Typography>

        <Box
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            cursor: 'pointer',
            p: 0.5,
            mx: -0.5,
            borderRadius: '8px',
            '&:hover': { bgcolor: 'action.hover' }
          }}
        >
          <UserAvatar username={user?.name || user?.username || 'Team user'} size={32} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, fontSize: '0.82rem', lineHeight: 1.2 }}>
              {user?.name || user?.username || 'Team user'}
            </Typography>
            <Typography variant="caption" noWrap sx={{ color: 'text.secondary', fontSize: '0.72rem', display: 'block' }}>
              {user?.role === 'admin' ? 'Admin' : 'Workspace member'}
            </Typography>
          </Box>
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          PaperProps={{ sx: { minWidth: 230, borderRadius: '10px', mt: -0.5 } }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="body2" fontWeight={700} noWrap>
              {user?.name || user?.username || 'Team user'}
            </Typography>
            {user?.email && (
              <Typography variant="caption" color="text.secondary" display="block" noWrap>
                {user.email}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 0.75, mt: 1 }}>
              <Chip
                size="small"
                label={user?.role === 'admin' ? 'Admin' : 'Member'}
                color={user?.role === 'admin' ? 'primary' : 'default'}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
              />
              <Chip
                size="small"
                label={user?.auth_mode === 'oidc' ? 'OIDC' : 'Demo'}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.68rem' }}
              />
            </Box>
          </Box>
          <Divider />
          <MenuItem onClick={handleLogout} sx={{ py: 1, fontSize: '0.85rem' }}>
            Sign out
          </MenuItem>
        </Menu>
      </Box>
    </Box>
  );
}

export default StudioSidebar;
