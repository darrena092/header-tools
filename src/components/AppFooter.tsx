import React from 'react';
import { Box, Link, Typography } from '@mui/material';
import LocalCafeOutlinedIcon from '@mui/icons-material/LocalCafeOutlined';

const KOFI_URL = 'https://ko-fi.com/darrena092';

interface AppFooterProps {
  onWhatsNew: () => void;
  onBackup: () => void;
}

const AppFooter: React.FC<AppFooterProps> = ({ onWhatsNew, onBackup }) => {
  const { version } = chrome.runtime.getManifest();

  return (
    <Box
      component="footer"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 2,
        py: 1.25,
        borderTop: 1,
        borderColor: 'divider',
        color: 'text.secondary',
      }}
    >
      <Typography variant="caption">v{version}</Typography>
      <Typography variant="caption" aria-hidden>·</Typography>
      <Link component="button" type="button" variant="caption" underline="hover" onClick={onWhatsNew}>
        What's new
      </Link>
      <Typography variant="caption" aria-hidden>·</Typography>
      <Link component="button" type="button" variant="caption" underline="hover" onClick={onBackup}>
        Import / export
      </Link>
      <Box sx={{ flexGrow: 1 }} />
      <Link
        href={KOFI_URL}
        target="_blank"
        rel="noopener noreferrer"
        variant="caption"
        underline="hover"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
      >
        <LocalCafeOutlinedIcon aria-hidden sx={{ fontSize: 15 }} />
        Support on Ko-fi
      </Link>
    </Box>
  );
};

export default AppFooter;
