import React from 'react';
import { Box, Typography } from '@mui/material';

interface SectionLabelProps {
  children: React.ReactNode;
  hint: string;
}

const SectionLabel: React.FC<SectionLabelProps> = ({ children, hint }) => (
  <Box sx={{ mb: 1.25 }}>
    <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>
      {children}
    </Typography>
    <Typography variant="caption" color="text.secondary">
      {hint}
    </Typography>
  </Box>
);

export default SectionLabel;
