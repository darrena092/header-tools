import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import Rule from './Rule';
import type { RuleData } from '../types';

export type { RuleData };

interface Deletion {
  rule: RuleData;
  index: number;
}

const RuleList: React.FC = () => {
  const [rules, setRules] = useState<RuleData[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState<number | false>(false);
  const [deleted, setDeleted] = useState<Deletion | null>(null);

  useEffect(() => {
    chrome.storage.local.get(['rules'], (result) => {
      if (result.rules) {
        setRules(result.rules as RuleData[]);
      }
      setLoaded(true);
    });
  }, []);

  const save = (updatedRules: RuleData[]) => {
    setRules(updatedRules);
    chrome.storage.local.set({ rules: updatedRules });
    // Undo is only offered straight after a deletion; handleRuleDelete sets it again.
    setDeleted(null);
  };

  const handleChange = (ruleId: number) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpanded(isExpanded ? ruleId : false);
  };

  const addNewRule = () => {
    const newRule: RuleData = {
      id: Date.now(),
      title: "New rule",
      enabled: true,
      matchType: 'domain',
      domains: ["example.com"],
      headers: [{name: "my-header", value: "my-header-value"}],
    };
    save([...rules, newRule]);
    setExpanded(newRule.id);
  };

  const handleRuleUpdate = (updatedRule: RuleData) => {
    save(rules.map(rule => rule.id === updatedRule.id ? updatedRule : rule));
  };

  const handleRuleDelete = (ruleId: number) => {
    const index = rules.findIndex(rule => rule.id === ruleId);
    if (index === -1) {
      return;
    }
    const deletion = { rule: rules[index], index };
    save(rules.filter(rule => rule.id !== ruleId));
    setDeleted(deletion);
  };

  const handleUndo = () => {
    if (!deleted) {
      return;
    }
    const restored = [...rules];
    restored.splice(Math.min(deleted.index, restored.length), 0, deleted.rule);
    save(restored);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography component="h2" sx={{ fontSize: 15, fontWeight: 700, flexGrow: 1 }}>
          Rules
        </Typography>
        <Button variant="contained" size="small" startIcon={<AddRoundedIcon />} onClick={addNewRule}>
          New rule
        </Button>
      </Box>
      {deleted && (
        <Alert
          severity="info"
          icon={false}
          sx={{ alignItems: 'center' }}
          action={<Button color="inherit" size="small" onClick={handleUndo}>Undo</Button>}
        >
          Deleted “{deleted.rule.title}”.
        </Alert>
      )}
      {loaded && rules.length === 0 && (
        <Box
          sx={{
            px: 2,
            py: 3.5,
            textAlign: 'center',
            border: 1,
            borderStyle: 'dashed',
            borderColor: 'divider',
            borderRadius: 1,
          }}
        >
          <Typography sx={{ fontWeight: 600 }}>No rules yet</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            A rule changes request or response headers on the sites it matches.
          </Typography>
        </Box>
      )}
      {rules.map((rule) => (
        <Rule
          key={rule.id}
          rule={rule}
          expanded={expanded === rule.id}
          onChange={handleChange(rule.id)}
          onRuleChange={handleRuleUpdate}
          onRuleDelete={handleRuleDelete}
        />
      ))}
    </Box>
  );
};

export default RuleList;
