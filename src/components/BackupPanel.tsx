import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import { exportBackup, mergeRules, parseBackup } from '../backup';
import type { RuleData } from '../types';

interface BackupPanelProps {
  onBack: () => void;
  /** Saves text as a file. Replaceable so tests need no real download. */
  onDownload?: (filename: string, text: string) => void;
}

interface Chosen {
  filename: string;
  rules: RuleData[];
}

const count = (n: number) => `${n} rule${n === 1 ? '' : 's'}`;

function downloadFile(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const BackupPanel: React.FC<BackupPanelProps> = ({ onBack, onDownload = downloadFile }) => {
  const [rules, setRules] = useState<RuleData[]>([]);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    chrome.storage.local.get(['rules']).then((stored) => setRules((stored.rules as RuleData[] | undefined) ?? []));
  }, []);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // lets the same file be chosen again
    if (!file) {
      return;
    }
    setDone(null);
    try {
      setChosen({ filename: file.name, rules: parseBackup(await file.text()) });
      setError(null);
    } catch (problem) {
      setChosen(null);
      setError((problem as Error).message);
    }
  };

  const save = (updatedRules: RuleData[], message: string) => {
    chrome.storage.local.set({ rules: updatedRules });
    setRules(updatedRules);
    setChosen(null);
    setDone(message);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography component="h2" sx={{ fontSize: 15, fontWeight: 700, flexGrow: 1 }}>
          Import and export
        </Typography>
        <Button size="small" startIcon={<ArrowBackRoundedIcon />} onClick={onBack}>
          Back to rules
        </Button>
      </Box>

      <Paper variant="outlined" sx={{ px: 2, py: 1.5 }}>
        <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>Export</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
          Save your rules to a file, as a backup or to move them to another browser.
        </Typography>
        <Button
          variant="contained"
          size="small"
          startIcon={<FileDownloadOutlinedIcon />}
          disabled={rules.length === 0}
          onClick={() => onDownload('headertools-rules.json', exportBackup(rules))}
        >
          Export {count(rules.length)}
        </Button>
      </Paper>

      <Paper variant="outlined" sx={{ px: 2, py: 1.5 }}>
        <Typography component="h3" sx={{ fontSize: 13, fontWeight: 700 }}>Import</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
          Load rules from a file exported by HeaderTools. Nothing changes until you choose what to do with them.
        </Typography>
        <Button component="label" variant="outlined" size="small" startIcon={<FileUploadOutlinedIcon />}>
          Choose file
          <Box
            component="input"
            type="file"
            accept=".json,application/json"
            aria-label="Choose a backup file"
            onChange={handleFile}
            sx={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
          />
        </Button>

        {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
        {done && <Alert severity="success" sx={{ mt: 1.5 }}>{done}</Alert>}
        {chosen && (
          <Box sx={{ mt: 1.5 }}>
            <Typography variant="body2">
              {chosen.filename} contains {count(chosen.rules.length)}.
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
              <Button
                variant="contained"
                size="small"
                onClick={() => save(mergeRules(rules, chosen.rules, Date.now()), `Added ${count(chosen.rules.length)}.`)}
              >
                Add to my rules
              </Button>
              <Button
                color="warning"
                size="small"
                onClick={() => save(mergeRules([], chosen.rules, Date.now()), `Replaced your rules with ${count(chosen.rules.length)}.`)}
              >
                Replace my rules
              </Button>
            </Box>
          </Box>
        )}
      </Paper>
    </Box>
  );
};

export default BackupPanel;
