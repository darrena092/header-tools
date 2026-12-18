import React from 'react';
import { Box, Button, IconButton, TextField, Tooltip } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SectionLabel from './SectionLabel';
import { monoFont } from '../theme';
import type { Header } from '../types';

export type { Header };

interface HeadersProps {
  headers: Header[];
  /** Which side of the exchange these headers belong to. Defaults to the request. */
  target?: 'request' | 'response';
  onHeadersChange: (newHeaders: Header[]) => void;
}

const mono = { htmlInput: { sx: { fontFamily: monoFont, fontSize: 12.5 }, spellCheck: false } };

const COPY = {
  request: {
    title: 'Request headers',
    hint: 'Setting a header replaces any value the request already has.',
  },
  response: {
    title: 'Response headers',
    hint: 'Changed before the page sees the response.',
  },
};

const HeaderCapture: React.FC<HeadersProps> = ({ headers, target = 'request', onHeadersChange }) => {

  const handleHeaderChange = (change: Partial<Header>, index: number) => {
    const updatedHeaders = headers.map((header, i) => i === index ? { ...header, ...change } : header);
    onHeadersChange(updatedHeaders);
  };

  const handleDeleteHeader = (index: number) => {
    const updatedHeaders = headers.filter((_, i) => i !== index);
    onHeadersChange(updatedHeaders);
  };

  const handleAddHeader = () => {
    const blank: Header = target === 'response' ? { name: '', value: '', target } : { name: '', value: '' };
    onHeadersChange([...headers, blank]);
  };

  return (
    <Box>
      <SectionLabel hint={COPY[target].hint}>{COPY[target].title}</SectionLabel>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {headers.map((header, index) => {
          const removing = header.operation === 'remove';
          return (
            <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              {/* A native select: a styled menu would be clipped by the popup's edges. */}
              <TextField
                select
                label="Action"
                value={removing ? 'remove' : 'set'}
                onChange={(e) => handleHeaderChange({ operation: e.target.value as Header['operation'] }, index)}
                slotProps={{ select: { native: true }, htmlInput: { sx: { fontSize: 12.5 } } }}
                sx={{ width: 104, flexShrink: 0 }}
              >
                <option value="set">Set</option>
                <option value="remove">Remove</option>
              </TextField>
              <TextField
                label="Name"
                placeholder="X-My-Header"
                value={header.name}
                onChange={(e) => handleHeaderChange({ name: e.target.value }, index)}
                slotProps={mono}
              />
              {!removing && (
                <TextField
                  label="Value"
                  value={header.value}
                  onChange={(e) => handleHeaderChange({ value: e.target.value }, index)}
                  slotProps={mono}
                />
              )}
              <Tooltip title="Remove header">
                <IconButton
                  size="small"
                  aria-label="Remove header"
                  onClick={() => handleDeleteHeader(index)}
                  sx={{ mt: 0.25 }}
                >
                  <DeleteOutlineRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          );
        })}
      </Box>
      <Button
        size="small"
        startIcon={<AddRoundedIcon />}
        onClick={handleAddHeader}
        sx={{ mt: headers.length > 0 ? 1 : 0 }}
      >
        Add header
      </Button>
    </Box>
  );
};

export default HeaderCapture;
