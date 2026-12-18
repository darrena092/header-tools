import React, { useEffect, useState } from 'react';
import { Box, Button, IconButton, TextField, ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SectionLabel from './SectionLabel';
import { monoFont } from '../theme';
import { normalizeDomain } from '../../service/rules.js';
import type { MatchType } from '../types';

interface DomainRegexProps {
  domains: string[];
  /** Defaults to 'regex', which is all version 1 had. */
  matchType?: MatchType;
  onDomainsChange: (newDomains: string[]) => void;
  onMatchTypeChange?: (matchType: MatchType) => void;
}

const COPY = {
  domain: {
    hint: 'Each domain also covers its subdomains.',
    noun: 'domain',
    placeholder: 'example.com',
    empty: 'Empty entries are ignored.',
    invalid: 'This is not a valid domain, so it is ignored.',
  },
  regex: {
    hint: 'Regular expressions, matched against the full URL of each request.',
    noun: 'pattern',
    placeholder: String.raw`example\.com`,
    empty: 'Empty patterns are ignored.',
    invalid: 'This browser cannot use this pattern, so it is ignored.',
  },
};

// Asks the browser about each pattern, because Firefox and Chrome accept
// different regular expression syntax. Returns the patterns it turned down.
const useUnsupportedPatterns = (patterns: string[], enabled: boolean): Set<string> => {
  const [unsupported, setUnsupported] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let cancelled = false;

    Promise.all(patterns.map(async (pattern) => {
      const { isSupported } = await chrome.declarativeNetRequest.isRegexSupported({ regex: pattern, isCaseSensitive: true });
      return isSupported ? undefined : pattern;
    })).then((results) => {
      if (!cancelled) {
        setUnsupported(new Set(results.filter((pattern) => pattern !== undefined)));
      }
    });

    return () => { cancelled = true; };
  }, [patterns, enabled]);

  return unsupported;
};

const DomainRegex: React.FC<DomainRegexProps> = ({ domains, matchType = 'regex', onDomainsChange, onMatchTypeChange }) => {
  const copy = COPY[matchType];
  const unsupported = useUnsupportedPatterns(domains, matchType === 'regex');

  const problemWith = (entry: string): string | undefined => {
    if (entry.trim() === '') {
      return copy.empty;
    }
    const invalid = matchType === 'domain' ? normalizeDomain(entry) === null : unsupported.has(entry);
    return invalid ? copy.invalid : undefined;
  };

  const handleDomainChange = (value: string, index: number) => {
    const updatedDomains = domains.map((domain, i) => i === index ? value : domain);
    onDomainsChange(updatedDomains);
  };

  const handleDeleteDomain = (index: number) => {
    const updatedDomains = domains.filter((_, i) => i !== index);
    onDomainsChange(updatedDomains);
  };

  const handleAddDomain = () => {
    onDomainsChange([...domains, ""]);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ flexGrow: 1 }}>
          <SectionLabel hint={copy.hint}>Sites</SectionLabel>
        </Box>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={matchType}
          aria-label="How to match sites"
          onChange={(_event, value: MatchType | null) => value && onMatchTypeChange?.(value)}
          sx={{ '& .MuiToggleButton-root': { py: 0.25, px: 1.25, textTransform: 'none' } }}
        >
          <ToggleButton value="domain">Domains</ToggleButton>
          <ToggleButton value="regex">Regex</ToggleButton>
        </ToggleButtonGroup>
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {domains.map((domain, index) => {
          const problem = problemWith(domain);
          return (
            <Box key={index} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
              <TextField
                placeholder={copy.placeholder}
                value={domain}
                error={problem !== undefined}
                helperText={problem}
                onChange={(e) => handleDomainChange(e.target.value, index)}
                slotProps={{
                  htmlInput: {
                    'aria-label': matchType === 'domain' ? 'Domain' : 'Pattern',
                    sx: { fontFamily: monoFont, fontSize: 12.5 },
                    spellCheck: false,
                  },
                }}
              />
              <Tooltip title={`Remove ${copy.noun}`}>
                <span>
                  <IconButton
                    size="small"
                    aria-label={`Remove ${copy.noun}`}
                    disabled={domains.length <= 1}
                    onClick={() => handleDeleteDomain(index)}
                    sx={{ mt: 0.25 }}
                  >
                    <DeleteOutlineRoundedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          );
        })}
      </Box>
      <Button size="small" startIcon={<AddRoundedIcon />} onClick={handleAddDomain} sx={{ mt: 1 }}>
        Add {copy.noun}
      </Button>
    </Box>
  );
};

export default DomainRegex;
