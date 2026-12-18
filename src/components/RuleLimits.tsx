import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import SectionLabel from './SectionLabel';

const REQUEST_TYPES: [value: string, label: string][] = [
  ['main_frame', 'Page loads'],
  ['sub_frame', 'Frames'],
  ['xmlhttprequest', 'XHR / fetch'],
  ['script', 'Scripts'],
  ['stylesheet', 'Stylesheets'],
  ['image', 'Images'],
  ['font', 'Fonts'],
  ['media', 'Media'],
  ['websocket', 'WebSockets'],
  ['other', 'Other'],
];

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

interface RuleLimitsProps {
  resourceTypes: string[];
  methods: string[];
  onChange: (change: { resourceTypes?: string[]; methods?: string[] }) => void;
}

const toggled = (list: string[], value: string) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

interface ChipRowProps {
  label: string;
  options: [value: string, label: string][];
  chosen: string[];
  onToggle: (value: string) => void;
}

// Chips rather than drop-down menus: a menu would be clipped by the popup's edges.
const ChipRow: React.FC<ChipRowProps> = ({ label, options, chosen, onToggle }) => (
  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
    <Typography variant="caption" color="text.secondary" sx={{ width: 58, flexShrink: 0 }}>
      {label}
    </Typography>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {options.map(([value, text]) => {
        const selected = chosen.includes(value);
        return (
          <Chip
            key={value}
            label={text}
            size="small"
            clickable
            aria-pressed={selected}
            color={selected ? 'primary' : 'default'}
            variant={selected ? 'filled' : 'outlined'}
            onClick={() => onToggle(value)}
          />
        );
      })}
    </Box>
  </Box>
);

const RuleLimits: React.FC<RuleLimitsProps> = ({ resourceTypes, methods, onChange }) => (
  <Box>
    <SectionLabel hint="Optional. With nothing chosen in a row, the rule applies to all of them.">
      Limit to
    </SectionLabel>
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <ChipRow
        label="Types"
        options={REQUEST_TYPES}
        chosen={resourceTypes}
        onToggle={(value) => onChange({ resourceTypes: toggled(resourceTypes, value) })}
      />
      <ChipRow
        label="Methods"
        options={METHODS.map((method) => [method, method])}
        chosen={methods}
        onToggle={(value) => onChange({ methods: toggled(methods, value) })}
      />
    </Box>
  </Box>
);

export default RuleLimits;
