import React from 'react';
import { Box } from '@mui/material';
import InteractionForm from '../components/InteractionForm';
import AiChat from '../components/AiChat';

const MainPage = () => {
  return (
    <Box
      sx={{
        height: '100vh',
        width: '100vw',
        overflow: 'hidden',
        bgcolor: '#eef2f6',
        p: 3,
        boxSizing: 'border-box',
        display: 'flex',
        gap: 3,
      }}
    >
      {/* Left Side: Readonly Form */}
      <Box sx={{ flex: 7, minWidth: 0, height: '100%', overflow: 'hidden' }}>
        <InteractionForm />
      </Box>

      {/* Right Side: AI Assistant Chat */}
      <Box sx={{ flex: 4, minWidth: 0, height: '100%', overflow: 'hidden' }}>
        <AiChat />
      </Box>
    </Box>
  );
};

export default MainPage;
