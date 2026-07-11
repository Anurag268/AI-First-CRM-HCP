import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api', // FastAPI backend URL
});

export const sendChatMessage = async (prompt, interaction_id = null) => {
  const response = await api.post('/chat', { prompt, interaction_id });
  return response.data;
};

export const getInteraction = async (id) => {
  const response = await api.get(`/interaction/${id}`);
  return response.data;
};

export default api;
