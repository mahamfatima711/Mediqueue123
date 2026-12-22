// Global session state: restore-on-boot, login/register/logout, account edits.
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import authService from "../../services/authService";

const TOKEN_KEY = "mediqueue_token";

const persist = (token) => localStorage.setItem(TOKEN_KEY, token || "");
const clearPersisted = () => localStorage.removeItem(TOKEN_KEY);

export const restoreSession = createAsyncThunk("auth/restore", async (_, { rejectWithValue }) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return { user: null, token: null };
  try {
    const user = await authService.me();
    return { user, token };
  } catch {
    clearPersisted();
    return rejectWithValue("expired");
  }
});

export const login = createAsyncThunk("auth/login", async (credentials, { rejectWithValue }) => {
  try {
    const result = await authService.login(credentials);
    persist(result.token);
    return result;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || "Login failed.");
  }
});

export const register = createAsyncThunk("auth/register", async (payload, { rejectWithValue }) => {
  try {
    const result = await authService.register(payload);
    persist(result.token);
    return result;
  } catch (error) {
    const data = error.response?.data;
    return rejectWithValue(data?.errors?.[0]?.msg || data?.message || "Registration failed.");
  }
});

export const logout = createAsyncThunk("auth/logout", async () => {
  clearPersisted();
  return true;
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    token: localStorage.getItem(TOKEN_KEY) || null,
    loading: true,
    error: null,
  },
  reducers: {
    accountUpdated(state, action) {
      if (state.user) state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.loading = false;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.user = null;
        state.token = null;
        state.loading = false;
      })
      .addCase(login.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.loading = false;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.loading = false;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.loading = false;
      });
  },
});

export const { accountUpdated } = authSlice.actions;
export default authSlice.reducer;
