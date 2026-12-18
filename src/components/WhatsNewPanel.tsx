import React from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import { releases } from '../whatsNew';

interface WhatsNewPanelProps {
  onBack: () => void;
}

const WhatsNewPanel: React.FC<WhatsNewPanelProps> = ({ onBack }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <Typography component="h2" sx={{ fontSize: 15, fontWeight: 700, flexGrow: 1 }}>
        What's new
      </Typography>
      <Button size="small" startIcon={<ArrowBackRoundedIcon />} onClick={onBack}>
        Back to rules
      </Button>
    </Box>
    {releases.map((release) => (
      <Paper key={release.version} variant="outlined" sx={{ px: 2, py: 1.5 }}>
        <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>
          Version {release.version}
        </Typography>
        <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.5, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {release.changes.map((change) => (
            <Typography key={change} component="li" variant="body2">
              {change}
            </Typography>
          ))}
        </Box>
      </Paper>
    ))}
  </Box>
);

export default WhatsNewPanel;
