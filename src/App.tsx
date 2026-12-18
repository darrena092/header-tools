import React, { useState } from 'react';
import { Box, CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import './App.css';
import { theme } from './theme';
import AppHeader from './components/AppHeader';
import AppFooter from './components/AppFooter';
import BackupPanel from './components/BackupPanel';
import PermissionNotice from './components/PermissionNotice';
import ReviewNotice from './components/ReviewNotice';
import RuleList from './components/RuleList';
import WhatsNewNotice from './components/WhatsNewNotice';
import WhatsNewPanel from './components/WhatsNewPanel';

// Release notes and backup are views rather than dialogs: a browser popup is
// only as tall as its content, so an overlay would be clipped.
type View = 'rules' | 'whats-new' | 'backup';

const BACKUP_HASH = '#backup';

const App: React.FC = () => {
  // Backup runs in a full tab, which is opened with this hash.
  const inBackupTab = window.location.hash === BACKUP_HASH;
  const [view, setView] = useState<View>(inBackupTab ? 'backup' : 'rules');

  const openBackup = () => {
    if (inBackupTab) {
      setView('backup');
    } else {
      // Choosing a file closes a browser popup (and in Firefox loses the choice),
      // so import and export open in a tab, which also closes the popup.
      chrome.tabs.create({ url: `${window.location.origin}${window.location.pathname}${BACKUP_HASH}` });
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppHeader />
      <Box component="main" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {view === 'rules' && (
          <>
            <PermissionNotice />
            <WhatsNewNotice onOpen={() => setView('whats-new')} />
            <ReviewNotice />
            <RuleList />
          </>
        )}
        {view === 'whats-new' && <WhatsNewPanel onBack={() => setView('rules')} />}
        {view === 'backup' && <BackupPanel onBack={() => setView('rules')} />}
      </Box>
      <AppFooter onWhatsNew={() => setView('whats-new')} onBackup={openBackup} />
    </ThemeProvider>
  );
};

export default App;
