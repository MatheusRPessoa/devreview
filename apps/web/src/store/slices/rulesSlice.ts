import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import { getSupabase } from "@/lib/supabase";
import { ReviewRule, RuleCategory, RuleSeverity } from "@/types";

export interface CreateRulePayload {
  team_id: string;
  rule: string;
  category: RuleCategory;
  severity: RuleSeverity;
  active: boolean;
}

export interface UpdateRulePayload {
  id: string;
  rule: string;
  category: RuleCategory;
  severity: RuleSeverity;
  active: boolean;
}

export const fetchRules = createAsyncThunk(
  "rules/fetchRules",
  async (teamId: string) => {
    const { data, error } = await getSupabase()
      .from("review_rules")
      .select("*")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data as ReviewRule[];
  }
);

export const createRule = createAsyncThunk(
  "rules/createRule",
  async (payload: CreateRulePayload) => {
    const { data, error } = await getSupabase()
      .from("review_rules")
      .insert([payload])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ReviewRule;
  }
);

export const updateRule = createAsyncThunk(
  "rules/updateRule",
  async (payload: UpdateRulePayload) => {
    const { data, error } = await getSupabase()
      .from("review_rules")
      .update({
        rule: payload.rule,
        category: payload.category,
        severity: payload.severity,
        active: payload.active,
      })
      .eq("id", payload.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ReviewRule;
  }
);

export const deleteRule = createAsyncThunk(
  "rules/deleteRule",
  async (ruleId: string) => {
    const { error } = await getSupabase()
      .from("review_rules")
      .delete()
      .eq("id", ruleId);
    if (error) throw new Error(error.message);
    return ruleId;
  }
);

interface RulesState {
  items: ReviewRule[];
  fetchError: string | null;
  loading: boolean;
  categoryFilter: RuleCategory | "all";
  severityFilter: RuleSeverity | "all";
  isModalOpen: boolean;
  editingRuleId: string | null;
  isSaving: boolean;
  saveError: string | null;
  deletingId: string | null;
}

const initialState: RulesState = {
  items: [],
  fetchError: null,
  loading: false,
  categoryFilter: "all",
  severityFilter: "all",
  isModalOpen: false,
  editingRuleId: null,
  isSaving: false,
  saveError: null,
  deletingId: null,
};

const rulesSlice = createSlice({
  name: "rules",
  initialState,
  reducers: {
    setCategoryFilter(state, action: PayloadAction<RuleCategory | "all">) {
      state.categoryFilter = action.payload;
    },
    setSeverityFilter(state, action: PayloadAction<RuleSeverity | "all">) {
      state.severityFilter = action.payload;
    },
    openModal(state, action: PayloadAction<string | null>) {
      state.isModalOpen = true;
      state.editingRuleId = action.payload;
      state.saveError = null;
    },
    closeModal(state) {
      state.isModalOpen = false;
      state.editingRuleId = null;
      state.saveError = null;
    },
    clearSaveError(state) {
      state.saveError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchRules.pending, (state) => {
        state.loading = true;
        state.fetchError = null;
      })
      .addCase(fetchRules.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.fetchError = null;
      })
      .addCase(fetchRules.rejected, (state, action) => {
        state.loading = false;
        state.fetchError =
          action.error.message ?? "Não foi possível carregar as regras.";
      })
      // Create
      .addCase(createRule.pending, (state) => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(createRule.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
        state.isSaving = false;
        state.saveError = null;
        state.isModalOpen = false;
        state.editingRuleId = null;
      })
      .addCase(createRule.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError =
          action.error.message ?? "Não foi possível criar a regra.";
      })
      // Update
      .addCase(updateRule.pending, (state) => {
        state.isSaving = true;
        state.saveError = null;
      })
      .addCase(updateRule.fulfilled, (state, action) => {
        const index = state.items.findIndex((r) => r.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
        state.isSaving = false;
        state.saveError = null;
        state.isModalOpen = false;
        state.editingRuleId = null;
      })
      .addCase(updateRule.rejected, (state, action) => {
        state.isSaving = false;
        state.saveError =
          action.error.message ?? "Não foi possível atualizar a regra.";
      })
      // Delete
      .addCase(deleteRule.pending, (state, action) => {
        state.deletingId = action.meta.arg;
      })
      .addCase(deleteRule.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload);
        state.deletingId = null;
      })
      .addCase(deleteRule.rejected, (state) => {
        state.deletingId = null;
      });
  },
});

export const {
  setCategoryFilter,
  setSeverityFilter,
  openModal,
  closeModal,
  clearSaveError,
} = rulesSlice.actions;

export default rulesSlice.reducer;
