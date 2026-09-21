import { configureStore, createSlice } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import chatbotReducer from "../components/chatbot/chatbotSlice";
import { normalizeRole } from "../utils/role";

function getInitialUser() {
  try {
    const raw = localStorage.getItem("foodbridge_user");
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user) return null;
    return {
      ...user,
      role: normalizeRole(user.role),
      status: (user.status || user.accountStatus || "ACTIVE").trim().toUpperCase()
    };
  } catch (e) {
    console.warn("Corrupted foodbridge_user in localStorage, clearing:", e);
    localStorage.removeItem("foodbridge_user");
    return null;
  }
}

const initialToken = localStorage.getItem("foodbridge_token");
const initialAuthState = {
  user: getInitialUser(),
  token: initialToken || null,
  loading: false,
  error: null,
  initializing: false
};
export const authSlice = createSlice({
  name: "auth",
  initialState: initialAuthState,
  reducers: {
    setInitializing(state, action) {
      state.initializing = Boolean(action.payload);
    },
    loginStart(state) {
      state.loading = true;
      state.error = null;
    },
    loginSuccess(state, action) {
      state.loading = false;
      state.initializing = false;
      const rawUser = action.payload?.user;
      const token = action.payload?.token;
      const user = rawUser ? {
        ...rawUser,
        role: normalizeRole(rawUser.role),
        status: (rawUser.status || rawUser.accountStatus || "ACTIVE").trim().toUpperCase()
      } : null;
      state.user = user;
      state.token = token;
      if (user) {
        localStorage.setItem("foodbridge_user", JSON.stringify(user));
      }
      if (token) {
        localStorage.setItem("foodbridge_token", token);
      }
    },
    loginFailure(state, action) {
      state.loading = false;
      state.initializing = false;
      state.error = action.payload;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.initializing = false;
      localStorage.removeItem("foodbridge_user");
      localStorage.removeItem("foodbridge_token");
    },
    clearAuthError(state) {
      state.error = null;
    },
    updateUserPartial(state, action) {
      if (state.user) {
        state.user = {
          ...state.user,
          ...action.payload,
          role: action.payload?.role ? normalizeRole(action.payload.role) : state.user.role,
          status: action.payload?.status ? String(action.payload.status).trim().toUpperCase() : state.user.status
        };
        localStorage.setItem("foodbridge_user", JSON.stringify(state.user));
      } else if (action.payload) {
        state.user = {
          ...action.payload,
          role: normalizeRole(action.payload.role),
          status: (action.payload.status || action.payload.accountStatus || "ACTIVE").trim().toUpperCase()
        };
        localStorage.setItem("foodbridge_user", JSON.stringify(state.user));
      }
    }
  }
});
export const { setInitializing, loginStart, loginSuccess, loginFailure, logout, clearAuthError, updateUserPartial } = authSlice.actions;
const initialDonationsState = {
  availableDonations: [],
  donorHistory: [],
  selectedDonationDetail: null,
  activeRecommendations: [],
  analytics: null,
  loading: false,
  error: null
};
export const donationsSlice = createSlice({
  name: "donations",
  initialState: initialDonationsState,
  reducers: {
    setLoading(state, action) {
      state.loading = action.payload;
    },
    setAvailableDonations(state, action) {
      state.availableDonations = action.payload;
    },
    setDonorHistory(state, action) {
      const raw = action.payload;
      const list = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.content)
        ? raw.content
        : Array.isArray(raw?.donations)
        ? raw.donations
        : Array.isArray(raw?.data)
        ? raw.data
        : [];
      const seen = new Set();
      state.donorHistory = list.filter((item) => {
        if (!item) return false;
        const id = item.id;
        if (id != null) {
          if (seen.has(id)) return false;
          seen.add(id);
        }
        return true;
      });
    },
    addDonationToHistory(state, action) {
      const item = action.payload;
      if (!item) return;
      if (!Array.isArray(state.donorHistory)) {
        state.donorHistory = [];
      }
      const id = item.id;
      if (id != null) {
        const idx = state.donorHistory.findIndex((d) => d?.id === id);
        if (idx >= 0) {
          state.donorHistory[idx] = { ...state.donorHistory[idx], ...item };
          return;
        }
      }
      state.donorHistory.unshift(item);
    },
    setSelectedDonationDetail(state, action) {
      state.selectedDonationDetail = action.payload;
    },
    setActiveRecommendations(state, action) {
      state.activeRecommendations = action.payload;
    },
    setAnalytics(state, action) {
      state.analytics = action.payload;
    },
    setError(state, action) {
      state.error = action.payload;
    }
  }
});
export const {
  setLoading,
  setAvailableDonations,
  setDonorHistory,
  addDonationToHistory,
  setSelectedDonationDetail,
  setActiveRecommendations,
  setAnalytics,
  setError
} = donationsSlice.actions;
const initialPickupsState = {
  assignedPickups: [],
  allPickups: [],
  loading: false,
  error: null
};
export const pickupsSlice = createSlice({
  name: "pickups",
  initialState: initialPickupsState,
  reducers: {
    setPickupLoading(state, action) {
      state.loading = action.payload;
    },
    setAssignedPickups(state, action) {
      state.assignedPickups = action.payload;
    },
    setAllPickups(state, action) {
      state.allPickups = action.payload;
    },
    updatePickupStatusInState(state, action) {
      const idx = state.assignedPickups.findIndex((p) => p.id === action.payload.id);
      if (idx !== -1) {
        state.assignedPickups[idx] = action.payload;
      }
      const allIdx = state.allPickups.findIndex((p) => p.id === action.payload.id);
      if (allIdx !== -1) {
        state.allPickups[allIdx] = action.payload;
      }
    },
    setPickupError(state, action) {
      state.error = action.payload;
    }
  }
});
export const {
  setPickupLoading,
  setAssignedPickups,
  setAllPickups,
  updatePickupStatusInState,
  setPickupError
} = pickupsSlice.actions;
const initialAdminState = {
  usersList: [],
  pendingNgos: [],
  loading: false,
  error: null
};
export const adminSlice = createSlice({
  name: "admin",
  initialState: initialAdminState,
  reducers: {
    setAdminLoading(state, action) {
      state.loading = action.payload;
    },
    setUsersList(state, action) {
      state.usersList = action.payload;
    },
    setPendingNgos(state, action) {
      state.pendingNgos = action.payload;
    },
    approveNgoInState(state, action) {
      state.pendingNgos = state.pendingNgos.filter((n) => n.id !== action.payload);
    },
    setAdminError(state, action) {
      state.error = action.payload;
    }
  }
});
export const {
  setAdminLoading,
  setUsersList,
  setPendingNgos,
  approveNgoInState,
  setAdminError
} = adminSlice.actions;
export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    donations: donationsSlice.reducer,
    pickups: pickupsSlice.reducer,
    admin: adminSlice.reducer,
    chatbot: chatbotReducer
  }
});
export const useAppDispatch = () => useDispatch();
export const useAppSelector = useSelector;
