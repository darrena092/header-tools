import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import RuleTitle from './RuleTitle';
import DomainRegex from './DomainRegex';
import HeaderCapture from './HeaderCapture';
import RuleLimits from './RuleLimits';
import type { Header, RuleData } from '../types';

interface RuleProps {
  rule: RuleData;
  expanded: boolean;
  onChange: (event: React.SyntheticEvent, isExpanded: boolean) => void;
  onRuleChange: (updatedRule: RuleData) => void;
  onRuleDelete: (ruleId: number) => void;
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

const isResponse = (header: Header) => header.target === 'response';

const Rule: React.FC<RuleProps> = ({ rule, expanded, onChange, onRuleChange, onRuleDelete }) => {
  const requestHeaders = rule.headers.filter((header) => !isResponse(header));
  const responseHeaders = rule.headers.filter(isResponse);
  const enabled = rule.enabled !== false;
  const noun = rule.matchType === 'domain' ? 'domain' : 'pattern';

  return (
    <Accordion
      expanded={expanded}
      onChange={onChange}
      disableGutters
      elevation={0}
      variant="outlined"
      sx={{
        borderRadius: 1,
        overflow: 'hidden',
        '&::before': { display: 'none' },
        ...(expanded && { borderColor: 'primary.main' }),
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreRoundedIcon />}
        sx={{ px: 2, '& .MuiAccordionSummary-content': { minWidth: 0, my: 1.25 } }}
      >
        <RuleTitle
          title={rule.title}
          summary={`${count(rule.domains.length, noun)} · ${count(rule.headers.length, 'header')}`}
          id={rule.id}
          enabled={enabled}
          onEnabledChange={(nowEnabled) => onRuleChange({ ...rule, enabled: nowEnabled })}
          onTitleChange={(newTitle) => onRuleChange({ ...rule, title: newTitle })}
          onRuleDelete={(ruleId) => onRuleDelete(ruleId)}
        />
      </AccordionSummary>
      <AccordionDetails
        sx={{ px: 2, pt: 2, pb: 2, display: 'flex', flexDirection: 'column', gap: 2.5, borderTop: 1, borderColor: 'divider' }}
      >
        <DomainRegex
          domains={rule.domains}
          matchType={rule.matchType}
          onDomainsChange={(domains) => onRuleChange({ ...rule, domains })}
          onMatchTypeChange={(matchType) => onRuleChange({ ...rule, matchType })}
        />
        <HeaderCapture
          headers={requestHeaders}
          onHeadersChange={(headers) => onRuleChange({ ...rule, headers: [...headers, ...responseHeaders] })}
        />
        <HeaderCapture
          target="response"
          headers={responseHeaders}
          onHeadersChange={(headers) => onRuleChange({ ...rule, headers: [...requestHeaders, ...headers] })}
        />
        <RuleLimits
          resourceTypes={rule.resourceTypes ?? []}
          methods={rule.methods ?? []}
          onChange={(change) => onRuleChange({ ...rule, ...change })}
        />
      </AccordionDetails>
    </Accordion>
  );
};

export default Rule;
