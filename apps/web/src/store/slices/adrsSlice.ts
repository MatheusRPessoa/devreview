import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { getSupabase } from "@/lib/supabase";
import { Adr, AdrStatus } from "@/types";

export interface CreateAdrPayload {
  team_id: string;
  title: string;
  context: string;
  decision: string;
  status: AdrStatus;
}

export interface UpdateAdrPayload {
  id: string;
  title: string;
  context: string;
  decision: string;
  status: AdrStatus;
}

export const fetchAdrs = createAsyncThunk(
  "adrs/fetchAdrs",
  async (teamId: string) => {
    const { data, error } = await getSupabase()
      .from("adrs")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as Adr[];
  }
);

export const createAdr = createAsyncThunk(
  "adrs/createAdr",
  async (payload: CreateAdrPayload) => {
    const { data, error } = await getSupabase()
      .from("adrs")
      .insert([payload])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Adr;
  }
);

export const updateAdr = createAsyncThunk(
  "adrs/updateAdr",
  async (payload: UpdateAdrPayload) => {
    const { data, error } = await getSupabase()
      .from("adrs")
      .update({
        title: payload.title,
        context: payload.context,
        decision: payload.decision,
        status: payload.status,
      })
      .eq("id", payload.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Adr;
  }
);

export const deleteAdr = createAsyncThunk(
  "adrs/deleteAdr",
  async (adrId: string) => {
    const { error } = await getSupabase()
      .from("adrs")
      .delete()
      .eq("id", adrId);
    if (error) throw new Error(error.message);
    return adrId;
  }
);

interface AdrsState {
  items: Adr[];
  fetchError: string | null;
  loading: boolean;
  statusFilter: AdrStatus | "all";
  isModalOpen: boolean;
  editingAdrId: string | null;
  isSaving: boolean;
  saveError: string | null;
  deletingId: string | null;
}

const initialState: AdrsState = {
  items: [],
  fetchError: null,
  loading: false,
  statusFilter: "all",
  isModalOpen: false,
  editingAdrId: null,
  isSaving: false,
  saveError: null,
  deletingId: null,
};

const adrsSlice = createSlice({
  name: "adrs",
  initialState,
  reducers: {
    setStatusFilter(state, action: PayloadAction<AdrStatus | "all">) {
      state.statusFilter = action.payload;
    },
    openModal(state, action: PayloadAction<string | null>) {
      state.isModalOpen = true;
      state.editingAdrId = action.payload;
      state.saveError = null;
    },
    closeModal(state) {
      state.isModalOpen = false;
      state.editingAdrId = null;
      state.saveError = null;
    },
    clearSaveError(state) {
      state.saveError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchAdrs.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(fetchAdrs.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.fetchError = null;
      })
      .addCase(fetchAdrs.rejected, (state, action) => {
        state.loading = false;
        state.fetchError =
          action.error.message ?? "Não foi possível carregar as ADRs.";
      })
      // Create
      .addCase(createAdr.pending, (state) => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(createAdr.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.isSaving = false;
        state.saveError = null;
        state.isModalOpen = false;
        state.editingAdrId = null;
      })
      .addCase(createAdr.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError =
          action.error.message ?? "Não foi possível criar a ADR.";
      })
      // Update
      .addCase(updateAdr.pending, (state) => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(updateAdr.fulfilled, (state, action) => {
        const index = state.items.findIndex((a) => a.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        state.isSaving = false;
        state.saveError = null;
        state.isModalOpen = false;
        state.editingAdrId = null;
      })
      .addCase(updateAdr.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError =
          action.error.message ?? "Não foi possível atualizar a ADR.";
      })
      // Delete
      .addCase(deleteAdr.pending, (state, action) => {
        state.deletingId = action.meta.arg;
      })
      .addCase(deleteAdr.fulfilled, (state, action) => {
        state.items = state.items.filter((a) => a.id !== action.payload);
        state.deletingId = null;
      })
      .addCase(deleteAdr.rejected, (state) => {
        state.deletingId = null;
      });
  },
});

export const {
  setStatusFilter,
  openModal,
  closeModal,
  clearSaveError,
} = adrsSlice.actions;

export default adrsSlice.reducer;
