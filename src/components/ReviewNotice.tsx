import React, { useEffect, useState } from 'react';
import { Box, IconButton, Paper, Typography } from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ReviewActions from './ReviewActions';
import { isFirefox, markReviewAskDone, shouldAskForReview } from '../review';
import type { RuleData } from '../types';

// Asks once for a review, and never again after any response to it.
const ReviewNotice: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    chrome.storage.local.get(['usingSince', 'reviewAskDone', 'seenVersion', 'rules']).then((stored) => {
      const now = Date.now();
      if (typeof stored.usingSince !== 'number') {
        // Normally recorded at install or update. If it is missing, count from now.
        chrome.storage.local.set({ usingSince: now });
        return;
      }
      setVisible(shouldAskForReview({
        now,
        usingSince: stored.usingSince,
        firefox: isFirefox(),
        done: stored.reviewAskDone === true,
        whatsNewPending: stored.seenVersion !== chrome.runtime.getManifest().version,
        rules: (stored.rules as RuleData[] | undefined) ?? [],
      }));
    });
  }, []);

  if (!visible) {
    return null;
  }

  const dismiss = () => {
    setVisible(false);
    markReviewAskDone();
  };

  return (
    <Paper variant="outlined" sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'flex-start', gap: 1 }}>
      <Box sx={{ flexGrow: 1 }}>
        <Typography sx={{ fontWeight: 700 }}>Finding HeaderTools useful?</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1.25 }}>
          A review on Mozilla Add-ons helps other people find it. You can also share the link.
        </Typography>
        {/* Copying keeps the card up so the confirmation can be read, but still counts as an answer. */}
        <ReviewActions onCopy={markReviewAskDone} />
      </Box>
      <IconButton size="small" aria-label="Dismiss" onClick={dismiss}>
        <CloseRoundedIcon fontSize="inherit" />
      </IconButton>
    </Paper>
  );
};

export default ReviewNotice;
