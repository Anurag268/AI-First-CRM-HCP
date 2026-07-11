import React, { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Box, TextField, Typography, Paper, CircularProgress, Button, Divider } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { sendChatMessage } from '../services/api';
import { updateInteractionData, addChatMessage, setLoading } from '../redux/interactionSlice';

const AiChat = () => {
  const [prompt, setPrompt] = useState('');
  const dispatch = useDispatch();
  const chatHistory = useSelector((state) => state.interaction.chatHistory);
  const loading = useSelector((state) => state.interaction.loading);
  const interactionId = useSelector((state) => state.interaction.data.id);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory]);

  const handleSend = async () => {
    if (!prompt.trim()) return;
    const text = prompt;
    dispatch(addChatMessage({ sender: 'user', text }));
    setPrompt('');
    dispatch(setLoading(true));

    try {
      const updatedData = await sendChatMessage(text, interactionId);
      dispatch(updateInteractionData(updatedData));

      const action = updatedData.agent_action;
      let aiText = '';

      if (action === 'log') {
        aiText = '✅ **Interaction logged successfully!** The form has been populated with the extracted details. You can ask me to summarize, generate a follow-up plan, or suggest next best actions.';
      } else if (action === 'edit') {
        aiText = '✏️ **Interaction updated.** The specified fields have been corrected in the form.';
      } else if (action === 'update' && updatedData.follow_up) {
        aiText = `📋 **Follow-up Plan Generated:**\n\n${updatedData.follow_up}`;
      } else if (action === 'update' && updatedData.summary) {
        aiText = `📝 **Meeting Summary:**\n\n${updatedData.summary}`;
      } else if (action === 'suggest' && updatedData.follow_up) {
        aiText = `💡 **Suggested Next Best Actions:**\n\n${updatedData.follow_up}`;
      } else {
        aiText = '✅ **Done!** The interaction record has been updated.';
      }

      dispatch(addChatMessage({ 
        sender: 'ai', 
        text: aiText,
        success: true
      }));
    } catch (error) {
      console.error(error);
      dispatch(addChatMessage({ sender: 'ai', text: 'Sorry, I encountered an error updating the CRM.', success: false }));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'white',
        borderRadius: 2,
        border: '1px solid #e0e0e0',
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <Box sx={{ flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <span style={{ fontSize: '24px' }}>🤖</span>
          <Typography variant="h6" fontWeight="bold" color="#2196f3">
            AI Assistant
          </Typography>
        </Box>
        <Typography variant="body2" color="textSecondary">
          Log Interaction details here via chat
        </Typography>
      </Box>

      <Divider sx={{ my: 2, borderColor: '#f0f0f0' }} />

      {/* Message list — grows and scrolls */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          pr: 0.5,
          minHeight: 0,
        }}
      >
        {/* Default Welcome Message */}
        <Box
          sx={{
            bgcolor: '#e4f7f9',
            color: '#333',
            p: 2,
            borderRadius: 2,
            fontSize: '0.95rem',
            lineHeight: 1.5,
            flexShrink: 0,
          }}
        >
          Log interaction details here (e.g., "Met Dr. Smith, discussed Prodo-X efficacy, positive sentiment, shared brochure") or ask for help.
        </Box>

        {chatHistory.map((msg, index) => {
          if (msg.sender === 'user') {
            return (
              <Box
                key={index}
                sx={{
                  bgcolor: '#f2f2f2',
                  color: '#333',
                  p: 2,
                  borderRadius: 2,
                  borderLeft: '4px solid #1976d2',
                  fontSize: '0.95rem',
                  lineHeight: 1.5,
                  flexShrink: 0,
                }}
              >
                {msg.text}
              </Box>
            );
          } else {
            return (
              <Box
                key={index}
                sx={{
                  bgcolor: msg.success ? '#eefcf1' : '#ffebee',
                  color: msg.success ? '#2e7d32' : '#c62828',
                  p: 2,
                  borderRadius: 2,
                  border: msg.success ? '1px solid #c8e6c9' : '1px solid #ffcdd2',
                  fontSize: '0.95rem',
                  lineHeight: 1.5,
                  flexShrink: 0,
                }}
              >
                <span dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>') }} />
              </Box>
            );
          }
        })}

        {loading && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 2, flexShrink: 0 }}>
            <CircularProgress size={20} />
            <Typography variant="body2" color="textSecondary">Processing...</Typography>
          </Box>
        )}
        <div ref={messagesEndRef} />
      </Box>

      <Divider sx={{ my: 2, borderColor: '#f0f0f0' }} />

      {/* Input row — always pinned to bottom */}
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-end', flexShrink: 0 }}>
        <TextField
          fullWidth
          multiline
          minRows={2}
          maxRows={3}
          variant="outlined"
          placeholder="Describe Interaction..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyPress}
          disabled={loading}
          slotProps={{
            input: {
              sx: {
                borderRadius: 3,
                bgcolor: '#fafafa',
                '& fieldset': { borderColor: '#e0e0e0' },
              },
            },
          }}
        />
        <Button
          variant="contained"
          onClick={handleSend}
          disabled={loading || !prompt.trim()}
          sx={{
            minWidth: 0,
            borderRadius: '20px',
            width: '72px',
            height: '72px',
            textTransform: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
            bgcolor: '#007bff',
            '&:hover': { bgcolor: '#0056b3' },
          }}
        >
          <SendIcon sx={{ fontSize: 20, mb: 0.5, transform: 'rotate(-90deg)' }} />
          <Typography variant="caption" sx={{ fontSize: '0.75rem', fontWeight: 'bold', lineHeight: 1 }}>
            Log
          </Typography>
        </Button>
      </Box>
    </Paper>
  );
};

export default AiChat;
