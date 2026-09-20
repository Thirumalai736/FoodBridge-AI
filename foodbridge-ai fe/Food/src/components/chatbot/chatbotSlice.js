import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
const initialWelcomeMessages = [
  {
    id: "welcome-1",
    sender: "bot",
    text: "Hello! I am your FoodBridge AI Assistant. \u{1F31F} How can I assist you with food preservation, surplus predictions, or logistics today?",
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  }
];
const initialState = {
  isOpen: false,
  messages: initialWelcomeMessages,
  loading: false,
  error: null
};
export const sendMessageThunk = createAsyncThunk(
  "chatbot/sendMessage",
  async (payload, { rejectWithValue }) => {
    try {
      const msg = typeof payload === "string" ? payload : payload.message;
      const pageRoute = typeof payload === "string" ? void 0 : payload.pageRoute;
      const role = typeof payload === "string" ? void 0 : payload.role;
      const response = await api.chat.sendMessage(msg, pageRoute, role);
      return response.reply;
    } catch (err) {
      return rejectWithValue(err.message || "Failed to communicate with AI Assistant.");
    }
  }
);
export const fetchChatHistoryThunk = createAsyncThunk(
  "chatbot/fetchHistory",
  async (_, { rejectWithValue }) => {
    try {
      const history = await api.chat.getHistory();
      return history;
    } catch (err) {
      return rejectWithValue(err.message || "Failed to retrieve message history.");
    }
  }
);
export const chatbotSlice = createSlice({
  name: "chatbot",
  initialState,
  reducers: {
    toggleChatWindow(state) {
      state.isOpen = !state.isOpen;
    },
    setChatWindowOpen(state, action) {
      state.isOpen = action.payload;
    },
    addLocalMessage(state, action) {
      state.messages.push(action.payload);
    },
    clearChatHistory(state) {
      state.messages = [
        {
          id: `welcome-${Date.now()}`,
          sender: "bot",
          text: "Hello! I am your FoodBridge AI Assistant. \u{1F31F} How can I assist you with food preservation, surplus predictions, or logistics today?",
          timestamp: (/* @__PURE__ */ new Date()).toISOString()
        }
      ];
    }
  },
  extraReducers: (builder) => {
    builder.addCase(sendMessageThunk.pending, (state) => {
      state.loading = true;
      state.error = null;
    }).addCase(sendMessageThunk.fulfilled, (state, action) => {
      state.loading = false;
      state.messages.push({
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: action.payload,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }).addCase(sendMessageThunk.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
      state.messages.push({
        id: `bot-err-${Date.now()}`,
        sender: "bot",
        text: "My communications link experienced high latency. Let me help you with some pre-compiled FAQ paths, or verify your internet settings.",
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }).addCase(fetchChatHistoryThunk.pending, (state) => {
      state.loading = true;
    }).addCase(fetchChatHistoryThunk.fulfilled, (state, action) => {
      state.loading = false;
      if (action.payload && action.payload.length > 0) {
        state.messages = action.payload;
      }
    }).addCase(fetchChatHistoryThunk.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload;
    });
  }
});
export const { toggleChatWindow, setChatWindowOpen, addLocalMessage, clearChatHistory } = chatbotSlice.actions;
export default chatbotSlice.reducer;
