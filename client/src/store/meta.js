import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../lib/api.js";

export const refreshMeta = createAsyncThunk("meta/refresh", async () => (await api.get("/meta")).data);

export default createSlice({
  name: "meta",
  initialState: { data: null },
  reducers: {},
  extraReducers: (builder) => builder.addCase(refreshMeta.fulfilled, (state, { payload }) => { state.data = payload; }),
}).reducer;
