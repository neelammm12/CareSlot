import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api, { saveToken, sessionToken } from "../lib/api.js";

export function safeNext(value, fallback = "/appointments") {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  const target = new URL(value, window.location.origin);
  if (target.origin !== window.location.origin || ["/login", "/register"].includes(target.pathname)) return fallback;
  return target.pathname + target.search + target.hash;
}

export const refreshSession = createAsyncThunk("auth/refresh", async () => {
  const token = sessionToken();
  const { data } = await api.get("/auth/me");
  return { data, token };
}, {
  condition: () => Boolean(sessionToken()),
});

const auth = createSlice({
  name: "auth",
  initialState: { user: null, doctor: null, status: sessionToken() ? "loading" : "ready" },
  reducers: {
    setSession: {
      prepare(payload) {
        if (payload.token) saveToken(payload.token);
        return { payload };
      },
      reducer(state, { payload }) {
        if ("user" in payload) state.user = payload.user;
        if ("doctor" in payload) state.doctor = payload.doctor;
        state.status = "ready";
      },
    },
    setUser(state, { payload }) { state.user = payload; },
    signOut: {
      prepare() {
        saveToken(null);
        return { payload: undefined };
      },
      reducer() { return { user: null, doctor: null, status: "ready" }; },
    },
  },
  extraReducers: (builder) => builder
    .addCase(refreshSession.fulfilled, (state, { payload }) => {
      if (sessionToken() === payload.token) Object.assign(state, payload.data);
      state.status = "ready";
    })
    .addCase(refreshSession.rejected, (state) => { state.status = "ready"; }),
});

export const { setSession, setUser, signOut } = auth.actions;
export default auth.reducer;
