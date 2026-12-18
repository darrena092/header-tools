import React, { useState } from 'react';
import { Box, IconButton, Switch, TextField, Tooltip, Typography } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';

interface RuleTitleProps {
  title: string;
  summary: string;
  id: number;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onTitleChange: (newTitle: string) => void;
  onRuleDelete: (ruleId: number) => void;
}

const RuleTitle: React.FC<RuleTitleProps> = ({ title, summary, id, enabled, onEnabledChange, onTitleChange, onRuleDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editableTitle, setEditableTitle] = useState(title);

  const handleBlur = () => {
    setIsEditing(false);
    onTitleChange(editableTitle);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEditableTitle(event.target.value);
  };

  const handleEditClick = (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.stopPropagation(); // Prevent any parent handler from being executed
    setIsEditing(true);
  };

  const handleDeleteClick = (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.stopPropagation();
    onRuleDelete(id);
  }

  if (isEditing) {
    return (
      <TextField
        value={editableTitle}
        onChange={handleChange}
        onBlur={handleBlur}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          // Keep keys such as Space from toggling the accordion while typing.
          event.stopPropagation();
          if (event.key === 'Enter') {
            handleBlur();
            event.preventDefault();
          }
        }}
        slotProps={{ htmlInput: { 'aria-label': 'Rule name' } }}
        autoFocus
      />
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%', minWidth: 0, gap: 0.5 }}>
      <Box sx={{ flexGrow: 1, minWidth: 0, userSelect: 'none', opacity: enabled ? 1 : 0.55 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{title}</Typography>
        <Typography noWrap variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {summary}
        </Typography>
      </Box>
      <Tooltip title={enabled ? 'Switch off' : 'Switch on'}>
        <Switch
          size="small"
          checked={enabled}
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onEnabledChange(event.target.checked)}
          slotProps={{ input: { 'aria-label': 'Rule enabled' } }}
        />
      </Tooltip>
      <Tooltip title="Rename">
        <IconButton size="small" aria-label="Rename rule" onClick={handleEditClick}>
          <EditOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Delete">
        <IconButton size="small" aria-label="Delete rule" onClick={handleDeleteClick}>
          <DeleteOutlineRoundedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  );
};

export default RuleTitle;
