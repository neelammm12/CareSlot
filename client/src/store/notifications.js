import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../lib/api.js";
import { signOut } from "./auth.js";

export const refreshUnread = createAsyncThunk("notifications/refresh", async () => (
  await api.get("/notifications/unread-count")
).data.count, { condition: (_, { getState }) => Boolean(getState().auth.user) });

export default createSlice({
  name: "notifications",
  initialState: { count: 0, request: null },
  reducers: {},
  extraReducers: (builder) => builder
    .addCase(refreshUnread.pending, (state, action) => { state.request = action.meta.requestId; })
    .addCase(refreshUnread.fulfilled, (state, action) => {
      if (state.request === action.meta.requestId) state.count = action.payload;
    })
    .addCase(signOut, () => ({ count: 0, request: null })),
}).reducer;
