import { createSlice, PayloadAction, createAsyncThunk } from "@reduxjs/toolkit";
import { Product } from "@/lib/db";
import { apiService } from "@/lib/apiService";

interface ProductsState {
  items: Product[];
  loading: boolean;
  error: string | null;
}

const initialState: ProductsState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchProducts = createAsyncThunk(
  "products/fetchProducts",
  async (_, { rejectWithValue }) => {
    try {
      const products = await apiService.fetchProducts();
      return products;
    } catch (err: any) {
      return rejectWithValue(err.message || "Failed to load products");
    }
  }
);

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    // Action to silently update products from background polling
    updateProductsSilent(state, action: PayloadAction<Product[]>) {
      state.items = action.payload;
    },
    // Decrement stock locally for optimistic feel (if needed)
    optimisticDecrementStock(state, action: PayloadAction<{ productId: string; quantity: number }>) {
      const prod = state.items.find(p => p.id === action.payload.productId);
      if (prod) {
        prod.currentStock = Math.max(0, prod.currentStock - action.payload.quantity);
        if (prod.currentStock === 0) {
          prod.status = "sold_out";
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = state.items.length === 0; // Only show main spinner if list is empty
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action: PayloadAction<Product[]>) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { updateProductsSilent, optimisticDecrementStock } = productsSlice.actions;
export default productsSlice.reducer;
