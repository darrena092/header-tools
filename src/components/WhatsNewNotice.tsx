import React, { useEffect, useState } from 'react';
import { Alert, Button, IconButton } from '@mui/material';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { markVersionSeen, releases } from '../whatsNew';

interface WhatsNewNoticeProps {
  onOpen: () => void;
}

// Shown once to someone who has updated to a version that has release notes.
const WhatsNewNotice: React.FC<WhatsNewNoticeProps> = ({ onOpen }) => {
  const { version } = chrome.runtime.getManifest();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    chrome.storage.local.get(['seenVersion']).then(({ seenVersion }) => {
      const hasNews = seenVersion !== version && releases.some((release) => release.version === version);
      setVisible(hasNews);
      if (!hasNews) {
        // The badge only makes sense alongside this notice. Without it there
        // would be nothing to click to make the badge go away.
        chrome.action.setBadgeText({ text: '' });
      }
    });
  }, [version]);

  if (!visible) {
    return null;
  }

  const markSeen = () => {
    setVisible(false);
    markVersionSeen();
  };

  return (
    <Alert
      severity="info"
      icon={<AutoAwesomeOutlinedIcon fontSize="inherit" />}
      sx={{ alignItems: 'center' }}
      action={
        <>
          <Button color="inherit" size="small" onClick={() => { markSeen(); onOpen(); }}>
            See what's new
          </Button>
          <IconButton color="inherit" size="small" aria-label="Dismiss" onClick={markSeen}>
            <CloseRoundedIcon fontSize="inherit" />
          </IconButton>
        </>
      }
    >
      HeaderTools was updated to {version}.
    </Alert>
  );
};

export default WhatsNewNotice;
