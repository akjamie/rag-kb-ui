import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { useState, useEffect } from 'react';
import { getAuthConfig } from './services/api';
import { getStoredAccessToken, clearOidcSession } from './services/oidcAuth';
import { ThemeProvider } from './contexts/ThemeContext';
import TopBar from './components/TopBar';
import StudioSidebar from './components/StudioSidebar';
import KnowledgeBasePage from './pages/KnowledgeBasePage';
import PlaygroundPage from './pages/PlaygroundPage';
import EventsPage from './pages/EventsPage';
import ApiSpecPage from './pages/ApiSpecPage';
import LoginPage from './pages/LoginPage';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const storedUser = localStorage.getItem('user');
      let parsed = null;
      if (storedUser) {
        try {
          parsed = JSON.parse(storedUser);
        } catch {
          clearOidcSession();
        }
      }
      if (parsed?.auth_mode === 'oidc' && !getStoredAccessToken()) {
        clearOidcSession();
        parsed = null;
      }
      try {
        const cfg = await getAuthConfig();
        if (cfg?.oidc_enabled && (!parsed || parsed.auth_mode !== 'oidc' || !getStoredAccessToken())) {
          clearOidcSession();
          parsed = null;
        }
      } catch {
        // Keep parsed state if auth config check fails transiently
      }
      if (active) {
        setUser(parsed);
        setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return null;
  }

  if (!user) {
    return (
      <ThemeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <BrowserRouter>
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
          <StudioSidebar user={user} />
          <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
            <TopBar />
            <Box component="main" sx={{ flexGrow: 1, overflow: 'auto' }}>
              <Routes>
                <Route path="/" element={<KnowledgeBasePage user={user} />} />
                <Route path="/playground" element={<PlaygroundPage user={user} />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/api-spec" element={<ApiSpecPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Box>
          </Box>
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
