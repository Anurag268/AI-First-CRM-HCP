import React from 'react';
import { useSelector } from 'react-redux';
import {
  Box, Typography, Paper, TextField, InputAdornment,
  FormControl, Select, MenuItem, Button, RadioGroup,
  FormControlLabel, Radio, Chip, Stack,
} from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import MicIcon from '@mui/icons-material/Mic';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import PersonIcon from '@mui/icons-material/Person';

const CustomLabel = ({ children }) => (
  <Typography
    variant="subtitle2"
    fontWeight="bold"
    color="#555"
    sx={{ display: 'block', mb: 0.5 }}
  >
    {children}
  </Typography>
);

const CustomInput = ({
  label, value, placeholder, multiline = false, rows,
  endNode, type = 'text', fullWidth = true, ...props
}) => (
  <Box sx={{ width: fullWidth ? '100%' : 'auto', mb: 2 }}>
    {label && <CustomLabel>{label}</CustomLabel>}
    <TextField
      fullWidth={fullWidth}
      value={value}
      placeholder={placeholder}
      multiline={multiline}
      rows={rows}
      type={type}
      variant="outlined"
      slotProps={{
        htmlInput: { readOnly: true },
        input: {
          endAdornment: endNode
            ? <InputAdornment position="end">{endNode}</InputAdornment>
            : null,
          sx: {
            bgcolor: '#fafafa',
            borderRadius: 1,
            '& fieldset': { borderColor: '#e0e0e0' },
            '&:hover fieldset': { borderColor: '#d0d0d0' },
            fontSize: '0.875rem',
          },
        },
      }}
      size="small"
      {...props}
    />
  </Box>
);

