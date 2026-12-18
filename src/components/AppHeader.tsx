import React, { useEffect, useState } from 'react';
import { Box, Switch, Typography } from '@mui/material';
import logo from '../../htlogosq.png';

const AppHeader: React.FC = () => {
  // null until the saved state has loaded, so the switch never shows a wrong position.
  const [paused, setPaused] = useState<boolean | null>(null);

  useEffect(() => {
    chrome.storage.local.get(['paused']).then((stored) => setPaused(stored.paused === true));
  }, []);

  const handleToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nowPaused = !event.target.checked;
    setPaused(nowPaused);
    chrome.storage.local.set({ paused: nowPaused });
  };

  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.25,
        px: 2,
        py: 1.25,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Box component="img" src={logo} alt="" sx={{ width: 28, height: 28 }} />
      <Typography component="h1" sx={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.01em', flexGrow: 1 }}>
        HeaderTools
      </Typography>
      {paused !== null && (
        <>
          <Typography variant="caption" sx={{ fontWeight: 600, color: paused ? 'warning.main' : 'text.secondary' }}>
            {paused ? 'Paused' : 'On'}
          </Typography>
          <Switch
            checked={!paused}
            onChange={handleToggle}
            slotProps={{ input: { 'aria-label': 'Apply rules' } }}
          />
        </>
      )}
    </Box>
  );
};

export default AppHeader;
