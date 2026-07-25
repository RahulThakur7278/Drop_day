import { createSlice, PayloadAction, createAsyncThunk } from "@reduxjs/toolkit";
import { Hold, Order } from "@/lib/db";
import { apiService } from "@/lib/apiService";
import { fetchProducts } from "./productsSlice";

interface CartState {
  holds: (Hold & { timeLeft: number; isExpired?: boolean; showExpiredOverlay?: boolean })[];
  loading: boolean;
  error: string | null;
  checkoutLoading: boolean;
  checkoutError: string | null;
  checkoutSuccess: boolean;
  lastOrder: Order | null;
  sessionId: string;
}

const initialState: CartState = {
  holds: [],
  loading: false,
  error: null,
  checkoutLoading: false,
  checkoutError: null,
  checkoutSuccess: false,
  lastOrder: null,
  sessionId: "",
};

export const fetchCart = createAsyncThunk(
  "cart/fetchCart",
  async (sessionId: string, { rejectWithValue }) => {
    try {
      const holds = await apiService.fetchCart(sessionId);
      return holds;
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to load cart");
    }
  }
);

export const addHold = createAsyncThunk(
  "cart/addHold",
  async (
    { productId, quantity, sessionId }: { productId: string; quantity: number; sessionId: string },
    { dispatch, rejectWithValue }
  ) => {
    try {
      const hold = await apiService.holdProduct(productId, quantity, sessionId);
      // Refresh products after successful hold to update stock counts
      dispatch(fetchProducts());
      return hold;
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to reserve item stock");
    }
  }
);

export const releaseHold = createAsyncThunk(
  "cart/releaseHold",
  async (
    { holdId, sessionId }: { holdId: string; sessionId: string },
    { dispatch, rejectWithValue }
  ) => {
    try {
      await apiService.releaseHold(holdId, sessionId);
      // Refresh products after release to restore stock counts
      dispatch(fetchProducts());
      return holdId;
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to release hold");
    }
  }
);

export const performCheckout = createAsyncThunk(
  "cart/performCheckout",
  async (sessionId: string, { dispatch, rejectWithValue }) => {
    try {
      const order = await apiService.checkout(sessionId);
      // Refresh products to show updated stock
      dispatch(fetchProducts());
      return order;
    } catch (err: any) {
      return rejectWithValue(err.message || "Checkout failed");
    }
  }
);

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    initializeSession(state) {
      if (typeof window !== "undefined") {
        let sid = localStorage.getItem("drop_day_session_id");
        if (!sid) {
          sid = `sess-${Math.random().toString(36).substring(2, 11)}`;
          localStorage.setItem("drop_day_session_id", sid);
        }
        state.sessionId = sid;
      }
    },
    tickTimers(state) {
      const now = Date.now();
      state.holds.forEach((hold) => {
        if (hold.isExpired) return;

        const diff = Math.max(0, Math.ceil((hold.expiresAt - now) / 1000));
        hold.timeLeft = diff;

        if (diff <= 0) {
          hold.isExpired = true;
          hold.showExpiredOverlay = true;
        }
      });
    },
    dismissExpiredHold(state, action: PayloadAction<string>) {
      state.holds = state.holds.filter(h => h.id !== action.payload);
    },
    clearCheckoutState(state) {
      state.checkoutSuccess = false;
      state.checkoutError = null;
      state.lastOrder = null;
    },
    clearCartError(state) {
      state.error = null;
    },
    // Allows background poller to sync holds (so multiple tabs sync holds instantly!)
    syncHoldsSilent(state, action: PayloadAction<Hold[]>) {
      const now = Date.now();
      const serverHolds = action.payload;

      // Keep user expired warnings that haven't been dismissed yet
      const currentlyExpired = state.holds.filter(h => h.isExpired);

      // Map server holds, initializing their timeLeft
      const mappedServerHolds = serverHolds.map(sh => {
        const existing = state.holds.find(h => h.id === sh.id);
        const timeLeft = Math.max(0, Math.ceil((sh.expiresAt - now) / 1000));
        
        return {
          ...sh,
          timeLeft,
          isExpired: timeLeft <= 0,
          showExpiredOverlay: existing ? existing.showExpiredOverlay : (timeLeft <= 0),
        };
      });

      // Filter out server holds that are expired, but append the local ones that are in "expired warning" mode
      const activeServerHolds = mappedServerHolds.filter(h => !h.isExpired);
      
      // Combine active server holds and currently showing expired alerts (no duplicates)
      const combined = [...activeServerHolds];
      currentlyExpired.forEach(ce => {
        if (!combined.some(c => c.id === ce.id)) {
          combined.push(ce);
        }
      });

      state.holds = combined;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Cart
      .addCase(fetchCart.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action: PayloadAction<Hold[]>) => {
        const now = Date.now();
        state.holds = action.payload.map(h => ({
          ...h,
          timeLeft: Math.max(0, Math.ceil((h.expiresAt - now) / 1000)),
          isExpired: h.expiresAt <= now,
          showExpiredOverlay: h.expiresAt <= now
        }));
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Add Hold
      .addCase(addHold.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addHold.fulfilled, (state, action: PayloadAction<Hold>) => {
        state.loading = false;
        const now = Date.now();
        state.holds.push({
          ...action.payload,
          timeLeft: Math.max(0, Math.ceil((action.payload.expiresAt - now) / 1000)),
          isExpired: false,
          showExpiredOverlay: false
        });
      })
      .addCase(addHold.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Release Hold
      .addCase(releaseHold.fulfilled, (state, action: PayloadAction<string>) => {
        state.holds = state.holds.filter(h => h.id !== action.payload);
      })
      .addCase(releaseHold.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // Checkout
      .addCase(performCheckout.pending, (state) => {
        state.checkoutLoading = true;
        state.checkoutError = null;
        state.checkoutSuccess = false;
      })
      .addCase(performCheckout.fulfilled, (state, action: PayloadAction<Order>) => {
        state.checkoutLoading = false;
        state.checkoutSuccess = true;
        state.lastOrder = action.payload;
        state.holds = []; // Clear local holds on success
      })
      .addCase(performCheckout.rejected, (state, action) => {
        state.checkoutLoading = false;
        state.checkoutError = action.payload as string;
      });
  },
});

export const {
  initializeSession,
  tickTimers,
  dismissExpiredHold,
  clearCheckoutState,
  clearCartError,
  syncHoldsSilent
} = cartSlice.actions;

export default cartSlice.reducer;
