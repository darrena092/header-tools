import React, { useEffect, useState } from 'react';
import { Alert, Button } from '@mui/material';

const ALL_SITES = { origins: ['<all_urls>'] };

// Under Manifest V3 the user can withhold or revoke access to websites, and
// without it the browser silently stops applying header rules.
const PermissionNotice: React.FC = () => {
  const [hasAccess, setHasAccess] = useState(true);

  useEffect(() => {
    chrome.permissions.contains(ALL_SITES).then(setHasAccess);
  }, []);

  if (hasAccess) {
    return null;
  }

  const requestAccess = () => {
    chrome.permissions.request(ALL_SITES).then(setHasAccess);
  };

  return (
    <Alert
      severity="warning"
      sx={{ alignItems: 'center' }}
      action={<Button color="inherit" size="small" onClick={requestAccess}>Grant access</Button>}
    >
      HeaderTools needs access to websites before it can add headers.
    </Alert>
  );
};

export default PermissionNotice;
