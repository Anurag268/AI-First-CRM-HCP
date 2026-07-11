import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  data: {
    id: null,
    hcp_name: '',
    speciality: '',
    hospital: '',
    interaction_type: '',
    visit_date: '',
    visit_time: '',
    attendees: '',
    discussion: '',
    products: [],
    sentiment: '',
    brochure_shared: false,
    sample_shared: false,
    outcomes: '',
    follow_up: '',
    summary: '',
  },
  chatHistory: [],
  loading: false,
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    updateInteractionData: (state, action) => {
      const incoming = action.payload;
      const merged = { ...state.data };
      for (const key of Object.keys(incoming)) {
        const val = incoming[key];
        // Always take the id. For other fields, only overwrite if the incoming
        // value is non-empty (not null, not undefined, not empty string/array).
        if (key === 'id' || key === 'created_at') {
          merged[key] = val;
        } else if (Array.isArray(val)) {
          if (val.length > 0) merged[key] = val;
        } else if (val !== null && val !== undefined && val !== '') {
          merged[key] = val;
        }
      }
      state.data = merged;
    },
    addChatMessage: (state, action) => {
      state.chatHistory.push(action.payload);
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    resetInteraction: () => initialState,
  },
});

export const { updateInteractionData, addChatMessage, setLoading, resetInteraction } = interactionSlice.actions;
export default interactionSlice.reducer;
