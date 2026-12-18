import React, { useState } from 'react';
import { Box, Button } from '@mui/material';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import { LISTING_URL, REVIEW_URL, markReviewAskDone } from '../review';

interface ReviewActionsProps {
  /** Called after the listing link has been copied. */
  onCopy?: () => void;
}

const ReviewActions: React.FC<ReviewActionsProps> = ({ onCopy }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(LISTING_URL);
    setCopied(true);
    onCopy?.();
  };

  return (
    <Box sx={{ display: 'flex', gap: 1 }}>
      <Button
        component="a"
        href={REVIEW_URL}
        target="_blank"
        rel="noopener noreferrer"
        variant="contained"
        size="small"
        startIcon={<StarBorderRoundedIcon />}
        onClick={markReviewAskDone}
      >
        Leave a review
      </Button>
      <Button size="small" startIcon={<ContentCopyRoundedIcon />} onClick={handleCopy}>
        {copied ? 'Link copied' : 'Copy link'}
      </Button>
    </Box>
  );
};

export default ReviewActions;
