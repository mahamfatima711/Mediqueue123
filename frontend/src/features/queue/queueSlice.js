// Live queue state: doctor board, department board, patient tokens, and the
// last socket event so dashboards can show freshness.
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import queueService from "../../services/queueService";

export const fetchMyQueue = createAsyncThunk("queue/my", async () => queueService.my());
export const fetchDoctorQueue = createAsyncThunk("queue/doctor", async (doctorId) =>
  queueService.forDoctor(doctorId));
export const fetchDepartmentQueue = createAsyncThunk("queue/department", async (departmentId) =>
  queueService.forDepartment(departmentId));

const slice = createSlice({
  name: "queue",
  initialState: {
    myQueue: [],
    doctorBoard: null,
    departmentBoard: null,
    lastEventAt: null,
    status: "idle",
    error: null,
  },
  reducers: {
    queueUpdated(state) {
      state.lastEventAt = new Date().toISOString();
    },
    resetQueueState() {
      return {
        myQueue: [], doctorBoard: null, departmentBoard: null,
        lastEventAt: null, status: "idle", error: null,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyQueue.pending, (state) => { state.status = "loading"; })
      .addCase(fetchMyQueue.fulfilled, (state, action) => {
        state.myQueue = action.payload.queue || [];
        state.status = "ready";
      })
      .addCase(fetchDoctorQueue.pending, (state) => { state.status = "loading"; })
      .addCase(fetchDoctorQueue.fulfilled, (state, action) => {
        state.doctorBoard = action.payload;
        state.status = "ready";
      })
      .addCase(fetchDepartmentQueue.fulfilled, (state, action) => {
        state.departmentBoard = action.payload;
        state.status = "ready";
      })
      .addMatcher((action) => action.type.endsWith("/rejected"), (state, action) => {
        state.status = "ready";
        state.error = action.error?.message || null;
      });
  },
});

export const { queueUpdated, resetQueueState } = slice.actions;
export default slice.reducer;