const InteractionForm = () => {
  const data = useSelector((state) => state.interaction.data);

  // Only reflect a sentiment radio selection when the AI has actually set one
  const sentimentValue = data.sentiment ? data.sentiment.toLowerCase() : '';

  // Products as chips
  const products = Array.isArray(data.products) ? data.products : [];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 2,
        border: '1px solid #e0e0e0',
        bgcolor: 'white',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      <Typography variant="h5" fontWeight="bold" color="#333" sx={{ mb: 2, flexShrink: 0 }}>
        Log HCP Interaction
      </Typography>

      {/* Scrollable form content */}
      <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0, pr: 0.5 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column' }}>

          {/* Row 1: HCP Name + Interaction Type */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1 }}>
              <CustomInput
                label="HCP Name"
                value={data.hcp_name || ''}
                placeholder="Search or select HCP..."
                endNode={<PersonIcon fontSize="small" sx={{ color: '#666' }} />}
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <CustomLabel>Interaction Type</CustomLabel>
              <Box sx={{ mb: 2 }}>
                <FormControl fullWidth size="small">
                  <Select
                    value={data.interaction_type || 'Meeting'}
                    readOnly
                    sx={{
                      bgcolor: '#fafafa',
                      borderRadius: 1,
                      '& fieldset': { borderColor: '#e0e0e0' },
                      fontSize: '0.875rem',
                    }}
                  >
                    <MenuItem value="Meeting">Meeting</MenuItem>
                    <MenuItem value="Call">Call</MenuItem>
                    <MenuItem value="Email">Email</MenuItem>
                    <MenuItem value="Conference">Conference</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>
          </Box>

          {/* Row 2: Speciality + Hospital */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1 }}>
              <CustomInput
                label="Speciality"
                value={data.speciality || ''}
                placeholder="e.g. Cardiology"
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <CustomInput
                label="Hospital / Clinic"
                value={data.hospital || ''}
                placeholder="e.g. City General Hospital"
                endNode={<LocalHospitalIcon fontSize="small" sx={{ color: '#666' }} />}
              />
            </Box>
          </Box>

          {/* Row 3: Date + Time */}
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
            <Box sx={{ flex: 1 }}>
              <CustomInput
                label="Date"
                value={data.visit_date || ''}
                placeholder="04/19/2025"
                endNode={<CalendarTodayIcon fontSize="small" sx={{ color: '#666' }} />}
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <CustomInput
                label="Time"
                value={data.visit_time || ''}
                placeholder="07:36 PM"
                endNode={<AccessTimeIcon fontSize="small" sx={{ color: '#666' }} />}
              />
            </Box>
          </Box>

          {/* Attendees */}
          <CustomInput
            label="Attendees"
            value={data.attendees || ''}
            placeholder="Enter names or search..."
          />

          {/* Topics Discussed */}
          <Box sx={{ mb: 2 }}>
            <CustomLabel>Topics Discussed</CustomLabel>
            <TextField
              fullWidth
              value={data.discussion || ''}
              placeholder="Enter key discussion points..."
              multiline
              rows={3}
              variant="outlined"
              slotProps={{
                htmlInput: { readOnly: true },
                input: {
                  sx: {
                    bgcolor: '#fafafa',
                    borderRadius: 1,
                    '& fieldset': { borderColor: '#e0e0e0' },
                    '&:hover fieldset': { borderColor: '#d0d0d0' },
                    fontSize: '0.875rem',
                  },
                },
              }}
              size="small"
            />
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
              <MicIcon sx={{ fontSize: 16, color: '#1976d2', mr: 0.5 }} />
              <Typography
                variant="caption"
                color="primary"
                sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
              >
                Summarize from Voice Note (Requires Consent)
              </Typography>
            </Box>
          </Box>

          {/* Products Discussed */}
          <Box sx={{ mb: 2 }}>
            <CustomLabel>Products Discussed</CustomLabel>
            {products.length > 0 ? (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {products.map((p, i) => (
                  <Chip
                    key={i}
                    label={p}
                    size="small"
                    sx={{ bgcolor: '#e3f2fd', color: '#1565c0', fontWeight: 500 }}
                  />
                ))}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.disabled" sx={{ fontStyle: 'italic' }}>
                No products logged yet
              </Typography>
            )}
          </Box>

          {/* Materials Shared */}
          <Box sx={{ mb: 2 }}>
            <CustomLabel>Materials Shared / Samples Distributed</CustomLabel>
            <CustomInput
              label="Materials Shared"
              value={data.brochure_shared ? 'Brochures shared.' : ''}
              placeholder="No materials added"
              endNode={
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<SearchIcon fontSize="small" />}
                  sx={{ textTransform: 'none', borderColor: '#e0e0e0', color: '#555', bgcolor: 'white' }}
                >
                  Search/Add
                </Button>
              }
            />
            <CustomInput
              label="Samples Distributed"
              value={data.sample_shared ? 'Samples distributed.' : ''}
              placeholder="No samples added."
              endNode={
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AddIcon fontSize="small" sx={{ color: '#7e57c2' }} />}
                  sx={{ textTransform: 'none', borderColor: '#e0e0e0', color: '#555', bgcolor: 'white' }}
                >
                  Add Sample
                </Button>
              }
            />
          </Box>

          {/* Sentiment */}
          <Box sx={{ mb: 2 }}>
            <CustomLabel>Observed/Inferred HCP Sentiment</CustomLabel>
            <RadioGroup row value={sentimentValue}>
              <FormControlLabel
                value="positive"
                control={<Radio size="small" sx={{ color: '#ab47bc', '&.Mui-checked': { color: '#ab47bc' } }} />}
                label={<Typography variant="body2">😃 Positive</Typography>}
              />
              <FormControlLabel
                value="neutral"
                control={<Radio size="small" sx={{ color: '#757575', '&.Mui-checked': { color: '#757575' } }} />}
                label={<Typography variant="body2">😐 Neutral</Typography>}
              />
              <FormControlLabel
                value="negative"
                control={<Radio size="small" sx={{ color: '#757575', '&.Mui-checked': { color: '#757575' } }} />}
                label={<Typography variant="body2">😞 Negative</Typography>}
              />
            </RadioGroup>
          </Box>

          {/* Outcomes */}
          <CustomInput
            label="Outcomes"
            value={data.outcomes || ''}
            placeholder="Key outcomes or agreements..."
            multiline
            rows={2}
          />

          {/* Follow-up Actions */}
          <CustomInput
            label="Follow-up Actions"
            value={data.follow_up || ''}
            placeholder="Enter follow-up actions..."
            multiline
            rows={2}
          />

          {/* Summary */}
          {data.summary && (
            <Box sx={{ mb: 2 }}>
              <CustomLabel>AI Summary</CustomLabel>
              <Box
                sx={{
                  bgcolor: '#f3e5f5',
                  border: '1px solid #ce93d8',
                  borderRadius: 1,
                  p: 1.5,
                  fontSize: '0.875rem',
                  color: '#4a148c',
                  lineHeight: 1.6,
                }}
              >
                {data.summary}
              </Box>
            </Box>
          )}

        </Box>
      </Box>
    </Paper>
  );
};

export default InteractionForm;
